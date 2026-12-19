import { observeWindowOffset, observeWindowRect, Virtualizer, windowScroll } from '@tanstack/virtual-core';
import { toChildArray, type ComponentChildren, type VNode } from 'preact';
import { useLayoutEffect, useReducer, useRef, useState } from 'preact/hooks';
import styles from './TaskList.module.css';

/** Spec §12: lists are virtualised above this many rows. */
export const VIRTUALISE_ABOVE = 300;

const ROW_ESTIMATE = 56; // --size-row; real heights are measured once a row is on screen
const OVERSCAN = 10;

export interface TaskListProps {
  /** TaskRow items. Give each a `key`, so measured heights follow the task when the list reorders. */
  children: ComponentChildren;
}

/**
 * The `<ul>` of a ListGroup. Renders every row up to VIRTUALISE_ABOVE; beyond that only the rows near
 * the viewport are mounted, in document order, so Tab still walks them in sequence. The page scrolls
 * (not the list), which keeps the tab scroll restoration in `tab-memory` working.
 */
export function TaskList({ children }: TaskListProps) {
  const rows = toChildArray(children) as VNode[];
  return rows.length > VIRTUALISE_ABOVE ? (
    <WindowedList rows={rows} />
  ) : (
    // role="list" keeps list semantics in Safari, which drops them with list-style: none.
    <ul className={styles.list} role="list">
      {rows}
    </ul>
  );
}

function WindowedList({ rows }: { rows: VNode[] }) {
  const list = useRef<HTMLUListElement>(null);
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
      {rows.slice(first, last + 1)}
    </ul>
  );
}
