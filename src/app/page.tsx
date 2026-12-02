import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { CornerPopup, HomeBanners } from '@/components/banners/Banners';
import { ComingSoonTeaser } from '@/components/coming-soon/ComingSoon';
import { FestiveSky } from '@/components/festive/FestiveSky';
import {
  Challenges,
  Download,
  FairPlay,
  FaqTeaser,
  Features,
  Hero,
  HowItWorks,
  PrivacyPromise,
  StatsStrip,
} from '@/components/home/sections';
import { getComingSoonPage, getHomePage, getSeasonal, getSiteConfig } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const [page, site] = await Promise.all([getHomePage(), getSiteConfig()]);
  return pageMetadata(page.seo, '/', site, { absoluteTitle: true });
}

export default async function HomePage() {
  const [page, site, seasonal] = await Promise.all([getHomePage(), getSiteConfig(), getSeasonal()]);
  const look = seasonal.festive;
  // Read only when the section is on, so a hidden launch section costs nothing.
  const comingSoon = page.sections.includes('comingSoon') ? await getComingSoonPage() : null;

  // The hero is always first; below it, the sections the panel shows, in its order.
  const sections: Record<string, () => ReactNode> = {
    stats: () => <StatsStrip key="stats" stats={page.stats} trust={page.hero.trust} />,
    comingSoon: () => (comingSoon ? <ComingSoonTeaser key="comingSoon" page={comingSoon} siteUrl={site.seo.siteUrl} /> : null),
    howItWorks: () => <HowItWorks key="howItWorks" section={page.howItWorks} />,
    features: () => <Features key="features" section={page.features} />,
    challenges: () => <Challenges key="challenges" section={page.challenges} />,
    fairPlay: () => <FairPlay key="fairPlay" section={page.fairPlay} />,
    privacy: () => <PrivacyPromise key="privacy" section={page.privacy} />,
    faq: () => <FaqTeaser key="faq" section={page.faq} />,
    download: () => <Download key="download" section={page.download} site={site} />,
  };
  const shown = [...new Set(page.sections)].filter(id => id in sections);

  return (
    <>
      {look && look.where === 'home' ? <FestiveSky festival={look.festival} strength={look.strength} /> : null}
      <Hero hero={page.hero} announcement={site.announcement} look={look} />
      <HomeBanners seasonal={seasonal} />
      <div className="home-flow">{shown.map(id => sections[id]!())}</div>
      <CornerPopup seasonal={seasonal} onHome />
    </>
  );
}
