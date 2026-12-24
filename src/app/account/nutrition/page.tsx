import { ChevronLeft, ChevronRight, Droplets, Search, Sparkles } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { AddFoodButton, RemoveFoodButton, WaterButtons, type LoggableFood } from '@/components/member/forms';
import { Empty, Failed, PageSkeleton, PageTitle, Panel, Progress } from '@/components/member/ui';
import { addDays, isDay, longDay, when } from '@/lib/member/format';
import { currentVisitor, memberTry } from '@/lib/member/server';
import type { FoodEntry, FoodItem, FoodSuggestions, Hydration, NutritionDay } from '@/lib/member/types';

export const metadata: Metadata = { title: 'Food & water' };

const SLOTS: { slot: FoodEntry['slot']; label: string }[] = [
  { slot: 'breakfast', label: 'Breakfast' },
  { slot: 'lunch', label: 'Lunch' },
  { slot: 'snack', label: 'Snacks' },
  { slot: 'dinner', label: 'Dinner' },
];

/** The meal it probably is where the member is, by their clock. */
function slotFor(timezone: string): FoodEntry['slot'] {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: timezone }).format(new Date()));
  if (hour < 11) return 'breakfast';
  if (hour < 16) return 'lunch';
  if (hour < 19) return 'snack';
  return 'dinner';
}

const loggable = (f: FoodItem): LoggableFood => ({
  id: f.id, name: f.name, portion: f.portion, emoji: f.emoji, calories: f.calories, proteinG: f.proteinG, carbsG: f.carbsG, fatsG: f.fatsG, fiberG: f.fiberG,
});

