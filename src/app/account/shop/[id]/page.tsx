import { ArrowLeft, BadgeCheck, RotateCcw, Share2, Star, Store, Truck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { CopyButton } from '@/components/client/CopyButton';
import { ProductCard } from '@/components/member/ProductCard';
import { ProductBuyBox, WishlistButton } from '@/components/member/forms';
import { Coins, PageSkeleton, Panel, ProductImage } from '@/components/member/ui';
import { ApiFailure } from '@/lib/member/api';
import { onDate } from '@/lib/member/format';
import { memberGet, memberRead, memberTry } from '@/lib/member/server';
import type { ShopItem, Wallet } from '@/lib/member/types';

export const metadata: Metadata = { title: 'Product' };

interface ShopConfig {
  paymentMode: 'coins' | 'mixed' | 'money';
  maxQuantityPerLine: number;
  deliveryEstimate: string;
  returnPolicy: string;
}

interface Review {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  authorName: string;
  verified: boolean;
  createdAt: string;
}

const ID = /^[\w-]{1,64}$/;

async function Product({ params }: { params: PageProps<'/account/shop/[id]'>['params'] }) {
  const { id } = await params;
  if (!ID.test(id)) notFound();
  let item: ShopItem;
  try {
    item = await memberGet<ShopItem>(`/shop/items/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof ApiFailure && error.status === 404) notFound();
    throw error;
  }
  const [wallet, config, saved, related, reviews] = await Promise.all([
    memberRead<Wallet>('/wallet'),
    memberRead<ShopConfig>('/shop/config'),
    memberTry<{ data: string[] }>('/wishlist/ids'),
    memberTry<{ similar: ShopItem[]; moreForYou: ShopItem[] }>(`/shop/items/${encodeURIComponent(id)}/related`),
    memberTry<{ data: Review[]; summary: { average: number; count: number } }>(`/shop/items/${encodeURIComponent(id)}/reviews`, { limit: 3 }),
  ]);
  const savedIds = new Set(saved.data?.data ?? []);
  const isSaved = savedIds.has(item.id);
  // A coins-only item (or a coins-only shop) is fully paid by coins, so the
  // website can place it; anything with money in it is finished in the app.
  const coinsOnly = item.paymentMode === 'coins' || config.paymentMode === 'coins';
  const short = Math.max(0, item.coinPrice - wallet.balance);
  const shareUrl = item.shareUrl ?? `https://vokve.com/p/${encodeURIComponent(item.id)}`;
  const similar = [...(related.data?.similar ?? []), ...(related.data?.moreForYou ?? [])].filter((p, i, all) => p.id !== item.id && all.findIndex(q => q.id === p.id) === i).slice(0, 4);

  return (
    <>
      <Link href="/account/shop" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Shop
      </Link>
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div>
          <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto rounded-card [scrollbar-width:none]">
            {(item.images.length ? item.images : [null]).map((src, i) => (
              <ProductImage
                key={src ?? i}
                src={src}
                first={i === 0}
                emoji={item.emoji}
                alt={i === 0 ? item.title : `${item.title}, picture ${i + 1}`}
                className="aspect-square w-full shrink-0 snap-center rounded-card text-8xl"
              />
            ))}
          </div>
          {item.images.length > 1 ? <p className="mt-2 text-center text-xs text-ink-3">Swipe for {item.images.length - 1} more pictures</p> : null}
        </div>

        <div>
          {item.ribbon ? <p className="section-label">{item.ribbon}</p> : null}
          <h1 className="mt-1 text-[clamp(1.5rem,3vw,2rem)] leading-tight font-medium text-ink">{item.title}</h1>
          {item.rating.count > 0 ? (
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-ink-2">
              <Star className="size-4 fill-current text-ink" aria-hidden="true" />
              {item.rating.average.toFixed(1)} · {item.rating.count} reviews
            </p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <Coins amount={item.coinPrice} className="text-3xl font-medium text-ink" />
            {item.mrpCoins && item.mrpCoins > item.coinPrice ? (
              <>
                <span className="font-mono text-ink-3 line-through">{item.mrpCoins.toLocaleString('en-IN')}</span>
                <span className="chip text-positive">{Math.round((1 - item.coinPrice / item.mrpCoins) * 100)}% off</span>
              </>
            ) : null}
          </div>
          <p className="mt-2 text-sm text-ink-2">
            You have <Coins amount={wallet.balance} className="text-ink" />
            {short > 0 ? ` — ${Math.ceil(short).toLocaleString('en-IN')} more to go. Keep walking!` : ' — enough for this.'}
          </p>

          <div className="mt-6">
            <ProductBuyBox
              itemId={item.id}
              sizes={item.sizes}
              colors={item.colors}
              inStock={item.inStock}
              canBuy={coinsOnly && short === 0}
              max={config.maxQuantityPerLine || 5}
            />
          </div>
          {!coinsOnly ? (
            <p className="mt-3 text-[0.8125rem] text-ink-3">Part of this price is paid with money, so the order itself is placed in the VOKVE app. Add it to your cart here and it will be waiting there.</p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <WishlistButton itemId={item.id} saved={isSaved} />
            <span className="inline-flex items-center gap-2">
              <Share2 className="size-4 text-ink-3" aria-hidden="true" />
              <CopyButton value={shareUrl} label="Copy share link" copiedLabel="Link copied" />
            </span>
          </div>

          <ul className="mt-6 space-y-2 text-sm text-ink-2">
            <li className="flex items-center gap-2">
              <Truck className="size-4 text-ink-3" aria-hidden="true" />
              Delivery in {config.deliveryEstimate}
            </li>
            <li className="flex items-center gap-2">
              <RotateCcw className="size-4 text-ink-3" aria-hidden="true" />
              {item.returnDays ? `${item.returnDays}-day returns` : config.returnPolicy}
            </li>
            {item.seller ? (
              <li className="flex items-center gap-2">
                <Store className="size-4 text-ink-3" aria-hidden="true" />
                Sold by {item.seller}
              </li>
            ) : null}
          </ul>
        </div>
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <Panel title="About it">
          <p className="leading-relaxed whitespace-pre-line text-ink-2">{item.description}</p>
          {item.features.length ? (
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {item.features.map(f => (
                <li key={f.title} className="well px-3.5 py-3">
                  <p className="text-sm font-medium text-ink">{f.title}</p>
                  <p className="text-[0.8125rem] text-ink-2">{f.caption}</p>
                </li>
              ))}
            </ul>
          ) : null}
        </Panel>
        {item.highlights.length || item.specs.length ? (
          <Panel title="Details">
            <dl className="divide-y divide-hairline text-sm">
              {[...item.highlights, ...item.specs].map(s => (
                <div key={`${s.label}-${s.value}`} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-ink-3">{s.label}</dt>
                  <dd className="text-right text-ink">{s.value}</dd>
                </div>
              ))}
            </dl>
          </Panel>
        ) : null}
      </div>

      {reviews.data && reviews.data.data.length ? (
        <Panel title={`Reviews · ${reviews.data.summary.average.toFixed(1)} out of 5`} className="mt-4">
          <ul className="space-y-4">
            {reviews.data.data.map(r => (
              <li key={r.id}>
                <p className="flex items-center gap-2 text-sm">
                  <span className="font-mono text-ink">{'★'.repeat(r.rating)}<span className="text-ink-3">{'★'.repeat(5 - r.rating)}</span></span>
                  {r.title ? <span className="font-medium text-ink">{r.title}</span> : null}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">{r.body}</p>
                <p className="mt-1 inline-flex items-center gap-1 text-xs text-ink-3">
                  {r.authorName} · {onDate(r.createdAt)}
                  {r.verified ? (
                    <>
                      {' · '}
                      <BadgeCheck className="size-3.5" aria-hidden="true" /> Bought on VOKVE
                    </>
                  ) : null}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-ink-3">Write a review from your order in the VOKVE app.</p>
        </Panel>
      ) : null}

      {similar.length ? (
        <section className="mt-8">
          <h2 className="mb-3 text-[1.0625rem] font-medium text-ink">You might also like</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {similar.map(p => (
              <ProductCard key={p.id} item={p} saved={savedIds.has(p.id)} />
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

export default function ProductPage(props: PageProps<'/account/shop/[id]'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Product params={props.params} />
    </Suspense>
  );
}
