'use client';

import { useEffect, useState, type ReactNode } from 'react';
import type { CountdownWords } from '@/lib/content/schemas';
import { cx, pad2 } from '@/lib/format';

/**
 * Days, hours, minutes and seconds until an instant, ticking each second.
 *
 * The server cannot know the visitor's "now" (and the page it renders is
 * kept for a while), so the figures are filled in on the visitor's screen:
 * until then each box shows "––" at its full width, so nothing moves when
 * they arrive. Once the moment passes, `done` is shown instead (nothing,
 * when there is none).
 */
function left(to: number, now: number) {
  const total = Math.max(0, Math.floor((to - now) / 1000));
  return {
    total,
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

export function Countdown({
  to,
  words,
  variant = 'boxes',
  done = null,
  className,
}: {
  to: string;
  words: CountdownWords;
  variant?: 'boxes' | 'inline';
  done?: ReactNode;
  className?: string;
}) {
  const target = Date.parse(to);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    // The first reading happens after mount, so the server's markup and the browser's first render agree.
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, []);

  const parts = now === null ? null : left(target, now);
  if (parts && parts.total === 0) return <>{done}</>;

  const units = [
    { value: parts?.days, word: words.days },
    { value: parts?.hours, word: words.hours },
    { value: parts?.minutes, word: words.minutes },
    { value: parts?.seconds, word: words.seconds },
  ];
  const shown = (value: number | undefined) => (value === undefined ? '––' : pad2(value));

  if (variant === 'inline') {
    return (
      <span className={cx('inline-flex items-baseline gap-2 font-mono text-[0.8125rem] tabular-nums', className)} role="timer">
        {units.map(unit => (
          <span key={unit.word} className="inline-flex items-baseline gap-0.5">
            <span className="font-medium">{shown(unit.value)}</span>
            <span className="opacity-70">{unit.word}</span>
          </span>
        ))}
      </span>
    );
  }

  return (
    <div className={cx('flex flex-wrap gap-2', className)} role="timer">
      {units.map(unit => (
        <div key={unit.word} className="countdown-box">
          <span className="font-mono text-[clamp(1.5rem,1.2rem+1vw,2rem)] leading-none font-medium tracking-[-0.02em] text-ink tabular-nums">
            {shown(unit.value)}
          </span>
          <span className="mt-1.5 text-xs text-ink-3">{unit.word}</span>
        </div>
      ))}
    </div>
  );
}
