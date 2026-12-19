import { lazy, Suspense } from 'preact/compat';
import { useMemo } from 'preact/hooks';
import { Redirect, Route, Router, Switch, useLocation } from 'wouter-preact';
import { createAgendaUseCases } from '@/application/usecases/agenda';
import { createBackupUseCases } from '@/application/usecases/backup';
import { createLabelUseCases } from '@/application/usecases/labels';
import { createProjectUseCases } from '@/application/usecases/projects';
import { createQuickAddUseCases } from '@/application/usecases/quick-add';
import { createTaskUseCases } from '@/application/usecases/tasks';
import { BrowseScreen } from '@/features/browse/BrowseScreen';
import { ExitPrompt } from '@/features/exit-prompt/ExitPrompt';
import { GalleryScreen } from '@/features/gallery/GalleryScreen';
import { InboxScreen } from '@/features/inbox/InboxScreen';
import { LabelEditor } from '@/features/label-editor/LabelEditor';
import { LabelsScreen } from '@/features/labels/LabelsScreen';
import { QuickAdd } from '@/features/quick-add/QuickAdd';
import { ProjectScreen } from '@/features/project/ProjectScreen';
import { ProjectEditor } from '@/features/project-editor/ProjectEditor';
import { TaskEditor } from '@/features/task-editor/TaskEditor';
import { UndoSnackbar } from '@/features/undo/UndoSnackbar';
import { TodayScreen } from '@/features/today/TodayScreen';
import { UpcomingScreen } from '@/features/upcoming/UpcomingScreen';
import type { Label, Project } from '@/domain';
import { galleryEnabled } from '@/shared/flags';
import { t } from '@/shared/i18n';
import { LabelsProvider } from '@/shared/labels';
import { lastTab, useTabMemory } from '@/shared/tab-memory';
import type { Subscribe } from '@/shared/watch-signal';
import { BottomNav, type BottomNavItem } from '@/ui/primitives/BottomNav';
import { BrowseIcon, InboxIcon, TodayIcon, UpcomingIcon } from '@/ui/primitives/icons';
import type { Services } from './composition-root';

// Spec §12: settings loads as its own chunk, on demand.
const SettingsScreen = lazy(() =>
  import('@/features/settings/SettingsScreen').then((m) => ({ default: m.SettingsScreen })),
);

const tabs: BottomNavItem[] = [
  { href: '/inbox', label: t('nav.inbox'), Icon: InboxIcon },
  { href: '/today', label: t('nav.today'), Icon: TodayIcon },
  { href: '/upcoming', label: t('nav.upcoming'), Icon: UpcomingIcon },
  { href: '/browse', label: t('nav.browse'), Icon: BrowseIcon },
];

const TAB_PATHS = tabs.map((tab) => tab.href);

function TabMemory() {
  const [path] = useLocation();
  useTabMemory(path, TAB_PATHS);
  return null;
}

// Routes are relative to the Vite base so GitHub Pages sub-path hosting works.
const routerBase = import.meta.env.BASE_URL.replace(/\/$/, '');

export function App({ services }: { services: Services }) {
  const tasks = useMemo(() => createTaskUseCases(services), [services]);
  const backup = useMemo(() => createBackupUseCases(services), [services]);
  const projects = useMemo(() => createProjectUseCases(services), [services]);
  const labels = useMemo(() => createLabelUseCases(services), [services]);
  const quickAdd = useMemo(
    () => createQuickAddUseCases({ tasks, projects, labels }),
    [tasks, projects, labels],
  );
  const agenda = useMemo(() => createAgendaUseCases(services), [services]);
  const allLabels = useMemo<Subscribe<Label[]>>(() => (cb) => labels.watch({}, cb), [labels]);
  const allProjects = useMemo<Subscribe<Project[]>>(() => (cb) => projects.watch({}, cb), [projects]);
  return (
    <Router base={routerBase}>
      <LabelsProvider labels={allLabels}>
        <Switch>
          <Route path="/inbox">
            <InboxScreen
              agenda={agenda}
              tasks={tasks}
              footer={<QuickAdd quickAdd={quickAdd} projects={allProjects} labels={allLabels} />}
            />
          </Route>
          <Route path="/today">
            <TodayScreen agenda={agenda} tasks={tasks} />
          </Route>
          <Route path="/upcoming">
            <UpcomingScreen agenda={agenda} tasks={tasks} />
          </Route>
          <Route path="/browse">
            <BrowseScreen projects={projects} />
          </Route>
          <Route path="/labels">
            <LabelsScreen labels={labels} />
          </Route>
          <Route path="/project/:id">
            {(params) => <ProjectScreen key={params.id} id={params.id} projects={projects} tasks={tasks} />}
          </Route>
          <Route path="/settings">
            <Suspense fallback={null}>
              <SettingsScreen
                settings={services.settings}
                storage={services.storage}
                backup={backup}
                errorLog={services.errorLog}
                clock={services.clock}
                appVersion={__APP_VERSION__}
              />
            </Suspense>
          </Route>
          {galleryEnabled && <Route path="/gallery" component={GalleryScreen} />}
          {/* Spec §10 deep link; the editor sheet opens over the Inbox. */}
          <Route path="/task/:id">
            {(params) => <Redirect to={`/inbox?task=${encodeURIComponent(params.id)}`} replace />}
          </Route>
          <Route>
            <Redirect to={lastTab(TAB_PATHS, '/today')} replace />
          </Route>
        </Switch>
        {/* Sheets are routes on top of any screen (see useSheetRoute). */}
        <TaskEditor tasks={tasks} projects={allProjects} labels={allLabels} />
        <ProjectEditor projects={projects} />
        <LabelEditor labels={labels} />
        <BottomNav items={tabs} label={t('nav.label')} />
        <UndoSnackbar undo={services.undo} />
        <ExitPrompt lifecycle={services.lifecycle} />
        <TabMemory />
      </LabelsProvider>
    </Router>
  );
}
