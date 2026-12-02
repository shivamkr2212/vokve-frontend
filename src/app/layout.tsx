import type { Metadata, Viewport } from 'next';
import { Geist_Mono, Instrument_Sans } from 'next/font/google';
import { CornerPopup, TopBar } from '@/components/banners/Banners';
import { FestiveSky } from '@/components/festive/FestiveSky';
import { SiteFooter, SiteHeader } from '@/components/layout/Chrome';
import { JsonLd } from '@/components/ui/JsonLd';
import { getSeasonal, getSiteConfig } from '@/lib/content';
import { handle, shareImageOf, siteGraph } from '@/lib/seo';
import { CLOSED_STORAGE_KEY, THEME_STORAGE_KEY } from '@/lib/theme';
import './globals.css';

/** The interface face, at 400 and 500 (600 only for the wordmark). */
const instrument = Instrument_Sans({ subsets: ['latin'], variable: '--font-instrument', display: 'swap' });
/** Figures, dates, counts and the day line. */
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' });

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteConfig();
  const { seo } = site;
  const image = shareImageOf(null, site);
  return {
    metadataBase: new URL(seo.siteUrl),
    title: { default: seo.defaultTitle, template: seo.titleTemplate },
    description: seo.description,
    keywords: seo.keywords,
    applicationName: site.brand.name,
    category: 'health',
    // Off on the panel: nothing is listed, whatever a page says.
    robots: seo.indexing
      ? { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } }
      : { index: false, follow: false },
    verification: {
      ...(seo.verification.google ? { google: seo.verification.google } : {}),
      ...(seo.verification.bing ? { other: { 'msvalidate.01': seo.verification.bing } } : {}),
    },
    openGraph: {
      type: 'website',
      siteName: site.brand.name,
      title: seo.defaultTitle,
      description: seo.description,
      locale: 'en_IN',
      images: [{ url: image, width: 1200, height: 630, alt: seo.defaultTitle }],
    },
    twitter: {
      card: 'summary_large_image',
      title: seo.defaultTitle,
      description: seo.description,
      images: [image],
      ...(seo.twitterHandle ? { site: handle(seo.twitterHandle) } : {}),
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f4ee' },
    { media: '(prefers-color-scheme: dark)', color: '#161513' },
  ],
  colorScheme: 'light dark',
};

/**
 * Before the first paint: the saved theme, so there is no flash, and the
 * banners this visitor closed, so a closed strip is never drawn at all.
 */
const themeScript = `(function(){var d=document.documentElement;try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t==='light'||t==='dark')d.setAttribute('data-theme',t)}catch(e){}try{var c=JSON.parse(localStorage.getItem(${JSON.stringify(
  CLOSED_STORAGE_KEY,
)})||'[]');if(c&&c.length)d.setAttribute('data-closed',c.join(' '))}catch(e){}})()`;

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const [site, seasonal] = await Promise.all([getSiteConfig(), getSeasonal()]);
  const look = seasonal.festive;
  return (
    <html lang="en-IN" className={`${instrument.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a
          href="#main"
          className="btn btn-secondary fixed top-3 left-3 z-[60] -translate-y-20 focus:translate-y-0"
        >
          {site.labels.skipToContent}
        </a>
        {/* A look kept to the home page is drawn by the home page itself. */}
        {look && look.where === 'everywhere' ? <FestiveSky festival={look.festival} strength={look.strength} /> : null}
        <TopBar seasonal={seasonal} />
        <SiteHeader festival={look?.festival ?? null} />
        <main id="main" className="page-layer">
          {children}
        </main>
        <div className="page-layer">
          <SiteFooter />
        </div>
        <CornerPopup seasonal={seasonal} onHome={false} />
        <JsonLd data={siteGraph(site)} />
      </body>
    </html>
  );
}
