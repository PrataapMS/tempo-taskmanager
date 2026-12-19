// Developer tool, routed only when galleryEnabled is on (dev builds). Its sample text is not
// user-facing, so it stays inline instead of in the message file.
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { Button, Fab, IconButton } from '@/ui/primitives/Button';
import { BottomSheet } from '@/ui/primitives/BottomSheet';
import { Checkbox, type PriorityLevel } from '@/ui/primitives/Checkbox';
import { Chip } from '@/ui/primitives/Chip';
import { ColorPicker } from '@/ui/primitives/ColorPicker';
import { Dialog } from '@/ui/primitives/Dialog';
import { EmptyState } from '@/ui/primitives/EmptyState';
import { AddIcon, CheckIcon, CloseIcon } from '@/ui/primitives/icons';
import { ListGroup } from '@/ui/primitives/ListGroup';
import { ProgressRing } from '@/ui/primitives/ProgressRing';
import { ProjectMark } from '@/ui/primitives/ProjectMark';
import { Screen } from '@/ui/primitives/Screen';
import { SegmentedControl } from '@/ui/primitives/SegmentedControl';
import { Skeleton, TaskRowSkeleton } from '@/ui/primitives/Skeleton';
import { Snackbar } from '@/ui/primitives/Snackbar';
import { TaskRow } from '@/ui/primitives/TaskRow';
import { TextField } from '@/ui/primitives/TextField';
import { WeekStrip } from '@/ui/primitives/WeekStrip';
import { ACCENTS, applyTheme, DEFAULT_THEME, MODES, type Accent, type Mode } from '@/ui/theme/theme';
import styles from './GalleryScreen.module.css';

const initialTasks = [
  {
    id: 'a',
    title: 'Call the bank about the card',
    priority: 1,
    meta: 'Yesterday',
    overdue: true,
    project: 'Home',
  },
  { id: 'b', title: 'Send the invoice', priority: 2, meta: 'Today', project: 'Work' },
  { id: 'c', title: 'Book a dentist appointment', priority: 3, meta: 'Today' },
  { id: 'd', title: 'Water the plants', priority: 4, meta: 'Today', project: 'Home' },
] as const;

function Section({ title, children }: { title: string; children: ComponentChildren }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>{title}</h2>
      {children}
    </section>
  );
}

