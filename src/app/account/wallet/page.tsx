import { ArrowDownLeft, ArrowUpRight, Clock, Gift, Hourglass } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { CopyButton } from '@/components/client/CopyButton';
import { Coins, Empty, Failed, PageSkeleton, PageTitle, Panel, Progress, Stat } from '@/components/member/ui';
import { cx } from '@/lib/format';
import { coins, onDate, when } from '@/lib/member/format';
import { memberRead, memberTry } from '@/lib/member/server';
import type { CoinSource, CoinTransaction, Page, ReferralSummary, Wallet } from '@/lib/member/types';

export const metadata: Metadata = { title: 'Coins' };

const SOURCES: { value: CoinSource | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'steps', label: 'Steps' },
  { value: 'streak', label: 'Streaks' },
  { value: 'challenge', label: 'Challenges' },
  { value: 'referral', label: 'Friends' },
  { value: 'purchase', label: 'Spent' },
  { value: 'refund', label: 'Refunds' },
];

const CURSOR = /^[\w.:-]{1,200}$/;

async function Content({ searchParams }: { searchParams: PageProps<'/account/wallet'>['searchParams'] }) {
  const query = await searchParams;
  const source = SOURCES.find(s => s.value === query.source)?.value ?? 'all';
  const cursor = typeof query.cursor === 'string' && CURSOR.test(query.cursor) ? query.cursor : undefined;
  const [wallet, history, rules, referral] = await Promise.all([
    memberRead<Wallet>('/wallet'),
    memberTry<Page<CoinTransaction>>('/wallet/transactions', { limit: 25, cursor, source: source === 'all' ? undefined : source }),
    memberTry<Page<{ source: string; title: string; detail: string; reward: number }>>('/wallet/earn-rules'),
    memberTry<ReferralSummary>('/referrals/me'),
  ]);
  const link = (s: string, c?: string | null) => {
    const params = new URLSearchParams();
    if (s !== 'all') params.set('source', s);
    if (c) params.set('cursor', c);
    const q = params.toString();
    return `/account/wallet${q ? `?${q}` : ''}`;
  };

  return (
    <>
      <PageTitle title="Coins" lead="Coins come from verified steps, streaks, challenges and friends. Spend them in the shop — here or in the app." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Balance" value={<Coins amount={wallet.balance} />} note={wallet.pending ? `${coins(wallet.pending)} on the way` : 'Ready to spend'} />
        <Stat
          label="Earned today"
          value={<Coins amount={wallet.earnedToday} />}
          note={
            <div className="space-y-1.5">
              <Progress value={wallet.dailyCap ? wallet.earnedToday / wallet.dailyCap : 0} label="Today against the daily limit" />
              <span className="block">{coins(wallet.remainingToday)} more can be earned today</span>
            </div>
          }
        />
        <Stat label="This month" value={<Coins amount={wallet.monthSummary.net} signed />} note={`${coins(wallet.monthSummary.earned)} earned · ${coins(wallet.monthSummary.spent)} spent`} />
        <Stat label="Lifetime earned" value={<Coins amount={wallet.lifetimeEarned} />} />
      </div>

      {wallet.expiresAt ? (
        <p className={cx('well mt-3 flex items-center gap-2 px-4 py-3 text-sm', wallet.expiryDaysLeft <= 14 ? 'text-pending' : 'text-ink-2')}>
          <Hourglass className="size-4 shrink-0" aria-hidden="true" />
          Coins you do not use expire after a while without activity — yours are safe until {onDate(wallet.expiresAt)} ({wallet.expiryDaysLeft} days). Walking keeps them.
        </p>
      ) : null}

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title="History" bare>
          <div className="flex gap-1.5 overflow-x-auto px-5 pb-3 sm:px-6" role="tablist" aria-label="Filter coins">
            {SOURCES.map(s => (
              <Link
                key={s.value}
                href={link(s.value)}
                role="tab"
                aria-selected={s.value === source}
                className={cx('chip shrink-0', s.value === source ? 'bg-ink text-bg' : 'hover:text-ink')}
                scroll={false}
              >
                {s.label}
              </Link>
            ))}
          </div>
          {history.error ? (
            <div className="px-5 pb-5 sm:px-6">
              <Failed error={history.error} what="coin history" />
            </div>
          ) : history.data.data.length === 0 ? (
            <div className="px-5 pb-5 sm:px-6">
              <Empty title="Nothing here yet">Coins you earn and spend show up here as they happen.</Empty>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-hairline border-t border-hairline">
                {history.data.data.map(t => (
                  <li key={t.id} className="flex items-center gap-3 px-5 py-3 sm:px-6">
                    <span className={cx('icon-box [--size:2.25rem]', t.amount >= 0 ? 'text-positive' : 'text-ink-2')}>
                      {t.amount >= 0 ? <ArrowDownLeft className="size-4" aria-hidden="true" /> : <ArrowUpRight className="size-4" aria-hidden="true" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{t.title}</p>
                      <p className="text-xs text-ink-3">{t.earnedFor?.label ?? when(t.createdAt)}</p>
                    </div>
                    <Coins amount={t.amount} signed className={cx('text-sm', t.amount >= 0 ? 'text-positive' : 'text-ink')} />
                  </li>
                ))}
              </ul>
              <div className="flex justify-between gap-3 px-5 py-4 sm:px-6">
                {cursor ? (
                  <Link href={link(source)} className="btn btn-secondary btn-sm">
                    Newest
                  </Link>
                ) : (
                  <span />
                )}
                {history.data.nextCursor ? (
                  <Link href={link(source, history.data.nextCursor)} className="btn btn-secondary btn-sm">
                    Older
                  </Link>
                ) : null}
              </div>
            </>
          )}
        </Panel>

        <div className="space-y-4">
          <Panel title="How to earn">
            {rules.error ? (
              <Failed error={rules.error} what="earning rules" />
            ) : (
              <ul className="space-y-2">
                {rules.data.data.map(r => (
                  <li key={r.source} className="well flex items-center justify-between gap-3 px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-ink">{r.title}</p>
                      <p className="text-xs text-ink-3">{r.detail}</p>
                    </div>
                    <Coins amount={r.reward} signed className="text-sm text-ink" />
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-3">
              <Clock className="size-3.5" aria-hidden="true" />
              Up to {coins(wallet.dailyCap)} coins a day.
            </p>
          </Panel>

          {referral.data ? (
            <Panel title={<span className="inline-flex items-center gap-2"><Gift className="size-4 text-ink-3" aria-hidden="true" />Invite friends</span>}>
              <p className="text-sm text-ink-2">
                You get <Coins amount={referral.data.rewards.inviter} className="text-ink" /> and your friend gets{' '}
                <Coins amount={referral.data.rewards.invitee} className="text-ink" /> {referral.data.rewards.qualifier}.
              </p>
              <div className="well mt-3 flex items-center justify-between gap-3 px-4 py-3">
                <span className="font-mono text-lg tracking-wider text-ink">{referral.data.code}</span>
                <CopyButton value={referral.data.shareUrl} label="Copy link" copiedLabel="Copied" />
              </div>
              <p className="mt-3 text-[0.8125rem] text-ink-3">
                {referral.data.stats.successful} joined · {referral.data.stats.pending} on the way · {coins(referral.data.stats.coinsEarned)} coins earned
              </p>
            </Panel>
          ) : null}
        </div>
      </div>
    </>
  );
}

export default function WalletPage(props: PageProps<'/account/wallet'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content searchParams={props.searchParams} />
    </Suspense>
  );
}
