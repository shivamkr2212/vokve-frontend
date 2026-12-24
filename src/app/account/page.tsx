import { ArrowRight, CalendarCheck, Coins as CoinsIcon, Droplets, Flame, Footprints, HeartPulse, Route, Salad, Trophy, Users } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { StepBars } from '@/components/member/StepBars';
import { Coins, Empty, Failed, PageSkeleton, PageTitle, Panel, Progress, Stat } from '@/components/member/ui';
import { ago, displayName, km, shortDay, steps, weekdayOf } from '@/lib/member/format';
import { memberRead, memberTry } from '@/lib/member/server';
import type {
  AppNotification, DailyActivity, HealthScore, Hydration, Me, NutritionDay, Order, Page, ProfileSummary, StepGoal, Streak, Wallet,
} from '@/lib/member/types';
import { OrderStatusChip } from '@/components/member/status';

export const metadata: Metadata = { title: 'Overview' };

async function Overview() {
  const [me, profile, wallet, today, week, goal, streak] = await Promise.all([
    memberRead<Me>('/me'),
    memberRead<ProfileSummary>('/me/profile'),
    memberRead<Wallet>('/wallet'),
    memberRead<DailyActivity>('/activity/today'),
    memberRead<DailyActivity[]>('/activity/weekly'),
    memberTry<StepGoal>('/activity/goal'),
    memberTry<Streak>('/streak'),
  ]);
  const target = goal.data?.goal ?? 10000;
  const weekTotal = week.reduce((sum, d) => sum + d.steps, 0);
  const todayShare = Math.min(1, today.steps / target);

  return (
    <>
      <PageTitle
        title={`Hello, ${displayName(me).split(' ')[0]}`}
        lead="Everything in your VOKVE app, on a bigger screen. Steps are counted by your phone — keep it with you."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Steps today"
          icon={Footprints}
          value={steps(today.steps)}
          note={
            <div className="space-y-1.5">
              <Progress value={todayShare} label="Today against your goal" />
              <span className="block">
                {today.steps >= target ? 'Goal reached — well walked!' : `${steps(target - today.steps)} to your ${steps(target)} goal`}
              </span>
            </div>
          }
          href="/account/activity"
        />
        <Stat label="Coins" icon={CoinsIcon} value={<Coins amount={wallet.balance} />} note={`${wallet.earnedToday} earned today of ${wallet.dailyCap}`} href="/account/wallet" />
        <Stat
          label="Streak"
          icon={Flame}
          value={`${streak.data?.currentStreak ?? profile.stats.currentStreak} days`}
          note={`Longest ${streak.data?.longestStreak ?? profile.stats.longestStreak ?? 0} days`}
        />
        <Stat label="All-time steps" icon={Route} value={steps(profile.stats.totalSteps)} note={`Over ${profile.stats.activeDays} active days`} href="/account/activity" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          title="Steps, the last 7 days"
          action={
            <Link href="/account/activity" className="inline-flex items-center gap-1 text-sm text-ink-2 hover:text-ink">
              Every week <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          }
        >
          <p className="-mt-2 mb-5 text-sm text-ink-2">
            <span className="font-mono text-ink">{steps(weekTotal)}</span> steps · {km(week.reduce((s, d) => s + d.distanceKm, 0))}
          </p>
          <StepBars
            caption="Steps on each of the last seven days"
            goal={target}
            bars={week.map(d => ({ key: d.date, label: weekdayOf(d.date), title: `${weekdayOf(d.date)}, ${shortDay(d.date)}`, value: d.steps, current: d.date === today.date }))}
          />
        </Panel>

        <Panel title="Your level">
          <p className="font-mono text-3xl text-ink">Level {profile.level}</p>
          <p className="mt-1 text-sm text-ink-2">{profile.tierTitle}</p>
          <div className="mt-4">
            <Progress value={profile.levelProgress} label="Progress to the next level" />
            <p className="mt-2 text-[0.8125rem] text-ink-3">
              {Math.round(profile.xpIntoLevel)} of {Math.round(profile.xpForNextLevel)} XP to level {profile.level + 1}
            </p>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            {[
              ['Lifetime coins', <Coins key="c" amount={profile.stats.lifetimeCoins} />],
              ['Badges', `${profile.badges.filter(b => b.unlocked).length} of ${profile.badges.length}`],
              ['Orders', profile.stats.orders],
              ['Friends invited', profile.stats.referrals],
              ['Rank', profile.rank ? `#${profile.rank} of ${profile.totalMembers}` : '—'],
              ['Workouts', profile.stats.totalWorkouts],
            ].map(([label, value]) => (
              <div key={String(label)} className="well px-3 py-2.5">
                <dt className="text-[0.75rem] text-ink-3">{label}</dt>
                <dd className="mt-0.5 font-mono text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Suspense fallback={<div className="card h-52 animate-pulse" />}>
          <HealthCard />
        </Suspense>
        <Suspense fallback={<div className="card h-52 animate-pulse" />}>
          <TodayFoodCard />
        </Suspense>
        <Suspense fallback={<div className="card h-52 animate-pulse" />}>
          <WaterCard />
        </Suspense>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Suspense fallback={<div className="card h-64 animate-pulse" />}>
          <RecentNotifications />
        </Suspense>
        <Suspense fallback={<div className="card h-64 animate-pulse" />}>
          <RecentOrders />
        </Suspense>
      </div>
    </>
  );
}

async function HealthCard() {
  const { data, error } = await memberTry<HealthScore>('/health/score');
  return (
    <Panel title={<span className="inline-flex items-center gap-2"><HeartPulse className="size-4 text-ink-3" aria-hidden="true" />Health score</span>}>
      {error ? (
        <Failed error={error} what="health score" />
      ) : (
        <>
          <p className="font-mono text-3xl text-ink">
            {data.score}
            <span className="text-base text-ink-3"> / {data.outOf}</span>
          </p>
          <p className="mt-1 text-sm text-ink-2">{data.band}</p>
          <ul className="mt-4 space-y-2">
            {data.factors.slice(0, 4).map(f => (
              <li key={f.id} className="text-[0.8125rem]">
                <div className="flex justify-between text-ink-2">
                  <span>{f.label}</span>
                  <span className="font-mono">
                    {Math.round(f.points)}/{f.weight}
                  </span>
                </div>
                <div className="mt-1">
                  <Progress value={f.weight ? f.points / f.weight : 0} label={f.label} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}

async function TodayFoodCard() {
  const { data, error } = await memberTry<NutritionDay>('/nutrition/day');
  return (
    <Panel
      title={<span className="inline-flex items-center gap-2"><Salad className="size-4 text-ink-3" aria-hidden="true" />Food today</span>}
      action={<Link href="/account/nutrition" className="text-sm text-ink-2 hover:text-ink">Log food</Link>}
    >
      {error ? (
        <Failed error={error} what="food log" />
      ) : (
        <>
          <p className="font-mono text-3xl text-ink">
            {Math.round(data.totals.calories)}
            <span className="text-base text-ink-3"> / {Math.round(data.goals?.calories ?? 0)} kcal</span>
          </p>
          <p className="mt-1 text-sm text-ink-2">{data.entries.length ? `${data.entries.length} things logged` : 'Nothing logged yet today'}</p>
          <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-[0.8125rem]">
            {(
              [
                ['Protein', data.totals.proteinG],
                ['Carbs', data.totals.carbsG],
                ['Fat', data.totals.fatsG],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="well px-2 py-2">
                <dt className="text-ink-3">{label}</dt>
                <dd className="font-mono text-ink">{Math.round(value)} g</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </Panel>
  );
}

async function WaterCard() {
  const { data, error } = await memberTry<Hydration>('/hydration/today');
  return (
    <Panel
      title={<span className="inline-flex items-center gap-2"><Droplets className="size-4 text-ink-3" aria-hidden="true" />Water today</span>}
      action={<Link href="/account/nutrition#water" className="text-sm text-ink-2 hover:text-ink">Add water</Link>}
    >
      {error ? (
        <Failed error={error} what="water log" />
      ) : (
        <>
          <p className="font-mono text-3xl text-ink">
            {(data.consumedMl / 1000).toFixed(2)}
            <span className="text-base text-ink-3"> / {(data.goalMl / 1000).toFixed(1)} L</span>
          </p>
          <div className="mt-4">
            <Progress value={data.goalMl ? data.consumedMl / data.goalMl : 0} label="Water against your goal" />
          </div>
          <p className="mt-2 text-[0.8125rem] text-ink-3">
            {data.consumedMl >= data.goalMl ? 'Goal reached today.' : `${Math.max(0, data.goalMl - data.consumedMl)} ml to go`}
          </p>
        </>
      )}
    </Panel>
  );
}

async function RecentNotifications() {
  const { data, error } = await memberTry<Page<AppNotification>>('/notifications?limit=4');
  return (
    <Panel
      title="Latest notifications"
      action={<Link href="/account/notifications" className="text-sm text-ink-2 hover:text-ink">See all</Link>}
    >
      {error ? (
        <Failed error={error} what="notifications" />
      ) : data.data.length === 0 ? (
        <Empty title="Nothing yet">Rewards, challenge news and order updates will show here.</Empty>
      ) : (
        <ul className="divide-y divide-hairline">
          {data.data.map(n => (
            <li key={n.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
              <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? 'bg-transparent' : 'bg-brand'}`} aria-label={n.read ? undefined : 'Unread'} />
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">{n.title}</p>
                <p className="line-clamp-2 text-sm text-ink-2">{n.message}</p>
                <p className="mt-0.5 text-xs text-ink-3">{ago(n.createdAt)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

async function RecentOrders() {
  const { data, error } = await memberTry<Page<Order>>('/orders?limit=3');
  return (
    <Panel title="Recent orders" action={<Link href="/account/orders" className="text-sm text-ink-2 hover:text-ink">All orders</Link>}>
      {error ? (
        <Failed error={error} what="orders" />
      ) : data.data.length === 0 ? (
        <Empty title="No orders yet" action={<Link href="/account/shop" className="btn btn-secondary btn-sm">Spend your coins</Link>}>
          Rewards you redeem with coins — here or in the app — show up here.
        </Empty>
      ) : (
        <ul className="divide-y divide-hairline">
          {data.data.map(o => (
            <li key={o.id}>
              <Link href={`/account/orders/${encodeURIComponent(o.id)}`} className="flex items-center gap-3 py-3 hover:opacity-80">
                <span className="grid size-10 shrink-0 place-items-center rounded-control bg-raised text-xl" aria-hidden="true">
                  {o.items[0]?.emoji ?? '📦'}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{o.items.map(i => i.title).join(', ')}</p>
                  <p className="text-xs text-ink-3">
                    #{o.number} · {ago(o.placedAt)}
                  </p>
                </div>
                <OrderStatusChip status={o.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export default function AccountOverviewPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Overview />
      <div className="mt-6 flex flex-wrap gap-3 text-sm text-ink-3">
        <span className="inline-flex items-center gap-1.5"><CalendarCheck className="size-4" aria-hidden="true" />Days end at midnight in your time zone.</span>
        <span className="inline-flex items-center gap-1.5"><Trophy className="size-4" aria-hidden="true" />Coins are earned in the app as your steps sync.</span>
        <span className="inline-flex items-center gap-1.5"><Users className="size-4" aria-hidden="true" />Invite friends from Coins.</span>
      </div>
    </Suspense>
  );
}
