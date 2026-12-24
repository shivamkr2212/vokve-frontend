'use client';

import {
  Award, Bell, ChartColumn, Heart, LayoutDashboard, LifeBuoy, Package, Salad, ShieldCheck, ShoppingBag, ShoppingCart, Trophy, Wallet, type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cx } from '@/lib/format';

const LINKS: { href: string; label: string; icon: LucideIcon; exact?: boolean; badge?: 'cart' | 'unread' }[] = [
  { href: '/account', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/account/activity', label: 'Steps & activity', icon: ChartColumn },
  { href: '/account/achievements', label: 'Challenges & badges', icon: Award },
  { href: '/account/leaderboard', label: 'Leaderboard', icon: Trophy },
  { href: '/account/wallet', label: 'Coins', icon: Wallet },
  { href: '/account/shop', label: 'Shop', icon: ShoppingBag },
  { href: '/account/cart', label: 'Cart', icon: ShoppingCart, badge: 'cart' },
  { href: '/account/orders', label: 'Orders', icon: Package },
  { href: '/account/wishlist', label: 'Wishlist', icon: Heart },
  { href: '/account/nutrition', label: 'Food & water', icon: Salad },
  { href: '/account/notifications', label: 'Notifications', icon: Bell, badge: 'unread' },
  { href: '/account/profile', label: 'Account & security', icon: ShieldCheck },
  { href: '/account/support', label: 'Help & support', icon: LifeBuoy },
];

/** The member area's sections: a column on a wide screen, a scrolling row on a phone. */
export function AccountNav({ counts }: { counts?: { cart: number; unread: number } }) {
  return <AccountNavView pathname={usePathname()} counts={counts} />;
}

/** The same links without reading the URL — what shows while the counts load. */
export function AccountNavView({ pathname: current, counts }: { pathname: string | null; counts?: { cart: number; unread: number } }) {
  const pathname = current ?? '';
  return (
    <nav aria-label="Your account">
      <ul className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
        {LINKS.map(({ href, label, icon: Icon, exact, badge }) => {
          const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
          const count = badge && counts ? counts[badge] : 0;
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'flex h-10 items-center gap-3 rounded-control px-3 text-[0.9375rem] whitespace-nowrap transition-colors',
                  active ? 'bg-raised font-medium text-ink' : 'text-ink-2 hover:bg-raised/60 hover:text-ink',
                )}
              >
                <Icon className={cx('size-4.5 shrink-0', active ? 'text-brand' : 'text-ink-3')} aria-hidden="true" />
                <span className="flex-1">{label}</span>
                {count > 0 ? (
                  <span className="min-w-5 rounded-full bg-brand px-1.5 text-center font-mono text-[0.6875rem] leading-5 text-white" aria-label={`${count} new`}>
                    {count > 99 ? '99+' : count}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
