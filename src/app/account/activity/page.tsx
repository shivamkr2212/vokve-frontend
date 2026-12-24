import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { StepBars } from '@/components/member/StepBars';
import { Failed, PageSkeleton, PageTitle, Panel, Stat } from '@/components/member/ui';
import { addDays, isDay, km, longDay, mondayOf, monthLabel, monthYearLabel, shortDay, steps, weekdayOf, weekLabel } from '@/lib/member/format';
import { memberRead, memberTry } from '@/lib/member/server';
import type { ActivityRange, DailyActivity, StepGoal } from '@/lib/member/types';

export const metadata: Metadata = { title: 'Steps & activity' };

const WEEKS = 12;

function range(from: string, to: string, granularity: ActivityRange['granularity']) {
  return memberTry<ActivityRange>('/activity/range', { from, to, granularity });
}

/**
 * A chart starts where the walking does: the empty weeks or months before a
 * member's first step say nothing and read as missing data. At least `keep`
 * columns stay, so a new member's chart is not one lonely bar.
 */
function fromFirstSteps<T extends { steps: number }>(points: T[], keep: number): T[] {
  const first = points.findIndex(p => p.steps > 0);
  if (first < 0) return points;
  return points.slice(Math.max(0, Math.min(first, points.length - keep)));
}

const dayCount = (from: string, to: string) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000) + 1;

