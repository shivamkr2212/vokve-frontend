import { Award, Bell, Coins as CoinsIcon, Footprints, type LucideIcon } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { MarkAllReadButton, MarkReadButton } from '@/components/member/forms';
import { Empty, Failed, PageSkeleton, PageTitle } from '@/components/member/ui';
import { cx } from '@/lib/format';
import { ago, when } from '@/lib/member/format';
import { memberTry } from '@/lib/member/server';
import type { AppNotification, NotificationCounts, Page } from '@/lib/member/types';

export const metadata: Metadata = { title: 'Notifications' };

const TABS: { value: 'all' | 'activity' | 'reward' | 'system'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'activity', label: 'Activity' },
  { value: 'reward', label: 'Rewards' },
  { value: 'system', label: 'Account' },
];

const ICONS: Record<string, LucideIcon> = { activity: Footprints, reward: CoinsIcon, challenge: Award, system: Bell };

async function Content({ searchParams }: { searchParams: PageProps<'/account/notifications'>['searchParams'] }) {
  const query = await searchParams;
  const tab = TABS.find(t => t.value === query.category)?.value ?? 'all';
  const cursor = typeof query.cursor === 'string' && /^[\w.:-]{1,200}$/.test(query.cursor) ? query.cursor : undefined;
  const [list, counts] = await Promise.all([
    memberTry<Page<AppNotification>>('/notifications', { category: tab === 'all' ? undefined : tab, cursor, limit: 25 }),
    memberTry<NotificationCounts>('/notifications/counts'),
  ]);
  const href = (t: string, c?: string | null) => {
    const p = new URLSearchParams();
    if (t !== 'all') p.set('category', t);
    if (c) p.set('cursor', c);
    return `/account/notifications${p.size ? `?${p}` : ''}`;
  };
  const unread = counts.data?.unread ?? 0;

  return (
    <>
      <PageTitle
        title="Notifications"
        lead={unread ? `${unread} unread. Reading one here marks it read in the app too.` : 'You are all caught up.'}
        action={<MarkAllReadButton disabled={unread === 0} />}
      />
      <div className="mb-4 flex gap-1.5 overflow-x-auto" role="tablist" aria-label="Kind">
        {TABS.map(t => (
          <Link key={t.value} href={href(t.value)} role="tab" aria-selected={tab === t.value} className={cx('chip shrink-0', tab === t.value && 'bg-ink text-bg')} scroll={false}>
            {t.label}
            {counts.data ? <span className="text-ink-3">{counts.data[t.value]}</span> : null}
          </Link>
        ))}
      </div>
      {list.error ? (
        <Failed error={list.error} what="notifications" />
      ) : list.data.data.length === 0 ? (
        <Empty title="Nothing here">Rewards, challenge news, order updates and account alerts show up here.</Empty>
      ) : (
        <>
          <ul className="card divide-y divide-hairline">
            {list.data.data.map(n => {
              const Icon = ICONS[n.topic] ?? Bell;
              return (
                <li key={n.id} className={cx('flex gap-3 px-4 py-4 sm:px-5', !n.read && 'bg-raised/50')}>
                  <span className="icon-box [--size:2.25rem]">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-start justify-between gap-3">
                      <span className="text-sm font-medium text-ink">{n.title}</span>
                      <time dateTime={n.createdAt} title={when(n.createdAt)} className="shrink-0 text-xs text-ink-3">
                        {ago(n.createdAt)}
                      </time>
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed text-ink-2">{n.message}</p>
                    {!n.read ? (
                      <div className="mt-1.5 flex items-center gap-2">
                        <span className="status-dot bg-brand" aria-hidden="true" />
                        <span className="sr-only">Unread.</span>
                        <MarkReadButton notificationId={n.id} />
                      </div>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-5 flex justify-between">
            {cursor ? <Link href={href(tab)} className="btn btn-secondary btn-sm">Newest</Link> : <span />}
            {list.data.nextCursor ? <Link href={href(tab, list.data.nextCursor)} className="btn btn-secondary btn-sm">Older</Link> : null}
          </div>
        </>
      )}
    </>
  );
}

export default function NotificationsPage(props: PageProps<'/account/notifications'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content searchParams={props.searchParams} />
    </Suspense>
  );
}
