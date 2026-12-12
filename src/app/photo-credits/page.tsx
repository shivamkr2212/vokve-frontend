import { ArrowUpRight } from 'lucide-react';
import type { Metadata } from 'next';
import { PageHero } from '@/components/ui/blocks';
import { getPhotoCreditsPage, getSiteConfig } from '@/lib/content';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const [page, site] = await Promise.all([getPhotoCreditsPage(), getSiteConfig()]);
  return pageMetadata(page.seo, '/photo-credits', site);
}

/**
 * Who took the photos in the app that are not ours (D-142): each with its
 * title, its photographer, where it came from and its licence — the four
 * things a Creative Commons credit names. The list is the image library's
 * credited pictures, so it changes as photos are uploaded and replaced.
 */
export default async function PhotoCreditsPage() {
  const page = await getPhotoCreditsPage();
  const tally = new Map<string, number>();
  for (const photo of page.photos) tally.set(photo.licence, (tally.get(photo.licence) ?? 0) + 1);

  return (
    <>
      <PageHero eyebrow={page.hero.eyebrow} title={page.hero.title} subtitle={page.hero.subtitle}>
        {[...tally.entries()].map(([licence, count]) => (
          <span key={licence} className="chip">
            {licence} · {count}
          </span>
        ))}
      </PageHero>
      <section className="container-x pb-16">
        <div className="card max-w-4xl overflow-hidden">
          <p className="border-b border-hairline px-6 py-4 text-sm text-ink-2 sm:px-8">
            {page.photos.length > 0 ? page.intro : page.empty}
          </p>
          <ul>
            {page.photos.map(photo => (
              <li key={photo.imageUrl} className="flex items-center gap-4 border-b border-hairline px-6 py-4 last:border-b-0 sm:px-8">
                {/* eslint-disable-next-line @next/next/no-img-element -- pictures come from the panel's image library */}
                <img src={photo.imageUrl} alt="" loading="lazy" className="size-14 shrink-0 rounded-full object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-ink">{photo.usedFor}</span>
                  <span className="block text-sm text-ink-2">
                    {photo.sourceUrl ? (
                      <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">
                        {photo.title ? `“${photo.title}”` : 'Photo'}
                        <ArrowUpRight className="ml-0.5 inline size-3.5 align-[-2px]" aria-hidden="true" />
                      </a>
                    ) : photo.title ? (
                      `“${photo.title}”`
                    ) : (
                      'Photo'
                    )}
                    {photo.author ? ` by ${photo.author}` : ''}
                  </span>
                </span>
                {photo.licenceUrl ? (
                  <a href={photo.licenceUrl} target="_blank" rel="noopener noreferrer license" className="chip shrink-0 hover:text-ink">
                    {photo.licence}
                  </a>
                ) : (
                  <span className="chip shrink-0">{photo.licence}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
