import type { ComponentType } from 'preact';
import { Link, useLocation, useRoute } from 'wouter-preact';
import { goToRoot } from '@/shared/sub-screen';
import styles from './BottomNav.module.css';

export interface BottomNavItem {
  href: string;
  label: string;
  Icon: ComponentType;
}

function NavLink({ href, label, Icon }: BottomNavItem) {
  const [active] = useRoute(href);
  const [, navigate] = useLocation();
  // Tabs replace the history entry, so Back never walks through earlier tabs (spec §10).
  return (
    <Link
      href={href}
      className={styles.link}
      aria-current={active ? 'page' : undefined}
      onClick={(event) => {
        event.preventDefault();
        goToRoot(href, navigate);
      }}
    >
      <Icon />
      <span>{label}</span>
    </Link>
  );
}

export function BottomNav({ items, label }: { items: BottomNavItem[]; label: string }) {
  return (
    <nav className={styles.nav} aria-label={label}>
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item.href}>
            <NavLink {...item} />
          </li>
        ))}
      </ul>
    </nav>
  );
}
