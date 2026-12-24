import { Award, CheckCircle2, Coins as CoinsIcon, Dumbbell, Flame, Footprints, Lock, Package, Users, type LucideIcon } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Coins, Empty, Failed, PageSkeleton, PageTitle, Panel, Progress, Stat } from '@/components/member/ui';
import { cx } from '@/lib/format';
import { onDate, steps } from '@/lib/member/format';
import { memberRead, memberTry } from '@/lib/member/server';
import type { Achievement, Challenge, ProfileSummary } from '@/lib/member/types';

export const metadata: Metadata = { title: 'Challenges & badges' };

const BADGE_ICONS: Record<string, LucideIcon> = { flame: Flame, footprints: Footprints, dumbbell: Dumbbell, coins: CoinsIcon, package: Package, users: Users };

const UNITS: Record<string, string> = { steps: 'steps', calories: 'kcal', minutes: 'min', days: 'days', workouts: 'workouts', distance: 'km' };
const amount = (metric: string, n: number) => `${steps(n)} ${UNITS[metric] ?? ''}`.trim();

const CADENCE: Record<Challenge['cadence'], string> = { daily: 'Today', weekly: 'This week', monthly: 'This month' };

function ChallengeCard({ c }: { c: Challenge }) {
  const done = Boolean(c.completedAt) || c.progress >= c.goal;
  return (
    <li className="card flex gap-4 p-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-control bg-raised text-2xl" aria-hidden="true">
        {c.emoji}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-medium text-ink">{c.title}</p>
            <p className="text-sm text-ink-2">{c.description}</p>
          </div>
          <span className="chip shrink-0">
            <Coins amount={c.rewardCoins} signed />
          </span>
        </div>
        <div className="mt-3">
          <Progress value={c.goal ? c.progress / c.goal : 0} label={`${c.title} progress`} />
        </div>
        <div className="mt-1.5 flex flex-wrap justify-between gap-2 text-[0.8125rem]">
          <span className="font-mono text-ink-2">
            {amount(c.metric, Math.min(c.progress, c.goal))} / {amount(c.metric, c.goal)}
          </span>
          {done ? (
            <span className="inline-flex items-center gap-1 text-positive">
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              {c.completedAt ? `Completed ${onDate(c.completedAt)}` : 'Completed'}
              {c.rewardPaid ? ' · coins paid' : ''}
            </span>
          ) : (
            <span className="text-ink-3">{c.endsOn ? `Ends ${onDate(`${c.endsOn}T18:29:00Z`)}` : ''}</span>
          )}
        </div>
      </div>
    </li>
  );
}

async function Content() {
  const [profile, challenges, achievements] = await Promise.all([
    memberRead<ProfileSummary>('/me/profile'),
    memberTry<Challenge[]>('/challenges'),
    memberTry<Achievement[]>('/achievements'),
  ]);
  const unlocked = profile.badges.filter(b => b.unlocked);
  const doneChallenges = challenges.data?.filter(c => c.completedAt || c.progress >= c.goal) ?? [];
  const achieved = achievements.data?.filter(a => a.achievedAt) ?? [];

  return (
    <>
      <PageTitle title="Challenges & badges" lead="Challenges reset on their own — daily, weekly and monthly. Coins for a finished one land in your wallet automatically." />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Challenges completed now" icon={CheckCircle2} value={`${doneChallenges.length} of ${challenges.data?.length ?? 0}`} />
        <Stat label="Badges unlocked" icon={Award} value={`${unlocked.length} of ${profile.badges.length}`} />
        <Stat label="Achievements" icon={Footprints} value={`${achieved.length} of ${achievements.data?.length ?? 0}`} />
      </div>

      <Panel title="Challenges" className="mt-4">
        {challenges.error ? (
          <Failed error={challenges.error} what="challenges" />
        ) : challenges.data.length === 0 ? (
          <Empty title="No challenges running">New ones start soon — the app will tell you.</Empty>
        ) : (
          (['daily', 'weekly', 'monthly'] as const).map(cadence => {
            const list = challenges.data.filter(c => c.cadence === cadence);
            if (!list.length) return null;
            return (
              <div key={cadence} className="mb-5 last:mb-0">
                <h3 className="section-label mb-2">{CADENCE[cadence]}</h3>
                <ul className="grid gap-3 xl:grid-cols-2">
                  {list.map(c => (
                    <ChallengeCard key={c.id} c={c} />
                  ))}
                </ul>
              </div>
            );
          })
        )}
      </Panel>

      <Panel title="Badges" className="mt-4">
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {profile.badges.map(b => {
            const Icon = BADGE_ICONS[b.icon] ?? Award;
            return (
              <li key={b.id} className={cx('well flex items-start gap-3 p-4', !b.unlocked && 'opacity-80')}>
                <span className={cx('icon-box', b.unlocked && 'bg-brand text-white')}>
                  {b.unlocked ? <Icon className="size-4.5" aria-hidden="true" /> : <Lock className="size-4" aria-hidden="true" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink">{b.label}</p>
                  <p className="text-sm text-ink-2">{b.description}</p>
                  {b.unlocked ? (
                    <p className="mt-1 text-[0.8125rem] text-positive">Unlocked{b.unlockedAt ? ` ${onDate(b.unlockedAt)}` : ''}</p>
                  ) : (
                    <div className="mt-2">
                      <Progress value={b.progress} label={`${b.label} progress`} />
                      <p className="mt-1 font-mono text-[0.75rem] text-ink-3">
                        {steps(b.value)} / {steps(b.goal)}
                      </p>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel title="Achievements" className="mt-4">
        {achievements.error ? (
          <Failed error={achievements.error} what="achievements" />
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {achievements.data.map(a => (
              <li key={a.id} className="well flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-ink">{a.label}</p>
                  <p className="font-mono text-[0.75rem] text-ink-3">{amount(a.metric, a.value)}</p>
                </div>
                {a.achievedAt ? (
                  <span className="chip text-positive">
                    <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    {onDate(a.achievedAt)}
                  </span>
                ) : (
                  <span className="chip text-ink-3">
                    <Lock className="size-3.5" aria-hidden="true" />
                    Not yet
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}

export default function AchievementsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  );
}
