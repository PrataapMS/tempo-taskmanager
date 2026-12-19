import { observeWindowOffset, observeWindowRect, Virtualizer, windowScroll } from '@tanstack/virtual-core';
import { cloneElement, toChildArray, type ComponentChildren, type RefObject, type VNode } from 'preact';
import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'preact/hooks';
import Sortable from 'sortablejs';
import { afterIdFor, type ReorderHandler } from './reorder';
import { focusAfterRemoval } from './rowFocus';
import { SNACKBAR_DURATION_MS } from './Snackbar';
import { REORDER_HANDLE } from './TaskRow';
import styles from './TaskList.module.css';

/** Spec §12: lists are virtualised above this many rows. */
export const VIRTUALISE_ABOVE = 300;

const ROW_ESTIMATE = 56; // --size-row; real heights are measured once a row is on screen
const OVERSCAN = 10;

/** Where focus goes back to when the user undoes a complete: the restored row's checkbox. */
let restore: { id: string; until: number } | null = null;

const focusLost = () => !document.activeElement || document.activeElement === document.body;
const checkboxOf = (row: Element | null | undefined) =>
  row?.querySelector<HTMLInputElement>('input[type="checkbox"]') ?? null;

export interface TaskListProps {
  /** TaskRow items. Give each a `key`, so measured heights follow the task when the list reorders. */
  children: ComponentChildren;
  /**
   * Makes the rows reorderable: each gets Move up and Move down buttons, and a drag grip where the list
   * can drag. The row keys are the ids passed back.
   */
  onReorder?: ReorderHandler;
}

const headingOfScreen = () => document.querySelector<HTMLElement>('main h1');

/**
 * The `<ul>` of a ListGroup. Renders every row up to VIRTUALISE_ABOVE; beyond that only the rows near
 * the viewport are mounted, in document order, so Tab still walks them in sequence. The page scrolls
 * (not the list), which keeps the tab scroll restoration in `tab-memory` working.
 *
 * Dragging works on the plain list only. A dragged row could scroll out of the window and unmount, so
 * above the threshold the Move buttons are the way to reorder.
 */
export function TaskList({ children, onReorder }: TaskListProps) {
  const rows = toChildArray(children) as VNode[];
  const windowed = rows.length > VIRTUALISE_ABOVE;
  const reorderable = onReorder !== undefined && rows.length > 1;
  const ids = rows.map((row) => String(row.key));

  const list = useRef<HTMLUListElement>(null);
  const latest = useRef({ ids, onReorder });
  latest.current = { ids, onReorder };

  const rowAt = (index: number) =>
    windowed ? list.current?.querySelector(`[data-index="${index}"]`) : list.current?.children[index];

  // Completing a row removes it, which drops focus; move it to the neighbour (spec §12). The heading is
  // the fallback when the list is now empty. Undoing a complete puts focus back on the restored row.
  const focused = useRef<{ id: string; done: boolean } | null>(null);
  const previous = useRef<string[]>([]);
  useEffect(() => {
    const element = list.current;
    if (!element) return;
    const remember = (event: FocusEvent) => {
      const item = (event.target as Element).closest('li');
      if (item?.parentElement !== element) return;
      const index = windowed ? Number(item.dataset['index']) : Array.from(element.children).indexOf(item);
      const id = latest.current.ids[index];
      if (id !== undefined) focused.current = { id, done: checkboxOf(item)?.checked ?? false };
    };
    const forget = (event: FocusEvent) => {
      if (event.relatedTarget) focused.current = null; // focus went somewhere on purpose
    };
    element.addEventListener('focusin', remember);
    element.addEventListener('focusout', forget);
    return () => {
      element.removeEventListener('focusin', remember);
      element.removeEventListener('focusout', forget);
    };
  }, [windowed]);
  useEffect(() => {
    const before = previous.current;
    previous.current = ids;
    const gone = focused.current;
    if (gone && before.includes(gone.id) && !ids.includes(gone.id)) {
      focused.current = null;
      if (focusLost()) {
        if (!gone.done) restore = { id: gone.id, until: Date.now() + SNACKBAR_DURATION_MS };
        const next = focusAfterRemoval(before, ids, gone.id);
        (next === undefined ? headingOfScreen() : checkboxOf(rowAt(ids.indexOf(next))))?.focus();
      }
    }
    if (restore && Date.now() < restore.until && ids.includes(restore.id) && !before.includes(restore.id)) {
      const box = checkboxOf(rowAt(ids.indexOf(restore.id)));
      if (box && !box.checked) {
        restore = null;
        box.focus();
      }
    }
  });
  // An emptied group unmounts with the list; focus is checked once the row is gone from the page.
  useEffect(
    () => () => {
      const gone = focused.current;
      if (!gone) return;
      setTimeout(() => {
        if (!focusLost()) return;
        if (!gone.done) restore = { id: gone.id, until: Date.now() + SNACKBAR_DURATION_MS };
        headingOfScreen()?.focus();
      });
    },
    [],
  );

  // Moving a row re-inserts its element, which drops focus; put it back on the same button.
  const refocus = useRef<{ id: string; at: number; button: 'up' | 'down' } | null>(null);
  useEffect(() => {
    const pending = refocus.current;
    if (!pending || ids.indexOf(pending.id) === pending.at) return;
    refocus.current = null;
    const index = ids.indexOf(pending.id);
    const row = rowAt(index);
    const buttons = row?.querySelectorAll<HTMLButtonElement>('[data-move]');
    const wanted = row?.querySelector<HTMLButtonElement>(`[data-move="${pending.button}"]`);
    (wanted && !wanted.disabled ? wanted : buttons?.[0])?.focus();
  });

  const draggable = reorderable && !windowed;
  useEffect(() => {
    const element = list.current;
    if (!draggable || !element) return;
    const sortable = Sortable.create(element, {
      handle: `[${REORDER_HANDLE}]`,
      forceFallback: true, // pointer events, the same on mouse, pen and touch
      fallbackOnBody: true,
      animation: 150,
      ghostClass: styles.ghost,
      fallbackClass: styles.drag,
      onEnd: ({ item, from, oldIndex, newIndex }) => {
        if (oldIndex === undefined || newIndex === undefined) return;
        // Sortable moved the element itself; put it back and let the new order render from the data.
        item.remove();
        from.insertBefore(item, from.children[oldIndex] ?? null);
        if (oldIndex === newIndex) return;
        const { ids, onReorder } = latest.current;
        onReorder?.(ids[oldIndex]!, afterIdFor(ids, oldIndex, newIndex));
      },
    });
    return () => sortable.destroy();
  }, [draggable]);

  const moveRow = (index: number, to: number, button: 'up' | 'down') => () => {
    refocus.current = { id: ids[index]!, at: index, button };
    onReorder?.(ids[index]!, afterIdFor(ids, index, to));
  };
  const withReorder = (row: VNode, index: number) =>
    reorderable
      ? cloneElement(row, {
          reorder: {
            draggable,
            onMoveUp: index > 0 ? moveRow(index, index - 1, 'up') : undefined,
            onMoveDown: index < rows.length - 1 ? moveRow(index, index + 1, 'down') : undefined,
          },
        })
      : row;

  return windowed ? (
    <WindowedList rows={rows} decorate={withReorder} listRef={list} />
  ) : (
    // role="list" keeps list semantics in Safari, which drops them with list-style: none.
    <ul ref={list} className={styles.list} role="list">
      {rows.map(withReorder)}
    </ul>
  );
}