export function GalleryScreen() {
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [done, setDone] = useState<Record<string, boolean>>({ d: true });
  const [snackbar, setSnackbar] = useState<{ message: string; undo: () => void } | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [view, setView] = useState('list');
  const [pinned, setPinned] = useState(false);
  const [color, setColor] = useState('violet');
  const [checks, setChecks] = useState<Record<PriorityLevel, boolean>>({
    1: false,
    2: true,
    3: false,
    4: false,
  });

  const updateTheme = (change: Partial<typeof theme>) => {
    const next = { ...theme, ...change };
    setTheme(next);
    applyTheme(next);
  };

  const toggleTask = (id: string, value: boolean) => {
    const before = done;
    setDone({ ...done, [id]: value });
    if (value) setSnackbar({ message: 'Nice. One down.', undo: () => setDone(before) });
  };

  const doneCount = initialTasks.filter((task) => done[task.id]).length;

  return (
    <Screen title="Gallery">
      <Section title="Theme">
        <SegmentedControl
          label="Mode"
          options={MODES.map((mode) => ({ value: mode, label: mode }))}
          value={theme.mode}
          onChange={(mode: Mode) => updateTheme({ mode })}
        />
        <div className={styles.row}>
          {ACCENTS.map((accent: Accent) => (
            <Chip
              key={accent}
              label={accent}
              selected={theme.accent === accent}
              onClick={() => updateTheme({ accent })}
            />
          ))}
        </div>
      </Section>

      <Section title="Button, IconButton, Fab">
        <div className={styles.row}>
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Delete</Button>
          <Button icon={CheckIcon}>With icon</Button>
          <Button disabled>Disabled</Button>
        </div>
        <div className={styles.row}>
          <IconButton label="Close" icon={CloseIcon} />
          <IconButton label="Pin" icon={CheckIcon} pressed={pinned} onClick={() => setPinned(!pinned)} />
        </div>
        <Fab label="Add task" icon={AddIcon} onClick={() => setSheetOpen(true)} />
      </Section>

      <Section title="Chip">
        <div className={styles.row}>
          <Chip label="Tomorrow" />
          <Chip label="#Work" onClick={() => {}} />
          <Chip label="@home" selected onClick={() => {}} />
          <Chip label="!1" icon={CheckIcon} />
        </div>
      </Section>

      <Section title="Checkbox">
        <div className={styles.row}>
          {([1, 2, 3, 4] as const).map((p) => (
            <Checkbox
              key={p}
              label={`P${p} task`}
              priority={p}
              checked={checks[p]}
              onChange={(value) => setChecks({ ...checks, [p]: value })}
            />
          ))}
        </div>
      </Section>

      <Section title="ListGroup, TaskRow, ProgressRing">
        <ProgressRing done={doneCount} total={initialTasks.length} label="Today's progress" />
        <ListGroup title="Tasks" action={<Button variant="ghost">Reschedule</Button>}>
          {initialTasks.map((task) => (
            <TaskRow
              key={task.id}
              title={task.title}
              priority={task.priority}
              meta={task.meta}
              overdue={'overdue' in task}
              project={'project' in task ? task.project : undefined}
              done={!!done[task.id]}
              onToggle={(value) => toggleTask(task.id, value)}
              onOpen={() => setSheetOpen(true)}
            />
          ))}
        </ListGroup>
      </Section>

      <Section title="WeekStrip">
        <WeekStrip
          label="This week"
          onSelect={() => {}}
          days={['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((weekday, i) => ({
            date: `2026-12-${19 + i}`,
            weekday,
            day: String(19 + i),
            label: weekday,
            marked: i % 3 === 1,
            today: i === 0,
          }))}
        />
      </Section>

      <Section title="TextField, SegmentedControl">
        <TextField label="Title" value={title} onInput={setTitle} hint="Try a short, clear title." />
        <TextField label="Project" value="" onInput={() => {}} error="Pick a project first." />
        <TextField label="Notes" value="" onInput={() => {}} multiline placeholder="Anything to remember" />
        <SegmentedControl
          label="View"
          options={[
            { value: 'list', label: 'List' },
            { value: 'day', label: 'Day' },
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month' },
          ]}
          value={view}
          onChange={setView}
        />
      </Section>

      <Section title="ColorPicker, ProjectMark">
        <ColorPicker
          label="Colour"
          options={ACCENTS.map((value) => ({ value, label: value }))}
          value={color}
          onChange={setColor}
        />
        <div className={styles.row}>
          <ProjectMark color={color} />
          <ProjectMark color={color} emoji="🏠" />
        </div>
      </Section>

      <Section title="Dialog, BottomSheet, Snackbar">
        <div className={styles.row}>
          <Button variant="secondary" onClick={() => setDialogOpen(true)}>
            Open dialog
          </Button>
          <Button variant="secondary" onClick={() => setSheetOpen(true)}>
            Open sheet
          </Button>
          <Button
            variant="secondary"
            onClick={() => setSnackbar({ message: 'Task deleted', undo: () => {} })}
          >
            Show snackbar
          </Button>
        </div>
      </Section>

      <Section title="Skeleton">
        <div className={styles.card} aria-busy="true">
          <TaskRowSkeleton />
          <TaskRowSkeleton />
        </div>
        <Skeleton variant="short" />
      </Section>

      <Section title="EmptyState">
        <EmptyState title="Nothing due" body="Enjoy the quiet." />
      </Section>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Delete task?"
        actions={
          <>
            <Button variant="secondary" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => setDialogOpen(false)}>
              Delete
            </Button>
          </>
        }
      >
        <p>You can undo this for a few seconds.</p>
      </Dialog>

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="New task">
        <TextField label="Title" value={title} onInput={setTitle} autoFocus />
        <p>
          <Button onClick={() => setSheetOpen(false)}>Save</Button>
        </p>
      </BottomSheet>

      <Snackbar
        message={snackbar?.message ?? null}
        onAction={snackbar?.undo}
        onDismiss={() => setSnackbar(null)}
      />
    </Screen>
  );
}
