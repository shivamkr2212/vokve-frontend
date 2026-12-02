import type { Metadata } from 'next';
import type { FaqItem, PageSeo, SiteConfig } from '@/lib/content/schemas';

/**
 * What search engines and link previews are told about a page, all of it
 * from the panel (Website › Header, footer & SEO, and each page's "Search &
 * sharing"): its title and line, its address, the picture a shared link
 * shows, and whether it should be listed at all.
 */

/** The card drawn from the name and tagline, used when nobody has picked a share picture. */
export const DRAWN_SHARE_IMAGE = '/og';

export function shareImageOf(seo: Pick<PageSeo, 'image'> | null, site: SiteConfig): string {
  return seo?.image ?? site.seo.shareImage ?? DRAWN_SHARE_IMAGE;
}

/** Whether a page may be listed: the site is open to search engines and the page has not opted out. */
export const isIndexable = (seo: Pick<PageSeo, 'noindex'>, site: SiteConfig) => site.seo.indexing && !seo.noindex;

export function pageMetadata(seo: PageSeo, path: string, site: SiteConfig, options: { absoluteTitle?: boolean } = {}): Metadata {
  const image = shareImageOf(seo, site);
  const images = [{ url: image, width: 1200, height: 630, alt: seo.title }];
  return {
    title: options.absoluteTitle ? { absolute: seo.title } : seo.title,
    description: seo.description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      url: path,
      siteName: site.brand.name,
      title: seo.title,
      description: seo.description,
      locale: 'en_IN',
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title: seo.title,
      description: seo.description,
      images: [image],
      ...(site.seo.twitterHandle ? { site: handle(site.seo.twitterHandle) } : {}),
    },
    ...(isIndexable(seo, site) ? {} : { robots: { index: false, follow: true } }),
  };
}

export const handle = (value: string) => (value.startsWith('@') ? value : `@${value}`);

// ─── schema.org, as JSON-LD ────────────────────────────────────────────────

type Thing = Record<string, unknown>;

const absolute = (site: SiteConfig, path: string) =>
  /^https?:/i.test(path) ? path : `${site.seo.siteUrl.replace(/\/+$/, '')}${path.startsWith('/') ? path : `/${path}`}`;

/** Who we are, the site, and the app — on every page, while structured data is on. */
export function siteGraph(site: SiteConfig): Thing | null {
  if (!site.seo.structuredData.show) return null;
  const base = site.seo.siteUrl.replace(/\/+$/, '');
  const organisation = `${base}/#organization`;
  const stores = [site.stores.android.url, site.stores.ios.url].filter((url): url is string => Boolean(url));
  const contact: Thing = { '@type': 'ContactPoint', contactType: 'customer support', email: site.company.email, areaServed: 'IN', availableLanguage: ['en', 'hi'] };
  if (site.company.phone) contact.telephone = site.company.phone;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': organisation,
        name: site.brand.name,
        legalName: site.company.legalName,
        url: `${base}/`,
        logo: absolute(site, '/icon-512.png'),
        email: site.company.email,
        description: site.brand.description,
        sameAs: site.social.map(item => item.url),
        contactPoint: [contact],
      },
      {
        '@type': 'WebSite',
        '@id': `${base}/#website`,
        name: site.brand.name,
        url: `${base}/`,
        description: site.seo.description,
        inLanguage: 'en-IN',
        publisher: { '@id': organisation },
      },
      {
        '@type': 'MobileApplication',
        '@id': `${base}/#app`,
        name: site.brand.name,
        description: site.brand.description,
        url: `${base}/`,
        image: absolute(site, '/icon-512.png'),
        operatingSystem: 'Android, iOS',
        applicationCategory: site.seo.structuredData.appCategory,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
        publisher: { '@id': organisation },
        ...(stores.length > 0 ? { downloadUrl: stores, installUrl: stores[0] } : {}),
      },
    ],
  };
}

/** Text with its two content marks taken out, for places that take plain text. */
export const plainText = (text: string) => text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '$1');

/** The FAQ page's questions, in the shape that can earn them a place in Google's results. */
export function faqGraph(site: SiteConfig, items: FaqItem[]): Thing | null {
  if (!site.seo.structuredData.show || items.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(item => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: plainText(item.answer) },
    })),
  };
}

/** Where a page sits: Home › Legal › Privacy Policy. */
export function breadcrumbGraph(site: SiteConfig, trail: { name: string; path: string }[]): Thing | null {
  if (!site.seo.structuredData.show) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((step, index) => ({ '@type': 'ListItem', position: index + 1, name: step.name, item: absolute(site, step.path) })),
  };
}
