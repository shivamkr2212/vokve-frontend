import { cx } from '@/lib/format';
import { compactNumber, steps as fmtSteps } from '@/lib/member/format';

export interface StepBar {
  key: string;
  /** Under the bar: "Mon", "2 Dec". */
  label: string;
  /** In the tooltip and the table: "Mon, 2 Dec" or "2 – 8 Dec". */
  title: string;
  value: number;
  href?: string;
  current?: boolean;
  /** A day still to come: no column and no figure — "0 steps" would say it was missed. */
  future?: boolean;
}

/**
 * Steps as columns: one series, the step ring's red, so no legend — the
 * panel's title says what is plotted. Rounded at the top and square on the
 * baseline, at most 24px wide with air between; a dashed reference line for
 * the goal, named in a key above the plot where no bar can reach it (on a
 * phone the best bar sits right under the line's end); one direct label, on
 * the best bar. Each column
 * is focusable and says its figure on hover or focus, and the same figures
 * sit in a table under it for anybody who would rather read than look.
 */
export function StepBars({
  bars,
  goal,
  goalLabel = 'Goal',
  height = 180,
  caption,
}: {
  bars: StepBar[];
  goal?: number | null;
  goalLabel?: string;
  height?: number;
  caption: string;
}) {
  const top = Math.max(1, goal ?? 0, ...bars.map(b => b.value));
  // Head-room so the best bar's label never touches the top.
  const scale = top * 1.12;
  const best = bars.reduce<StepBar | null>((acc, bar) => (!bar.future && bar.value > 0 && (!acc || bar.value > acc.value) ? bar : acc), null);
  const goalY = goal ? (goal / scale) * 100 : null;

  return (
    <figure className="w-full">
      {goal ? (
        <div className="mb-2 flex items-center justify-end gap-1.5 font-mono text-[0.6875rem] text-ink-3" aria-hidden="true">
          <span className="w-5 border-t-[1.5px] border-dashed border-ink-3/70" />
          {goalLabel} {fmtSteps(goal)}
        </div>
      ) : null}
      <div className="relative" style={{ height }}>
        {/* Baseline, hairline and recessive. */}
        <div className="absolute inset-x-0 bottom-0 h-px bg-hairline" aria-hidden="true" />
        {goalY !== null ? (
          <div
            className="pointer-events-none absolute inset-x-0 z-10 border-t-[1.5px] border-dashed border-ink-3/70"
            style={{ bottom: `${goalY}%` }}
            aria-hidden="true"
          />
        ) : null}
        <ol className="absolute inset-0 flex items-end gap-0.5" aria-label={caption}>
          {bars.map(bar => {
            const pct = (bar.value / scale) * 100;
            const isBest = best?.key === bar.key;
            const body = (
              <>
                {isBest ? (
                  <span
                    className="absolute left-1/2 z-10 -translate-x-1/2 rounded-sm bg-surface px-1 font-mono text-[0.6875rem] whitespace-nowrap text-ink-2"
                    style={{ bottom: `calc(${pct}% + 4px)` }}
                    aria-hidden="true"
                  >
                    {compactNumber(bar.value)}
                  </span>
                ) : null}
                <span
                  className={cx(
                    'block w-full max-w-6 rounded-t-[4px] transition-opacity',
                    bar.value > 0 ? 'bg-brand' : 'bg-transparent',
                    bar.current ? 'opacity-100' : 'opacity-90 group-hover:opacity-100',
                  )}
                  style={{ height: `${Math.max(bar.value > 0 ? 1.5 : 0, pct)}%` }}
                  aria-hidden="true"
                />
                {/* The tooltip: the bar's own figure, on hover or keyboard focus. */}
                <span
                  className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1 hidden -translate-x-1/2 rounded-md bg-ink px-2 py-1 text-center text-[0.75rem] leading-tight whitespace-nowrap text-bg shadow-float group-hover:block group-focus-visible:block"
                  style={{ bottom: `calc(${pct}% + 6px)` }}
                  aria-hidden="true"
                >
                  <span className="block opacity-80">{bar.title}</span>
                  <span className="font-mono font-medium">{fmtSteps(bar.value)} steps</span>
                </span>
              </>
            );
            if (bar.future) {
              return <li key={bar.key} className="relative flex h-full min-w-0 flex-1" aria-label={`${bar.title}: still to come`} />;
            }
            const label = `${bar.title}: ${fmtSteps(bar.value)} steps`;
            const shared = 'group relative flex h-full w-full items-end justify-center rounded-sm outline-offset-2';
            return (
              <li key={bar.key} className="relative flex h-full min-w-0 flex-1 items-end justify-center">
                {bar.href ? (
                  <a href={bar.href} className={shared} aria-label={label} aria-current={bar.current ? 'true' : undefined}>
                    {body}
                  </a>
                ) : (
                  <span className={shared} tabIndex={0} role="img" aria-label={label}>
                    {body}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <div className="mt-2 flex gap-0.5" aria-hidden="true">
        {bars.map(bar => (
          <span
            key={bar.key}
            className={cx(
              'min-w-0 flex-1 truncate text-center font-mono text-[0.6875rem]',
              bar.current ? 'font-medium text-ink' : bar.future ? 'text-ink-3/50' : 'text-ink-3',
            )}
          >
            {bar.label}
          </span>
        ))}
      </div>
      <details className="disclosure mt-3">
        <summary className="cursor-pointer text-[0.8125rem] text-ink-3 hover:text-ink">Show as a table</summary>
        <table className="mt-2 w-full text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="text-left text-ink-3">
              <th className="py-1.5 font-normal">Period</th>
              <th className="py-1.5 text-right font-normal">Steps</th>
            </tr>
          </thead>
          <tbody>
            {bars.map(bar => (
              <tr key={bar.key} className="border-t border-hairline">
                <td className="py-1.5 text-ink-2">{bar.title}</td>
                <td className="py-1.5 text-right font-mono text-ink tabular-nums">
                  {bar.future ? (
                    <>
                      <span aria-hidden="true" className="text-ink-3">—</span>
                      <span className="sr-only">Still to come</span>
                    </>
                  ) : (
                    fmtSteps(bar.value)
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
