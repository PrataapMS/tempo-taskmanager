import { Redirect, Route, Router, Switch } from 'wouter-preact';
import { BrowseScreen } from '@/features/browse/BrowseScreen';
import { GalleryScreen } from '@/features/gallery/GalleryScreen';
import { InboxScreen } from '@/features/inbox/InboxScreen';
import { TodayScreen } from '@/features/today/TodayScreen';
import { UpcomingScreen } from '@/features/upcoming/UpcomingScreen';
import { galleryEnabled } from '@/shared/flags';
import { t } from '@/shared/i18n';
import { BottomNav, type BottomNavItem } from '@/ui/primitives/BottomNav';
import { BrowseIcon, InboxIcon, TodayIcon, UpcomingIcon } from '@/ui/primitives/icons';

const tabs: BottomNavItem[] = [
  { href: '/inbox', label: t('nav.inbox'), Icon: InboxIcon },
  { href: '/today', label: t('nav.today'), Icon: TodayIcon },
  { href: '/upcoming', label: t('nav.upcoming'), Icon: UpcomingIcon },
  { href: '/browse', label: t('nav.browse'), Icon: BrowseIcon },
];

// Routes are relative to the Vite base so GitHub Pages sub-path hosting works.
const routerBase = import.meta.env.BASE_URL.replace(/\/$/, '');

export function App() {
  return (
    <Router base={routerBase}>
      <Switch>
        <Route path="/inbox" component={InboxScreen} />
        <Route path="/today" component={TodayScreen} />
        <Route path="/upcoming" component={UpcomingScreen} />
        <Route path="/browse" component={BrowseScreen} />
        {galleryEnabled && <Route path="/gallery" component={GalleryScreen} />}
        <Route>
          <Redirect to="/today" replace />
        </Route>
      </Switch>
      <BottomNav items={tabs} label={t('nav.label')} />
    </Router>
  );
}