async function Activity({ searchParams }: { searchParams: PageProps<'/account/activity'>['searchParams'] }) {
  const [query, today, goal] = await Promise.all([searchParams, memberRead<DailyActivity>('/activity/today'), memberTry<StepGoal>('/activity/goal')]);
  const target = goal.data?.goal ?? 10000;
  const thisMonday = mondayOf(today.date);
  const asked = typeof query.week === 'string' && isDay(query.week) ? mondayOf(query.week) : thisMonday;
  // Never a week in the future, never before the twelve weeks shown.
  const firstMonday = addDays(thisMonday, -7 * (WEEKS - 1));
  const week = asked > thisMonday ? thisMonday : asked < firstMonday ? firstMonday : asked;
  const weekEnd = addDays(week, 6) > today.date ? today.date : addDays(week, 6);
  const monthsFrom = `${addDays(`${today.date.slice(0, 7)}-15`, -330).slice(0, 7)}-01`;

  const [weeks, days, months, daily] = await Promise.all([
    range(firstMonday, today.date, 'week'),
    range(week, weekEnd, 'day'),
    range(monthsFrom, today.date, 'month'),
    range(firstMonday, today.date, 'day'),
  ]);
  // The average a day since the first step in these twelve weeks — not over
  // weeks before the member started, which only pull it down.
  const firstStep = daily.error ? null : (daily.data.points.find(p => p.steps > 0)?.start ?? null);
  const average = firstStep && !weeks.error ? weeks.data.totals.steps / dayCount(firstStep, today.date) : null;

  const prev = week > firstMonday ? addDays(week, -7) : null;
  const next = week < thisMonday ? addDays(week, 7) : null;

  return (
    <>
      <PageTitle title="Steps & activity" lead="Your steps week by week and day by day, as your phone counted them. Every figure here is the same one the app shows." />

      {weeks.error ? (
        <Failed error={weeks.error} what="weekly steps" />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label={`Last ${WEEKS} weeks`} value={steps(weeks.data.totals.steps)} note={km(weeks.data.totals.distanceKm)} />
            <Stat
              label="Average a day"
              value={average === null ? '—' : steps(average)}
              note={firstStep ? (firstStep === firstMonday ? `Over ${WEEKS} weeks` : `Since ${longDay(firstStep)}`) : 'No steps yet'}
            />
            <Stat
              label="Best week"
              value={steps(Math.max(0, ...weeks.data.points.map(p => p.steps)))}
              note={(() => {
                const best = weeks.data.points.reduce((a, b) => (b.steps > a.steps ? b : a), weeks.data.points[0]);
                return best ? weekLabel(best.start, best.end) : null;
              })()}
            />
            <Stat
              label="Best day"
              value={weeks.data.best ? steps(weeks.data.best.steps) : '—'}
              note={weeks.data.best ? longDay(weeks.data.best.date) : `${weeks.data.totals.activeDays} active days`}
            />
          </div>

          <Panel title={`Steps by week`} className="mt-4">
            <p className="-mt-2 mb-5 text-sm text-ink-2">Weeks run Monday to Sunday. Pick a week to see its days.</p>
            <StepBars
              caption={`Steps in each week, up to ${WEEKS} weeks back`}
              goal={target * 7}
              goalLabel="Weekly goal"
              bars={fromFirstSteps(weeks.data.points, 4).map(p => ({
                key: p.start,
                label: shortDay(p.start),
                title: weekLabel(p.start, p.end),
                value: p.steps,
                href: `/account/activity?week=${p.start}`,
                current: p.start === week,
              }))}
            />
          </Panel>
        </>
      )}

      <Panel
        className="mt-4"
        title={week === thisMonday ? 'This week, day by day' : `Week of ${shortDay(week)}`}
        action={
          <div className="flex items-center gap-1">
            {prev ? (
              <Link href={`/account/activity?week=${prev}`} className="btn btn-secondary btn-sm px-2.5" aria-label="The week before" scroll={false}>
                <ChevronLeft className="size-4" aria-hidden="true" />
              </Link>
            ) : null}
            <span className="px-2 font-mono text-[0.8125rem] text-ink-2">{weekLabel(week, addDays(week, 6))}</span>
            {next ? (
              <Link href={`/account/activity?week=${next}`} className="btn btn-secondary btn-sm px-2.5" aria-label="The week after" scroll={false}>
                <ChevronRight className="size-4" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        }
      >
        {days.error ? (
          <Failed error={days.error} what="days" />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_14rem]">
            <StepBars
              caption={`Steps each day in the week of ${shortDay(week)}`}
              goal={target}
              bars={Array.from({ length: 7 }, (_, i) => {
                const day = addDays(week, i);
                const point = days.data.points.find(p => p.start === day);
                return {
                  key: day,
                  label: weekdayOf(day),
                  title: `${weekdayOf(day)}, ${shortDay(day)}`,
                  value: point?.steps ?? 0,
                  current: day === today.date,
                  future: day > today.date,
                };
              })}
            />
            <dl className="grid grid-cols-2 gap-2 self-start lg:grid-cols-1">
              {[
                ['Steps', steps(days.data.totals.steps)],
                ['Distance', km(days.data.totals.distanceKm)],
                ['Active days', `${days.data.totals.activeDays} of ${days.data.points.length}`],
                ['Goal reached', (n => `${n} ${n === 1 ? 'day' : 'days'}`)(days.data.points.filter(p => p.steps >= target).length)],
                ['Daily average', steps(days.data.totals.steps / Math.max(1, days.data.points.length))],
              ].map(([label, value]) => (
                <div key={label} className="well px-3 py-2.5">
                  <dt className="text-[0.75rem] text-ink-3">{label}</dt>
                  <dd className="font-mono text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </Panel>

      <Panel className="mt-4" title="Steps by month">
        {months.error ? (
          <Failed error={months.error} what="monthly steps" />
        ) : (
          <StepBars
            caption="Steps in each month, up to twelve months back"
            bars={fromFirstSteps(months.data.points, 3).map(p => ({ key: p.start, label: monthLabel(p.start), title: monthYearLabel(p.start), value: p.steps, current: p.end === today.date }))}
          />
        )}
      </Panel>

      <Suspense>
        <TodayDetail />
      </Suspense>
    </>
  );
}

/** Today's other figures — what the phone sent with the steps. */
async function TodayDetail() {
  const today = await memberRead<DailyActivity>('/activity/today');
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-3">
      <Stat label="Today" value={steps(today.steps)} note={`${steps(today.verifiedSteps)} verified for coins`} />
      <Stat label="Distance today" value={km(today.distanceKm)} />
      <Stat label="Active minutes today" value={today.activeMinutes} note={today.caloriesBurned ? `${Math.round(today.caloriesBurned)} kcal burned` : undefined} />
    </div>
  );
}

export default function ActivityPage(props: PageProps<'/account/activity'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Activity searchParams={props.searchParams} />
    </Suspense>
  );
}
