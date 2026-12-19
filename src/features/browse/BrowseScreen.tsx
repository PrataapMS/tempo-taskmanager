import { useState } from 'preact/hooks';
import { Link } from 'wouter-preact';
import type { ProjectUseCases } from '@/application/usecases/projects';
import type { Project, ProjectState } from '@/domain';
import { t } from '@/shared/i18n';
import { NEW, useSheetRoute } from '@/shared/sheet-route';
import { subScreenState } from '@/shared/sub-screen';
import { useWatch } from '@/shared/watch-signal';
import { IconButton } from '@/ui/primitives/Button';
import { EmptyState } from '@/ui/primitives/EmptyState';
import { AddIcon, ChevronRightIcon, SettingsIcon, TagIcon } from '@/ui/primitives/icons';
import { ListGroup } from '@/ui/primitives/ListGroup';
import { ProjectMark } from '@/ui/primitives/ProjectMark';
import { Screen } from '@/ui/primitives/Screen';
import { SegmentedControl } from '@/ui/primitives/SegmentedControl';
import { Skeleton } from '@/ui/primitives/Skeleton';
import styles from './BrowseScreen.module.css';

const STATES = (['active', 'paused', 'archived'] as const).map((value) => ({
  value,
  label: t(`project.state.${value}`),
}));

export function BrowseScreen({ projects }: { projects: ProjectUseCases }) {
  const editor = useSheetRoute('project');
  // Only active projects show by default (spec §2); the switch shows paused or archived ones.
  const [state, setState] = useState<ProjectState>('active');
  const list = useWatch<Project[]>((cb) => projects.watch({ state }, cb), [projects, state]);

  return (
    <Screen title={t('nav.browse')}>
      <div className={styles.filter}>
        <SegmentedControl
          label={t('browse.projects.show')}
          options={STATES}
          value={state}
          onChange={setState}
        />
      </div>
      <ListGroup
        title={t('browse.projects')}
        action={<IconButton label={t('project.add')} icon={AddIcon} onClick={() => editor.open(NEW)} />}
      >
        {list.value === undefined ? (
          <li className={styles.row}>
            <Skeleton variant="short" />
          </li>
        ) : (
          list.value.map((project) => (
            <li key={project.id}>
              <Link href={`/project/${project.id}`} state={subScreenState()} className={styles.row}>
                <ProjectMark color={project.color} emoji={project.emoji} />
                <span className={styles.label}>{project.name}</span>
              </Link>
            </li>
          ))
        )}
      </ListGroup>
      {list.value?.length === 0 && (
        <EmptyState title={t(`browse.empty.${state}.title`)} body={t(`browse.empty.${state}.body`)} />
      )}
      <ul className={styles.list} role="list">
        <li>
          <Link href="/labels" state={subScreenState()} className={styles.row}>
            <TagIcon size={24} aria-hidden="true" />
            <span className={styles.label}>{t('browse.labels')}</span>
            <ChevronRightIcon size={20} aria-hidden="true" />
          </Link>
        </li>
        <li>
          <Link href="/settings" state={subScreenState()} className={styles.row}>
            <SettingsIcon size={24} aria-hidden="true" />
            <span className={styles.label}>{t('browse.settings')}</span>
            <ChevronRightIcon size={20} aria-hidden="true" />
          </Link>
        </li>
      </ul>
    </Screen>
  );
}
