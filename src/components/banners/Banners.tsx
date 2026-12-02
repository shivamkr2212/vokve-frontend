import { ArrowRight } from 'lucide-react';
import type { CSSProperties } from 'react';
import { CloseBanner } from '@/components/client/CloseBanner';
import { Countdown } from '@/components/client/Countdown';
import { Popup } from '@/components/client/Popup';
import { PALETTES } from '@/components/festive/palettes';
import { Icon } from '@/components/ui/Icon';
import { SmartLink } from '@/components/ui/SmartLink';
import type { Banner, FestiveLook, Seasonal } from '@/lib/content/schemas';
import { cx } from '@/lib/format';
import { safeBannerKey } from '@/lib/theme';

/**
 * The banners the panel switches on (Website › Banners): a strip above the
 * header, cards under the home page's headline, and a popup in the corner.
 * Which ones are on, and when, is the backend's call (`GET /site/seasonal`);
 * this draws them. A closable one is hidden by a style rule keyed on its
 * name and words, so a visitor who closed it never sees it flash back.
 */

/** The colours a banner in the "festive" style takes: the look on now, or our red. */
export function bannerStyle(banner: Pick<Banner, 'style'>, look: FestiveLook | null): { className: string; style?: CSSProperties } {
  if (banner.style !== 'festive') return { className: `banner-${banner.style}` };
  if (!look) return { className: 'banner-brand' };
  const palette = PALETTES[look.festival];
  return {
    className: 'banner-festive',
    style: { ['--festive-accent' as string]: palette.accent, ['--festive-on' as string]: palette.onAccent },
  };
}

/** Hides the banner once its key is on `<html data-closed>` — set before paint from the visitor's storage. */
export function HideWhenClosed({ bannerKey }: { bannerKey: string }) {
  return <style>{`html[data-closed~="${bannerKey}"] [data-banner="${bannerKey}"]{display:none}`}</style>;
}

export function TopBar({ seasonal }: { seasonal: Seasonal }) {
  const banner = seasonal.banners.find(item => item.placement === 'bar');
  if (!banner) return null;
  const key = safeBannerKey(banner.key);
  const { className, style } = bannerStyle(banner, seasonal.festive);
  return (
    <>
      {banner.dismissible ? <HideWhenClosed bannerKey={key} /> : null}
      <aside data-banner={key} aria-label={banner.badge ?? banner.title} className={cx('no-print relative z-[51]', className)} style={style}>
        <div className="container-x flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
          {banner.icon ? <Icon name={banner.icon} className="size-4 shrink-0 opacity-85" /> : null}
          {banner.badge ? <span className="font-medium">{banner.badge}</span> : null}
          {banner.badge ? (
            <span className="opacity-50" aria-hidden="true">
              ·
            </span>
          ) : null}
          <span className="min-w-0 flex-1 basis-56">{banner.title}</span>
          {banner.countdownTo ? <Countdown to={banner.countdownTo} words={seasonal.words} variant="inline" className="hidden sm:inline-flex" /> : null}
          {banner.link ? (
            <SmartLink href={banner.link.href} className="banner-button h-8">
              {banner.link.label}
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </SmartLink>
          ) : null}
          {banner.dismissible ? <CloseBanner bannerKey={key} label={seasonal.words.close} className="-mr-2" /> : null}
        </div>
      </aside>
    </>
  );
}

function HomeCard({ banner, seasonal }: { banner: Banner; seasonal: Seasonal }) {
  const key = safeBannerKey(banner.key);
  const { className, style } = bannerStyle(banner, seasonal.festive);
  return (
    <>
      {banner.dismissible ? <HideWhenClosed bannerKey={key} /> : null}
      <article
        data-banner={key}
        className={cx('relative grid overflow-hidden rounded-[var(--radius-card)]', banner.image && 'sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]', className)}
        style={style}
      >
        {banner.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- pictures come from the panel's image library
          <img src={banner.image} alt="" loading="lazy" className="h-48 w-full object-cover sm:h-full" />
        ) : null}
        <div className="flex flex-col gap-3 p-6 sm:p-8">
          <div className="flex items-center gap-2 pr-8 text-sm">
            {banner.icon && !banner.image ? <Icon name={banner.icon} className="size-4.5 opacity-85" /> : null}
            {banner.badge ? <span className="font-medium">{banner.badge}</span> : null}
          </div>
          <h2 className="text-[clamp(1.375rem,1.1rem+0.9vw,1.75rem)] leading-tight tracking-[-0.015em]">{banner.title}</h2>
          {banner.text ? <p className="max-w-xl leading-relaxed opacity-85">{banner.text}</p> : null}
          {banner.countdownTo || banner.link ? (
            <div className="mt-2 flex flex-wrap items-center gap-4">
              {banner.link ? (
                <SmartLink href={banner.link.href} className="banner-button h-10 px-4 text-[0.9375rem]">
                  {banner.link.label}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </SmartLink>
              ) : null}
              {banner.countdownTo ? <Countdown to={banner.countdownTo} words={seasonal.words} variant="inline" /> : null}
            </div>
          ) : null}
        </div>
        {banner.dismissible ? <CloseBanner bannerKey={key} label={seasonal.words.close} className="absolute top-3 right-3" /> : null}
      </article>
    </>
  );
}

/** The cards under the home page's headline, one or two to a row. */
export function HomeBanners({ seasonal }: { seasonal: Seasonal }) {
  const cards = seasonal.banners.filter(banner => banner.placement === 'home');
  if (cards.length === 0) return null;
  return (
    <section aria-label={cards[0]!.badge ?? cards[0]!.title} className="container-x pb-12">
      <div className={cx('grid grid-cols-1 gap-4', cards.length > 1 && 'lg:grid-cols-2')}>
        {cards.map(banner => (
          <HomeCard key={banner.key} banner={banner} seasonal={seasonal} />
        ))}
      </div>
    </section>
  );
}

/** The corner popup: on every page, or — `onHome` — only on the home page, which draws it itself. */
export function CornerPopup({ seasonal, onHome }: { seasonal: Seasonal; onHome: boolean }) {
  const banner = seasonal.banners.find(item => item.placement === 'popup');
  if (!banner || banner.homeOnly !== onHome) return null;
  const { className, style } = bannerStyle(banner, seasonal.festive);
  return <Popup banner={{ ...banner, key: safeBannerKey(banner.key) }} close={seasonal.words.close} className={className} style={style} />;
}
