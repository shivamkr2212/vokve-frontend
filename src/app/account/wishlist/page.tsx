import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ProductCard } from '@/components/member/ProductCard';
import { Empty, Failed, PageSkeleton, PageTitle } from '@/components/member/ui';
import { memberTry } from '@/lib/member/server';
import type { Page, ShopItem } from '@/lib/member/types';

export const metadata: Metadata = { title: 'Wishlist' };

async function Content() {
  const list = await memberTry<Page<ShopItem>>('/wishlist');
  return (
    <>
      <PageTitle title="Wishlist" lead="What you saved — here or in the app. Tap the heart again to take something off." />
      {list.error ? (
        <Failed error={list.error} what="wishlist" />
      ) : list.data.data.length === 0 ? (
        <Empty title="Nothing saved yet" action={<Link href="/account/shop" className="btn btn-secondary btn-sm">Browse the shop</Link>}>
          Save the rewards you are walking towards — we will tell you when you have the coins.
        </Empty>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {list.data.data.map(item => (
            <ProductCard key={item.id} item={item} saved />
          ))}
        </ul>
      )}
    </>
  );
}

export default function WishlistPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  );
}
