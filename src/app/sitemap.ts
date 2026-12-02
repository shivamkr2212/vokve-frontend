import type { MetadataRoute } from 'next';
import {
  getAboutPage,
  getComingSoonPage,
  getContactPage,
  getFaqPage,
  getHomePage,
  getLegalIndex,
  getSiteConfig,
} from '@/lib/content';
import { isIndexable } from '@/lib/seo';

/**
 * Every public page a search engine should list: the ones switched to "Keep
 * out of search results" on the panel are left out, and so is everything
 * while the whole site is. The legal ones carry their own last-updated dates.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [site, legal, home, about, faq, contact, comingSoon] = await Promise.all([
    getSiteConfig(),
    getLegalIndex(),
    getHomePage(),
    getAboutPage(),
    getFaqPage(),
    getContactPage(),
    getComingSoonPage(),
  ]);
  if (!site.seo.indexing) return [];
  const base = site.seo.siteUrl.replace(/\/+$/, '');

  const candidates: { path: string; seo: { noindex: boolean }; changeFrequency: 'weekly' | 'monthly'; priority: number }[] = [
    { path: '/', seo: home.seo, changeFrequency: 'weekly', priority: 1 },
    { path: '/coming-soon', seo: comingSoon.seo, changeFrequency: 'weekly', priority: 0.8 },
    { path: '/about', seo: about.seo, changeFrequency: 'monthly', priority: 0.7 },
    { path: '/faq', seo: faq.seo, changeFrequency: 'weekly', priority: 0.7 },
    { path: '/contact', seo: contact.seo, changeFrequency: 'monthly', priority: 0.6 },
    { path: '/legal', seo: legal.seo, changeFrequency: 'monthly', priority: 0.4 },
  ];
  const pages: MetadataRoute.Sitemap = candidates
    .filter(page => isIndexable(page.seo, site))
    .map(page => ({ url: `${base}${page.path === '/' ? '/' : page.path}`, changeFrequency: page.changeFrequency, priority: page.priority }));

  const seen = new Set(pages.map(page => page.url));
  for (const doc of legal.documents) {
    if (!doc.href.startsWith('/')) continue;
    const url = `${base}${doc.href}`;
    if (seen.has(url)) continue;
    seen.add(url);
    pages.push({ url, lastModified: doc.updatedAt, changeFrequency: 'monthly', priority: 0.5 });
  }
  return pages;
}
