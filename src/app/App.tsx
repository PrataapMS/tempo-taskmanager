import { lazy, Suspense } from 'preact/compat';
import { useMemo } from 'preact/hooks';
import { Redirect, Route, Router, Switch } from 'wouter-preact';
import { createBackupUseCases } from '@/application/usecases/backup';
import { createProjectUseCases } from '@/application/usecases/projects';
import { createTaskUseCases } from '@/application/usecases/tasks';
import { BrowseScreen } from '@/features/browse/BrowseScreen';
import { ExitPrompt } from '@/features/exit-prompt/ExitPrompt';
import { GalleryScreen } from '@/features/gallery/GalleryScreen';
import { InboxScreen } from '@/features/inbox/InboxScreen';
import { ProjectScreen } from '@/features/project/ProjectScreen';
import { ProjectEditor } from '@/features/project-editor/ProjectEditor';
import { TaskEditor } from '@/features/task-editor/TaskEditor';
import { TodayScreen } from '@/features/today/TodayScreen';
import { UpcomingScreen } from '@/features/upcoming/UpcomingScreen';
import type { Project } from '@/domain';
import { galleryEnabled } from '@/shared/flags';
import { t } from '@/shared/i18n';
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

// Routes are relative to the Vite base so GitHub Pages sub-path hosting works.
const routerBase = import.meta.env.BASE_URL.replace(/\/$/, '');

export function App({ services }: { services: Services }) {
  const tasks = useMemo(() => createTaskUseCases(services), [services]);
  const backup = useMemo(() => createBackupUseCases(services), [services]);
  const projects = useMemo(() => createProjectUseCases(services), [services]);
  const allProjects = useMemo<Subscribe<Project[]>>(() => (cb) => projects.watch({}, cb), [projects]);
  return (
    <Router base={routerBase}>
      <Switch>
        <Route path="/inbox">
          <InboxScreen tasks={tasks} />
        </Route>
        <Route path="/today" component={TodayScreen} />
        <Route path="/upcoming" component={UpcomingScreen} />
        <Route path="/browse">
          <BrowseScreen projects={projects} />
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
        <Route>
          <Redirect to="/today" replace />
        </Route>
      </Switch>
      {/* Sheets are routes on top of any screen (see useSheetRoute). */}
      <TaskEditor tasks={tasks} projects={allProjects} />
      <ProjectEditor projects={projects} />
      <BottomNav items={tabs} label={t('nav.label')} />
      <ExitPrompt lifecycle={services.lifecycle} />
    </Router>
  );
}
