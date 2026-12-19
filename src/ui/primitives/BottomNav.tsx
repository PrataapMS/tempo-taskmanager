import type { ComponentType } from 'preact';
import { Link, useRoute } from 'wouter-preact';
import styles from './BottomNav.module.css';

export interface BottomNavItem {
  href: string;
  label: string;
  Icon: ComponentType;
}

function NavLink({ href, label, Icon }: BottomNavItem) {
  const [active] = useRoute(href);
  // Tabs replace the history entry, so Back never walks through earlier tabs (spec §10).
  return (
    <Link href={href} replace className={styles.link} aria-current={active ? 'page' : undefined}>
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
