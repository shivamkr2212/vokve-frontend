import { AlertTriangle, BadgeCheck, CircleAlert, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { CoinMark } from '@/components/ui/Logo';
import { cx } from '@/lib/format';
import type { ApiFailure } from '@/lib/member/api';
import { coins } from '@/lib/member/format';

/** The heading every member page opens with: its name, one line about it, and an action at the side. */
export function PageTitle({ title, lead, action }: { title: string; lead?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[clamp(1.5rem,3vw,2rem)] leading-tight font-medium text-ink">{title}</h1>
        {lead ? <p className="mt-1.5 max-w-2xl text-[0.9375rem] leading-relaxed text-ink-2">{lead}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  className,
  bare = false,
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bare?: boolean;
}) {
  return (
    <section className={cx('card', bare ? '' : 'p-5 sm:p-6', className)}>
      {title || action ? (
        <div className={cx('mb-4 flex items-center justify-between gap-3', bare && 'px-5 pt-5 sm:px-6 sm:pt-6')}>
          {title ? <h2 className="text-[1.0625rem] font-medium text-ink">{title}</h2> : <span />}
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** One figure that stands on its own: a stat tile, not a chart. */
export function Stat({
  label,
  value,
  note,
  icon: Icon,
  href,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  icon?: LucideIcon;
  href?: string;
}) {
  const body = (
    <>
      <div className="flex items-center gap-2 text-sm text-ink-3">
        {Icon ? <Icon className="size-4" aria-hidden="true" /> : null}
        <span>{label}</span>
      </div>
      <p className="mt-2 font-mono text-[1.625rem] leading-none font-medium tracking-tight text-ink tabular-nums">{value}</p>
      {note ? <div className="mt-2 text-[0.8125rem] leading-snug text-ink-2">{note}</div> : null}
    </>
  );
  return href ? (
    <Link href={href} className="card block p-4 transition-colors hover:bg-raised sm:p-5">
      {body}
    </Link>
  ) : (
    <div className="card p-4 sm:p-5">{body}</div>
  );
}

/** Coins as the app shows them: the brass coin, then the number. */
export function Coins({ amount, className, signed = false }: { amount: number; className?: string; signed?: boolean }) {
  const sign = signed && amount > 0 ? '+' : '';
  return (
    <span className={cx('inline-flex items-center gap-1.5 font-mono tabular-nums', className)}>
      <CoinMark className="size-[1.1em] shrink-0" />
      <span>
        {sign}
        {coins(amount)}
      </span>
    </span>
  );
}

export function Verified({ ok, yes = 'Verified', no = 'Not verified' }: { ok: boolean; yes?: string; no?: string }) {
  return ok ? (
    <span className="chip text-positive">
      <BadgeCheck className="size-3.5" aria-hidden="true" />
      {yes}
    </span>
  ) : (
    <span className="chip text-pending">
      <CircleAlert className="size-3.5" aria-hidden="true" />
      {no}
    </span>
  );
}

/** A thin progress bar. The number it stands for is always printed beside it. */
export function Progress({ value, label }: { value: number; label: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bar)]"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
    >
      <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="well px-5 py-8 text-center">
      <p className="font-medium text-ink">{title}</p>
      {children ? <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-ink-2">{children}</p> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

/** A read that failed, said in place, so the rest of the page still works. */
export function Failed({ error, what }: { error: ApiFailure; what: string }) {
  const message =
    error.code === 'MAINTENANCE'
      ? 'VOKVE is down for a short update. Please come back in a little while.'
      : error.status === 0
        ? 'We could not reach VOKVE just now.'
        : error.message;
  return (
    <div className="well flex items-start gap-3 px-4 py-4 text-sm text-ink-2" role="status">
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-pending" aria-hidden="true" />
      <p>
        <span className="font-medium text-ink">Your {what} could not be loaded.</span> {message}
      </p>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('card animate-pulse bg-raised/60', className)} aria-hidden="true" />;
}

export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="mb-6 h-9 w-56 animate-pulse rounded-md bg-raised" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map(i => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="mt-4 h-72" />
    </div>
  );
}

/** The shelves while they are read: the same grid and the same cards, so nothing moves when they arrive. */
export function ShelfSkeleton({ filters = false, count = 8 }: { filters?: boolean; count?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading">
      {filters ? (
        <>
          <div className="mb-3 flex gap-1.5 overflow-hidden pb-1">
            {[0, 1, 2, 3, 4].map(i => (
              <span key={i} className="chip w-24 shrink-0 animate-pulse">&nbsp;</span>
            ))}
          </div>
          <div className="mb-4 flex gap-1.5 overflow-hidden pb-1">
            {[0, 1, 2, 3, 4, 5].map(i => (
              <span key={i} className="chip w-20 shrink-0 animate-pulse">&nbsp;</span>
            ))}
          </div>
          <div className="mb-4 flex justify-end">
            <span className="chip w-64 animate-pulse">&nbsp;</span>
          </div>
        </>
      ) : null}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="card animate-pulse overflow-hidden">
            <div className="aspect-square bg-raised" />
            <div className="p-3.5">
              <div className="h-5 w-4/5 rounded-md bg-raised" />
              <div className="mt-2.5 h-6 w-1/2 rounded-md bg-raised" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * A product's picture, or its emoji on the raised surface when it has none.
 * `first` is the picture a page opens on: fetched at once, not when the
 * browser gets round to noticing it is in view.
 */
export function ProductImage({ src, emoji, alt, className, first = false }: { src?: string | null; emoji: string; alt: string; className?: string; first?: boolean }) {
  return src ? (
    // Product photos come from the API's media host; plain <img> so no image proxy needs to know it.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : undefined} decoding="async" className={cx('rounded-control bg-raised object-cover', className)} />
  ) : (
    <span className={cx('grid place-items-center rounded-control bg-raised text-3xl', className)} role="img" aria-label={alt}>
      {emoji}
    </span>
  );
}
