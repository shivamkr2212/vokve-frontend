import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AccountNav, AccountNavView } from '@/components/member/AccountNav';
import { SignOutButton, TimezoneCookie } from '@/components/member/forms';
import { Coins } from '@/components/member/ui';
import { displayName } from '@/lib/member/format';
import { memberRead, memberTry } from '@/lib/member/server';
import type { Cart, Me, NotificationCounts, ProfileSummary, Wallet } from '@/lib/member/types';

export const metadata: Metadata = {
  title: { template: '%s · Your VOKVE account', default: 'Your VOKVE account' },
  robots: { index: false, follow: false },
};

async function MemberCard() {
  const [me, wallet, profile] = await Promise.all([memberRead<Me>('/me'), memberRead<Wallet>('/wallet'), memberRead<ProfileSummary>('/me/profile')]);
  const name = displayName(me);
  return (
    <div className="card p-4">
      <div className="flex items-center gap-3">
        {me.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={me.avatarUrl} alt="" className="size-11 rounded-full bg-raised object-cover" />
        ) : (
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-raised text-lg font-medium text-ink" aria-hidden="true">
            {name[0]?.toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{name}</p>
          <p className="truncate text-[0.8125rem] text-ink-3">
            Level {profile.level} · {profile.tierTitle}
          </p>
        </div>
      </div>
      <div className="well mt-3 flex items-center justify-between px-3 py-2.5">
        <span className="text-sm text-ink-2">Coins</span>
        <Coins amount={wallet.balance} className="font-medium text-ink" />
      </div>
      <SignOutButton className="btn-sm mt-3 w-full" />
    </div>
  );
}

/** On a phone the member card is folded into one line, with Sign out at hand. */
async function MemberStrip() {
  const [me, wallet] = await Promise.all([memberRead<Me>('/me'), memberRead<Wallet>('/wallet')]);
  return (
    <div className="card flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">{displayName(me)}</p>
        <Coins amount={wallet.balance} className="text-[0.8125rem] text-ink-2" />
      </div>
      <SignOutButton className="btn-sm" />
    </div>
  );
}

async function NavWithCounts() {
  const [cart, counts] = await Promise.all([memberTry<Cart>('/cart'), memberTry<NotificationCounts>('/notifications/counts')]);
  return <AccountNav counts={{ cart: cart.data?.count ?? 0, unread: counts.data?.unread ?? 0 }} />;
}

export default function AccountLayout({ children }: LayoutProps<'/account'>) {
  return (
    <div className="container-x py-6 sm:py-10">
      <TimezoneCookie />
      <div className="grid gap-6 lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:gap-10">
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="lg:hidden">
            <Suspense fallback={<div className="card h-16 animate-pulse" aria-hidden="true" />}>
              <MemberStrip />
            </Suspense>
          </div>
          <div className="hidden lg:block">
            <Suspense fallback={<div className="card h-44 animate-pulse" aria-hidden="true" />}>
              <MemberCard />
            </Suspense>
          </div>
          <Suspense fallback={<AccountNavView pathname={null} />}>
            <NavWithCounts />
          </Suspense>
        </aside>
        <div id="account" className="min-w-0">
          {children}
        </div>
      </div>
    </div>
  );
}