function FoodRow({ food, slot, reason }: { food: FoodItem; slot: FoodEntry['slot']; reason?: string }) {
  return (
    <li className="py-3">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-control bg-raised text-xl" aria-hidden="true">{food.emoji}</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-ink">{food.name}</p>
          <p className="text-xs text-ink-3">
            {food.portion} · {Math.round(food.calories)} kcal · P {food.proteinG} g · C {food.carbsG} g · F {food.fatsG} g
          </p>
          {reason ? <p className="mt-0.5 text-xs text-ink-2">{reason}</p> : null}
        </div>
      </div>
      <div className="mt-2 pl-13">
        <AddFoodButton food={loggable(food)} defaultSlot={slot} />
      </div>
    </li>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<'/account/nutrition'>['searchParams'] }) {
  const [query, visitor] = await Promise.all([searchParams, currentVisitor()]);
  const dayRead = await memberTry<NutritionDay>('/nutrition/day');
  if (dayRead.error) return <Failed error={dayRead.error} what="food log" />;
  const today = dayRead.data.date;
  const asked = typeof query.date === 'string' && isDay(query.date) && query.date <= today && query.date >= addDays(today, -60) ? query.date : today;
  const q = typeof query.q === 'string' ? query.q.trim().slice(0, 60) : '';
  const isToday = asked === today;
  const slot = slotFor(visitor.timezone);

  const [day, suggestions, quick, results, water] = await Promise.all([
    isToday ? Promise.resolve(dayRead) : memberTry<NutritionDay>('/nutrition/day', { date: asked }),
    isToday ? memberTry<FoodSuggestions>('/nutrition/suggestions') : Promise.resolve(null),
    isToday ? memberTry<FoodItem[]>('/foods/quick-add') : Promise.resolve(null),
    isToday && q.length >= 2 ? memberTry<FoodItem[]>('/foods', { q, limit: 12 }) : Promise.resolve(null),
    memberTry<Hydration & { entries: { id: string; ml: number; at: string }[] }>(isToday ? '/hydration/today' : '/hydration/day', isToday ? undefined : { date: asked }),
  ]);
  if (day.error) return <Failed error={day.error} what="food log" />;
  const d = day.data;
  const macros = [
    ['Calories', d.totals.calories, d.goals.calories, 'kcal'],
    ['Protein', d.totals.proteinG, d.goals.proteinG, 'g'],
    ['Carbs', d.totals.carbsG, d.goals.carbsG, 'g'],
    ['Fat', d.totals.fatsG, d.goals.fatsG, 'g'],
  ] as const;

  return (
    <>
      <PageTitle
        title="Food & water"
        lead="Log a meal or a glass here and it is in the app’s Nutrition screen too — and the other way round."
        action={
          <div className="flex items-center gap-1">
            <Link href={`/account/nutrition?date=${addDays(asked, -1)}`} className="btn btn-secondary btn-sm px-2.5" aria-label="The day before" scroll={false}>
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Link>
            <span className="px-2 font-mono text-[0.8125rem] text-ink-2">{isToday ? 'Today' : longDay(asked)}</span>
            {!isToday ? (
              <Link href={addDays(asked, 1) >= today ? '/account/nutrition' : `/account/nutrition?date=${addDays(asked, 1)}`} className="btn btn-secondary btn-sm px-2.5" aria-label="The day after" scroll={false}>
                <ChevronRight className="size-4" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {macros.map(([label, value, goal, unit]) => (
          <div key={label} className="card p-4">
            <p className="text-sm text-ink-3">{label}</p>
            <p className="mt-1.5 font-mono text-xl text-ink">
              {Math.round(value)}
              <span className="text-sm text-ink-3">
                {' '}/ {Math.round(goal)} {unit}
              </span>
            </p>
            <div className="mt-2.5">
              <Progress value={goal ? value / goal : 0} label={`${label} against your goal`} />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Panel title={isToday ? 'What you ate today' : `What you ate on ${longDay(asked)}`}>
          {d.entries.length === 0 ? (
            <Empty title="Nothing logged">{isToday ? 'Add something from the suggestions or search below.' : 'Nothing was logged that day.'}</Empty>
          ) : (
            SLOTS.map(({ slot: s, label }) => {
              const list = d.entries.filter(e => e.slot === s);
              if (!list.length) return null;
              return (
                <div key={s} className="mb-4 last:mb-0">
                  <h3 className="section-label mb-1 flex justify-between">
                    <span>{label}</span>
                    <span className="font-mono">{Math.round(list.reduce((n, e) => n + e.calories, 0))} kcal</span>
                  </h3>
                  <ul className="divide-y divide-hairline">
                    {list.map(e => (
                      <li key={e.id} className="flex items-center gap-3 py-2.5">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-ink">{e.name}</p>
                          <p className="text-xs text-ink-3">
                            {[e.portion, `${Math.round(e.calories)} kcal`, `P ${e.proteinG} g`].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                        <RemoveFoodButton entryId={e.id} name={e.name} />
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })
          )}
        </Panel>

        <Panel title={<span id="water" className="inline-flex items-center gap-2"><Droplets className="size-4 text-ink-3" aria-hidden="true" />Water</span>}>
          {water.error ? (
            <Failed error={water.error} what="water log" />
          ) : (
            <>
              <p className="font-mono text-2xl text-ink">
                {water.data.consumedMl} <span className="text-sm text-ink-3">/ {water.data.goalMl} ml</span>
              </p>
              <div className="mt-2.5">
                <Progress value={water.data.goalMl ? water.data.consumedMl / water.data.goalMl : 0} label="Water against your goal" />
              </div>
              {isToday ? (
                <div className="mt-4">
                  <WaterButtons />
                </div>
              ) : null}
              {water.data.entries?.length ? (
                <ul className="mt-4 space-y-1 text-[0.8125rem] text-ink-2">
                  {water.data.entries.slice(0, 8).map(w => (
                    <li key={w.id} className="flex justify-between">
                      <span>{when(w.at)}</span>
                      <span className="font-mono">{w.ml} ml</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          )}
        </Panel>
      </div>

      {isToday ? (
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <Panel title={<span className="inline-flex items-center gap-2"><Sparkles className="size-4 text-ink-3" aria-hidden="true" />Recommended for you now</span>}>
            {suggestions?.error ? (
              <Failed error={suggestions.error} what="suggestions" />
            ) : suggestions?.data && suggestions.data.data.length ? (
              <>
                {suggestions.data.note ? <p className="mb-2 text-sm text-ink-2">{suggestions.data.note}</p> : null}
                <ul className="divide-y divide-hairline">
                  {suggestions.data.data.slice(0, 6).map(s => (
                    <FoodRow key={s.food.id} food={s.food} slot={slot} reason={s.reason} />
                  ))}
                </ul>
              </>
            ) : (
              <Empty title="You are on track">No gaps to fill right now.</Empty>
            )}
          </Panel>

          <Panel title="Find a food">
            <form action="/account/nutrition" className="relative" role="search">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
              <label htmlFor="food-q" className="sr-only">Search foods</label>
              <input id="food-q" name="q" type="search" defaultValue={q} minLength={2} maxLength={60} placeholder="Roti, dal, banana…" className="input pl-10" />
            </form>
            {results?.error ? (
              <div className="mt-3"><Failed error={results.error} what="search" /></div>
            ) : results?.data ? (
              results.data.length ? (
                <ul className="mt-2 divide-y divide-hairline">
                  {results.data.map(f => (
                    <FoodRow key={f.id} food={f} slot={slot} />
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-ink-3">Nothing found for “{q}”.</p>
              )
            ) : quick?.data?.length ? (
              <>
                <p className="mt-4 section-label">Quick add</p>
                <ul className="divide-y divide-hairline">
                  {quick.data.slice(0, 6).map(f => (
                    <FoodRow key={f.id} food={f} slot={slot} />
                  ))}
                </ul>
              </>
            ) : null}
          </Panel>
        </div>
      ) : null}
    </>
  );
}

export default function NutritionPage(props: PageProps<'/account/nutrition'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content searchParams={props.searchParams} />
    </Suspense>
  );
}
