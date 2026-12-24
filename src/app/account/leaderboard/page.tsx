import { Trophy } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Coins, Empty, Failed, PageSkeleton, PageTitle, Panel, Stat } from '@/components/member/ui';
import { cx } from '@/lib/format';
import { steps, weekLabel } from '@/lib/member/format';
import { memberTry } from '@/lib/member/server';
import type { Leaderboard, LeaderboardEntry } from '@/lib/member/types';

export const metadata: Metadata = { title: 'Leaderboard' };

function Row({ e }: { e: LeaderboardEntry }) {
  return (
    <li className={cx('flex items-center gap-3 px-4 py-3', e.isCurrentUser && 'bg-raised')}>
      <span className={cx('w-8 text-center font-mono text-sm', e.rank <= 3 ? 'font-medium text-ink' : 'text-ink-3')}>{e.rank}</span>
      {e.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={e.avatarUrl} alt="" className="size-9 rounded-full bg-raised object-cover" loading="lazy" />
      ) : (
        <span className="grid size-9 place-items-center rounded-full bg-raised text-sm text-ink-2" aria-hidden="true">
          {e.name[0]?.toUpperCase() ?? '·'}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">
          {e.name}
          {e.isCurrentUser ? <span className="ml-1.5 text-ink-3">(you)</span> : null}
        </p>
        {e.location ? <p className="truncate text-xs text-ink-3">{e.location}</p> : null}
      </div>
      <span className="font-mono text-sm text-ink">{steps(e.score)}</span>
      {e.perk ? <span className="chip hidden sm:inline-flex">{e.perk}</span> : null}
    </li>
  );
}

async function Content() {
  const board = await memberTry<Leaderboard>('/leaderboard', { limit: 50 });
  if (board.error) return <Failed error={board.error} what="leaderboard" />;
  const { period, entries, me, total } = board.data;
  return (
    <>
      <PageTitle title="Leaderboard" lead={`This week's ranking: ${weekLabel(period.start, period.end)}. It resets every Sunday night.`} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Your rank" icon={Trophy} value={me ? `#${me.rank}` : '—'} note={me ? `of ${total} walkers` : 'Walk this week to be ranked'} />
        <Stat label="Your score" value={me ? steps(me.score) : '—'} />
        <Stat label="Your coins" value={me ? <Coins amount={me.coins} /> : '—'} />
      </div>
      <Panel title="Top walkers" className="mt-4" bare>
        {entries.length === 0 ? (
          <div className="px-5 pb-5 sm:px-6 sm:pb-6">
            <Empty title="Nobody ranked yet this week">The first steps synced this week put you on the board.</Empty>
          </div>
        ) : (
          <ol className="divide-y divide-hairline pb-2">
            {entries.map(e => (
              <Row key={e.id} e={e} />
            ))}
            {me && !entries.some(e => e.isCurrentUser) ? <Row e={me} /> : null}
          </ol>
        )}
      </Panel>
    </>
  );
}

export default function LeaderboardPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  );
}