function WindowedList({
  rows,
  decorate,
  listRef: list,
}: {
  rows: VNode[];
  decorate: (row: VNode, index: number) => VNode;
  listRef: RefObject<HTMLUListElement | null>;
}) {
  const [margin, setMargin] = useState(0);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const virtualizer = useRef<Virtualizer<Window, HTMLLIElement> | null>(null);

  const options = {
    count: rows.length,
    getScrollElement: (): Window => window,
    estimateSize: () => ROW_ESTIMATE,
    overscan: OVERSCAN,
    scrollMargin: margin,
    getItemKey: (index: number) => rows[index]?.key ?? index,
    observeElementRect: observeWindowRect,
    observeElementOffset: observeWindowOffset,
    scrollToFn: windowScroll,
    onChange: redraw,
  };
  virtualizer.current ??= new Virtualizer(options);
  const instance = virtualizer.current;
  instance.setOptions(options);

  const items = instance.getVirtualItems();
  const first = items[0]?.index ?? 0;
  const last = items[items.length - 1]?.index ?? -1;
  const before = items.length ? items[0]!.start - margin : 0;
  const after = items.length ? instance.getTotalSize() - items[items.length - 1]!.end : 0;

  useLayoutEffect(() => instance._didMount(), [instance]);
  useLayoutEffect(() => {
    instance._willUpdate();
    const element = list.current;
    if (!element) return;
    // Groups above this one can change height, so the list's offset in the page is read every render.
    const top = Math.round(element.getBoundingClientRect().top + window.scrollY);
    if (top !== margin) setMargin(top);
    // The virtualizer measures rows by their `data-index`; the rows are plain children of the list.
    Array.from(element.children).forEach((child, i) => {
      child.setAttribute('data-index', String(first + i));
      instance.measureElement(child as HTMLLIElement);
    });
  });

  return (
    <ul
      ref={list}
      className={styles.list}
      role="list"
      style={{ paddingTop: `${before}px`, paddingBottom: `${after}px` }}
    >
      {rows.slice(first, last + 1).map((row, i) => decorate(row, first + i))}
    </ul>
  );
}
