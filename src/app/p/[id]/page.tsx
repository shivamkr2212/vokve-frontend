import { ShoppingBag, Star } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { OpenInApp } from '@/components/client/OpenInApp';
import { CoinMark } from '@/components/ui/Logo';
import { StoreButtons } from '@/components/ui/StoreButtons';
import { getSiteConfig } from '@/lib/content';
import { getSharedProduct } from '@/lib/member/public';
import { shareImageOf } from '@/lib/seo';

/**
 * Where a product shared from the app lands: `https://vokve.com/p/{id}`
 * (⚙ `web.productUrlBase`, RULES WB4). With the app installed, Android App
 * Links and iOS Universal Links open the app on this very URL and the page
 * is never seen; without it, this page shows the product, offers the app,
 * and lets a member buy it on the website with their coins.
 */

const ID = /^[\w-]{1,64}$/;

async function product(params: PageProps<'/p/[id]'>['params']) {
  const { id } = await params;
  return ID.test(id) ? getSharedProduct(id) : null;
}

export async function generateMetadata({ params }: PageProps<'/p/[id]'>): Promise<Metadata> {
  const [item, site] = await Promise.all([product(params), getSiteConfig()]);
  // Metadata is read before the page streams, so a missing product is a real 404.
  if (!item) notFound();
  const image = item.images[0] ?? shareImageOf(null, site);
  const description = `${item.coinPrice.toLocaleString('en-IN')} coins on VOKVE — walk, earn coins, redeem rewards. ${item.description}`.slice(0, 200);
  return {
    title: item.title,
    description,
    alternates: { canonical: `/p/${encodeURIComponent(item.id)}` },
    openGraph: { type: 'website', title: item.title, description, url: `/p/${encodeURIComponent(item.id)}`, images: [{ url: image, alt: item.title }] },
    twitter: { card: 'summary_large_image', title: item.title, description, images: [image] },
  };
}

async function Product({ params }: { params: PageProps<'/p/[id]'>['params'] }) {
  const [item, site] = await Promise.all([product(params), getSiteConfig()]);
  if (!item) notFound();
  const path = `p/${encodeURIComponent(item.id)}`;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
      <div className="card overflow-hidden">
        {item.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.images[0]} alt={item.title} className="aspect-square w-full object-cover" />
        ) : (
          <div className="grid aspect-square place-items-center bg-raised text-9xl" role="img" aria-label={item.title}>
            {item.emoji}
          </div>
        )}
      </div>
      <div>
        <p className="section-label">Shared from VOKVE{item.ribbon ? ` · ${item.ribbon}` : ''}</p>
        <h1 className="mt-2 text-[clamp(1.75rem,4vw,2.5rem)] leading-tight font-medium tracking-tight text-ink">{item.title}</h1>
        {item.rating && item.rating.count > 0 ? (
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-ink-2">
            <Star className="size-4 fill-current" aria-hidden="true" />
            {item.rating.average.toFixed(1)} · {item.rating.count} reviews
          </p>
        ) : null}
        <p className="mt-5 inline-flex items-center gap-2 font-mono text-3xl font-medium text-ink">
          <CoinMark className="size-7" />
          {item.coinPrice.toLocaleString('en-IN')}
          {item.mrpCoins && item.mrpCoins > item.coinPrice ? <span className="text-base text-ink-3 line-through">{item.mrpCoins.toLocaleString('en-IN')}</span> : null}
        </p>
        <p className="mt-1 text-sm text-ink-2">coins — earned by walking with the VOKVE app.</p>
        <p className="mt-5 leading-relaxed text-ink-2">{item.description}</p>
        {item.highlights.length ? (
          <dl className="mt-5 divide-y divide-hairline text-sm">
            {item.highlights.map(h => (
              <div key={`${h.label}-${h.value}`} className="flex justify-between gap-4 py-2">
                <dt className="text-ink-3">{h.label}</dt>
                <dd className="text-right text-ink">{h.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {!item.inStock ? <p className="mt-4 text-sm text-pending">Out of stock right now.</p> : null}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <OpenInApp path={path} playUrl={site.stores.android.url} appStoreUrl={site.stores.ios.url} />
          <Link href={`/account/shop/${encodeURIComponent(item.id)}`} className="btn btn-secondary btn-lg w-full sm:w-auto">
            <ShoppingBag className="size-4" aria-hidden="true" />
            Buy on the website with coins
          </Link>
        </div>
        <div className="mt-8">
          <p className="mb-3 text-sm text-ink-3">New to VOKVE? Get the app, walk, and the coins add up.</p>
          <StoreButtons stores={site.stores} />
        </div>
      </div>
    </div>
  );
}

export default function SharedProductPage(props: PageProps<'/p/[id]'>) {
  return (
    <section className="section">
      <div className="container-x">
        <Suspense fallback={<div className="card h-[32rem] animate-pulse" aria-busy="true" />}>
          <Product params={props.params} />
        </Suspense>
      </div>
    </section>
  );
}
