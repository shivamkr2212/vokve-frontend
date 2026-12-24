import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { OrderStatusChip } from '@/components/member/status';
import { Coins, Empty, Failed, PageSkeleton, PageTitle, ProductImage } from '@/components/member/ui';
import { cx } from '@/lib/format';
import { onDate } from '@/lib/member/format';
import { memberTry } from '@/lib/member/server';
import type { Order, Page } from '@/lib/member/types';

export const metadata: Metadata = { title: 'Orders' };

const TABS = [
  ['all', 'All'],
  ['processing', 'In progress'],
  ['shipped', 'On its way'],
  ['delivered', 'Delivered'],
  ['cancelled', 'Cancelled'],
] as const;

async function Content({ searchParams }: { searchParams: PageProps<'/account/orders'>['searchParams'] }) {
  const query = await searchParams;
  const status = TABS.find(([v]) => v === query.status)?.[0] ?? 'all';
  const cursor = typeof query.cursor === 'string' && /^[\w.:-]{1,200}$/.test(query.cursor) ? query.cursor : undefined;
  const orders = await memberTry<Page<Order>>('/orders', { status, cursor, limit: 15 });
  const href = (s: string, c?: string | null) => {
    const p = new URLSearchParams();
    if (s !== 'all') p.set('status', s);
    if (c) p.set('cursor', c);
    return `/account/orders${p.size ? `?${p}` : ''}`;
  };

  return (
    <>
      <PageTitle title="Orders" lead="Everything you have redeemed — on the website or in the app. To cancel or return, open the order in the app." />
      <div className="mb-4 flex gap-1.5 overflow-x-auto" role="tablist" aria-label="Order status">
        {TABS.map(([value, label]) => (
          <Link key={value} href={href(value)} role="tab" aria-selected={status === value} className={cx('chip shrink-0', status === value && 'bg-ink text-bg')} scroll={false}>
            {label}
          </Link>
        ))}
      </div>
      {orders.error ? (
        <Failed error={orders.error} what="orders" />
      ) : orders.data.data.length === 0 ? (
        <Empty title="No orders here" action={<Link href="/account/shop" className="btn btn-secondary btn-sm">Go to the shop</Link>}>
          Rewards you redeem with your coins will show here.
        </Empty>
      ) : (
        <>
          <ul className="space-y-3">
            {orders.data.data.map(o => (
              <li key={o.id}>
                <Link href={`/account/orders/${encodeURIComponent(o.id)}`} className="card flex items-center gap-4 p-4 transition-colors hover:bg-raised">
                  <ProductImage src={o.items[0]?.image} emoji={o.items[0]?.emoji ?? '📦'} alt="" className="size-16 shrink-0 text-2xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-ink">{o.headline || o.items.map(i => i.title).join(', ')}</p>
                    <p className="mt-0.5 text-[0.8125rem] text-ink-3">
                      #{o.number} · {onDate(o.placedAt)} · {o.items.reduce((n, i) => n + i.quantity, 0)} items
                    </p>
                    {o.coinsUsed ? <Coins amount={o.coinsUsed} className="mt-1 text-sm text-ink-2" /> : null}
                  </div>
                  <OrderStatusChip status={o.status} />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex justify-between">
            {cursor ? <Link href={href(status)} className="btn btn-secondary btn-sm">Newest</Link> : <span />}
            {orders.data.nextCursor ? <Link href={href(status, orders.data.nextCursor)} className="btn btn-secondary btn-sm">Older</Link> : null}
          </div>
        </>
      )}
    </>
  );
}

export default function OrdersPage(props: PageProps<'/account/orders'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content searchParams={props.searchParams} />
    </Suspense>
  );
}
