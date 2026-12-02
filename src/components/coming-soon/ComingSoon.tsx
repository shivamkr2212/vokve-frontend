import { ArrowRight } from 'lucide-react';
import { Countdown } from '@/components/client/Countdown';
import { ShareButton } from '@/components/client/ShareButton';
import { WaitlistForm } from '@/components/client/WaitlistForm';
import { SectionHeading } from '@/components/ui/blocks';
import { Icon } from '@/components/ui/Icon';
import { RichText } from '@/components/ui/RichText';
import { SmartLink } from '@/components/ui/SmartLink';
import type { ComingSoonPage } from '@/lib/content/schemas';
import { cx, fill, formatNumber } from '@/lib/format';

/**
 * The app's launch (Website › Coming soon): the countdown, the waitlist
 * form, the features on the way and the share button — on /coming-soon in
 * full, and as a short version under the home page's headline.
 */

/** Where a feature is, drawn with the day line's dot: grey planned, amber on the way, green ready. */
const DOT: Record<ComingSoonPage['features']['items'][number]['status'], 'neutral' | 'pending' | 'paid'> = {
  planned: 'neutral',
  building: 'pending',
  testing: 'pending',
  ready: 'paid',
};

export function FeatureStatus({
  status,
  eta,
  words,
  className,
}: {
  status: keyof typeof DOT;
  eta: string | null;
  words: ComingSoonPage['statusWords'];
  className?: string;
}) {
  return (
    <p className={cx('day-line', className)}>
      <span className="inline-flex items-center gap-2">
        <span className="status-dot" data-state={DOT[status]} aria-hidden="true" />
        {words[status]}
      </span>
      {eta ? (
        <>
          <span className="text-ink-3" aria-hidden="true">
            ·
          </span>
          <span>{eta}</span>
        </>
      ) : null}
    </p>
  );
}

/** The countdown to launch day, or the line that replaces it once the day has come. */
export function LaunchClock({ page, size = 'boxes' }: { page: ComingSoonPage; size?: 'boxes' | 'inline' }) {
  const { launch } = page;
  const done = <p className="text-lg font-medium text-ink">{launch.launchedText}</p>;
  if (!launch.at) return null;
  if (launch.launched) return done;
  return <Countdown to={launch.at} words={launch.words} variant={size} done={done} />;
}

/** "1,234 people are already waiting" — only once the number is worth showing. */
export function WaitingCount({ page, className }: { page: ComingSoonPage; className?: string }) {
  const waitlist = page.waitlist;
  if (!waitlist?.countText || waitlist.count === null) return null;
  return (
    <p className={cx('inline-flex items-center gap-2 text-sm text-ink-2', className)}>
      <span className="status-dot" data-state="paid" aria-hidden="true" />
      {fill(waitlist.countText, { count: formatNumber(waitlist.count) })}
    </p>
  );
}

export function Waitlist({ page, siteUrl, compact = false, from }: { page: ComingSoonPage; siteUrl: string; compact?: boolean; from: string }) {
  const copy = page.waitlist;
  if (!copy) return null;
  const share = page.share;
  const shareUrl = `${siteUrl.replace(/\/+$/, '')}/coming-soon`;
  return (
    <WaitlistForm
      copy={copy}
      page={from}
      compact={compact}
      consent={copy.consent ? <RichText text={copy.consent} /> : null}
      success={<RichText text={copy.successBody} />}
      failure={<RichText text={copy.errorBody} />}
      limited={<RichText text={copy.rateLimitedBody} />}
      after={
        share ? (
          <div className="border-t border-hairline pt-4">
            <p className="text-sm font-medium text-ink">{share.title}</p>
            {share.body ? <p className="mt-1 text-sm text-ink-2">{share.body}</p> : null}
            <ShareButton url={shareUrl} message={share.message} label={share.buttonLabel} copiedLabel={share.copiedLabel} className="mt-3" />
          </div>
        ) : null
      }
    />
  );
}

/** The short version, under the home page's headline (home section `comingSoon`). */
export function ComingSoonTeaser({ page, siteUrl }: { page: ComingSoonPage; siteUrl: string }) {
  const items = page.features.items.slice(0, page.home.items);
  return (
    <section id="coming-soon" className="section pt-0">
      <div className="container-x">
        <div className="card grid grid-cols-1 gap-10 p-6 sm:p-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14 lg:p-12">
          <div className="flex flex-col">
            <SectionHeading eyebrow={page.home.eyebrow} title={page.home.title} subtitle={page.home.subtitle} />
            <div className="mt-8">
              <LaunchClock page={page} />
            </div>
            {page.waitlist ? (
              <div className="mt-8 max-w-lg">
                <Waitlist page={page} siteUrl={siteUrl} compact from="/" />
                <WaitingCount page={page} className="mt-4" />
              </div>
            ) : null}
          </div>
          <div className="flex flex-col">
            {items.length > 0 ? (
              <ul className="border-b border-hairline">
                {items.map(item => (
                  <li key={item.title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 border-t border-hairline py-5">
                    <Icon name={item.icon} className="mt-0.5 size-4.5 text-ink-3" />
                    <div>
                      <h3 className="text-[1.0625rem] text-ink">{item.title}</h3>
                      <p className="mt-1 text-[0.9375rem] leading-relaxed text-ink-2">{item.body}</p>
                      <FeatureStatus status={item.status} eta={item.eta} words={page.statusWords} className="mt-3" />
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
            <SmartLink
              href={page.home.cta.href}
              className="group mt-6 inline-flex items-center gap-1.5 self-start rounded-md text-sm font-medium text-ink"
            >
              <span className="underline decoration-hairline underline-offset-4 transition-colors group-hover:decoration-current">
                {page.home.cta.label}
              </span>
              <ArrowRight className="size-4 text-ink-3" aria-hidden="true" />
            </SmartLink>
          </div>
        </div>
      </div>
    </section>
  );
}
