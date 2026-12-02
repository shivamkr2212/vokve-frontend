import type { Metadata } from 'next';
import { FeatureStatus, LaunchClock, WaitingCount, Waitlist } from '@/components/coming-soon/ComingSoon';
import { Headline } from '@/components/home/sections';
import { SectionHeading } from '@/components/ui/blocks';
import { Icon } from '@/components/ui/Icon';
import { StoreButtons } from '@/components/ui/StoreButtons';
import { getComingSoonPage, getSiteConfig } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const [page, site] = await Promise.all([getComingSoonPage(), getSiteConfig()]);
  return pageMetadata(page.seo, '/coming-soon', site);
}

/** vokve.com/coming-soon — the app's launch: when, what is in it, and "tell me the day". */
export default async function ComingSoonPage() {
  const [page, site] = await Promise.all([getComingSoonPage(), getSiteConfig()]);
  return (
    <>
      <section className="container-x grid grid-cols-1 items-start gap-12 pt-14 pb-20 sm:pt-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
        <div className="max-w-xl">
          {page.hero.eyebrow ? <p className="section-label enter mb-4 [--i:0]">{page.hero.eyebrow}</p> : null}
          <h1 className="enter text-[clamp(2.5rem,1.5rem+3.4vw,4rem)] leading-[1.04] tracking-[-0.03em] text-ink [--i:1]">
            <Headline title={page.hero.title} highlight={page.hero.highlight} />
          </h1>
          <p className="enter mt-6 text-lg leading-relaxed text-ink-2 sm:text-xl [--i:2]">{page.hero.subtitle}</p>
          <div className="enter mt-10 [--i:3]">
            <LaunchClock page={page} />
            {page.launch.note ? <p className="mt-4 text-sm text-ink-3">{page.launch.note}</p> : null}
          </div>
          <StoreButtons stores={site.stores} className="enter mt-10 [--i:4]" />
        </div>
        {page.waitlist ? (
          <div id="waitlist" className="card enter scroll-mt-24 p-6 sm:p-8 [--i:2]">
            <h2 className="text-2xl leading-tight tracking-[-0.015em] text-ink">{page.waitlist.title}</h2>
            {page.waitlist.subtitle ? <p className="mt-2 leading-relaxed text-ink-2">{page.waitlist.subtitle}</p> : null}
            <div className="mt-6">
              <Waitlist page={page} siteUrl={site.seo.siteUrl} from="/coming-soon" />
            </div>
            <WaitingCount page={page} className="mt-5" />
          </div>
        ) : null}
      </section>

      {page.features.items.length > 0 ? (
        <section id="features" className="section pt-0">
          <div className="container-x">
            <SectionHeading eyebrow={page.features.eyebrow} title={page.features.title} subtitle={page.features.subtitle} />
            <ul className="mt-14 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {page.features.items.map(item => (
                <li key={item.title} className="flex flex-col border-t border-hairline pt-6">
                  <Icon name={item.icon} className="size-4.5 text-ink-3" />
                  <h3 className="mt-5 text-[1.0625rem] text-ink">{item.title}</h3>
                  <p className="mt-2 flex-1 text-[0.9375rem] leading-relaxed text-ink-2">{item.body}</p>
                  <FeatureStatus status={item.status} eta={item.eta} words={page.statusWords} className="mt-5" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </>
  );
}
