import { Star } from 'lucide-react';
import Link from 'next/link';
import type { ShopItem } from '@/lib/member/types';
import { WishlistButton } from './forms';
import { Coins, ProductImage } from './ui';

const BADGES: Record<string, string> = { bestseller: 'Bestseller', new: 'New', new_arrival: 'New arrival', limited: 'Limited', hot: 'Hot', deal: 'Deal', trending: 'Trending' };
const badgeLabel = (b: string) => BADGES[b] ?? b.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());

/** A product on a shelf: picture, name, its price in coins, and a heart. */
export function ProductCard({ item, saved }: { item: ShopItem; saved: boolean }) {
  return (
    <li className="card group relative flex flex-col overflow-hidden">
      <Link href={`/account/shop/${encodeURIComponent(item.id)}`} className="flex flex-1 flex-col">
        <div className="relative">
          <ProductImage src={item.images[0]} emoji={item.emoji} alt={item.title} className="aspect-square w-full rounded-none text-5xl" />
          {item.badge ? <span className="chip absolute top-2.5 left-2.5 bg-surface/95">{badgeLabel(item.badge)}</span> : null}
          {!item.inStock ? <span className="chip absolute bottom-2.5 left-2.5 bg-surface/95 text-pending">Out of stock</span> : null}
        </div>
        <div className="flex flex-1 flex-col p-3.5">
          <p className="line-clamp-2 text-sm font-medium text-ink group-hover:underline">{item.title}</p>
          {item.rating.count > 0 ? (
            <p className="mt-1 inline-flex items-center gap-1 text-xs text-ink-3">
              <Star className="size-3 fill-current" aria-hidden="true" />
              {item.rating.average.toFixed(1)} ({item.rating.count})
            </p>
          ) : null}
          <div className="mt-auto flex items-baseline gap-2 pt-2.5">
            <Coins amount={item.coinPrice} className="font-medium text-ink" />
            {item.mrpCoins && item.mrpCoins > item.coinPrice ? (
              <span className="font-mono text-xs text-ink-3 line-through">{item.mrpCoins.toLocaleString('en-IN')}</span>
            ) : null}
          </div>
        </div>
      </Link>
      <div className="absolute top-2 right-2">
        <WishlistButton itemId={item.id} saved={saved} compact />
      </div>
    </li>
  );
}
