// All user-facing strings (spec §9). Voice: casual, short, never shaming; at most one emoji.
export const en = {
  'app.name': 'Tempo',
  'nav.inbox': 'Inbox',
  'nav.today': 'Today',
  'nav.upcoming': 'Upcoming',
  'nav.browse': 'Browse',
  'nav.label': 'Main',
  'inbox.empty.title': 'Inbox zero',
  'inbox.empty.body': 'Anything without a project lands here.',
  'today.empty.title': 'Nothing due',
  'today.empty.body': 'Enjoy the quiet.',
  'upcoming.empty.title': 'All clear ahead',
  'upcoming.empty.body': 'Tasks with a date will line up here.',
  'browse.empty.title': 'Your projects live here',
  'browse.empty.body': 'Projects, labels and settings are on their way.',
  'action.undo': 'Undo',
  'action.close': 'Close',
  'action.dismiss': 'Dismiss',
  'priority.1': 'Priority 1',
  'priority.2': 'Priority 2',
  'priority.3': 'Priority 3',
  'priority.4': 'Priority 4',
  'progress.value': '{done} of {total} done',
  'backup.fileType': 'Tempo backup',
} as const;

export type MessageKey = keyof typeof en;
