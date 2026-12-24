import { ArrowLeft, Check, CircleDot, ExternalLink, MapPin, PartyPopper } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { OrderStatusChip } from '@/components/member/status';
import { Coins, PageSkeleton, PageTitle, Panel, ProductImage } from '@/components/member/ui';
import { cx, isSafeHref } from '@/lib/format';
import { onDate, rupees, when } from '@/lib/member/format';
import { ApiFailure } from '@/lib/member/api';
import { memberGet } from '@/lib/member/server';
import type { Order } from '@/lib/member/types';

export const metadata: Metadata = { title: 'Order' };

async function Content({ params, searchParams }: PageProps<'/account/orders/[id]'>) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!/^[\w-]{1,64}$/.test(id)) notFound();
  let order: Order;
  try {
    order = await memberGet<Order>(`/orders/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof ApiFailure && (error.status === 404 || error.status === 403)) notFound();
    throw error;
  }
  const a = order.address;

  return (
    <>
      <Link href="/account/orders" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Orders
      </Link>
      {query.placed ? (
        <div className="card mb-4 flex items-center gap-3 p-4">
          <span className="icon-box bg-brand text-white">
            <PartyPopper className="size-4.5" aria-hidden="true" />
          </span>
          <p className="text-sm text-ink-2">
            <span className="font-medium text-ink">Order placed!</span> The coins are off your balance, and the order is in your app too.
          </p>
        </div>
      ) : null}
      <PageTitle title={`Order #${order.number}`} lead={`Placed ${when(order.placedAt)}`} action={<OrderStatusChip status={order.status} />} />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title="Items" bare>
            <ul className="divide-y divide-hairline border-t border-hairline">
              {order.items.map(i => (
                <li key={`${i.itemId}-${i.size}-${i.color}`} className="flex items-center gap-4 px-5 py-4 sm:px-6">
                  <ProductImage src={i.image} emoji={i.emoji} alt={i.title} className="size-16 shrink-0 text-2xl" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ink">{i.title}</p>
                    <p className="text-[0.8125rem] text-ink-3">{[`Qty ${i.quantity}`, i.size && `Size ${i.size}`, i.color].filter(Boolean).join(' · ')}</p>
                  </div>
                  <Coins amount={i.coinsUsed || i.coinPrice * i.quantity} className="text-sm text-ink" />
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Progress">
            <ol className="space-y-0">
              {order.timeline.map((step, index) => (
                <li key={`${step.status}-${index}`} className="relative flex gap-3 pb-5 last:pb-0">
                  {index < order.timeline.length - 1 ? (
                    <span className={cx('absolute top-6 left-[0.6875rem] h-[calc(100%-1.25rem)] w-px', step.done ? 'bg-ink-3' : 'bg-hairline')} aria-hidden="true" />
                  ) : null}
                  <span className={cx('grid size-6 shrink-0 place-items-center rounded-full', step.done ? 'bg-ink text-bg' : 'bg-raised text-ink-3')}>
                    {step.done ? <Check className="size-3.5" aria-hidden="true" /> : <CircleDot className="size-3.5" aria-hidden="true" />}
                  </span>
                  <div>
                    <p className={cx('text-sm', step.done ? 'font-medium text-ink' : 'text-ink-3')}>{step.title}</p>
                    {step.at ? <p className="text-xs text-ink-3">{when(step.at)}</p> : null}
                  </div>
                </li>
              ))}
            </ol>
            {order.estimatedDelivery && !['delivered', 'cancelled', 'refunded'].includes(order.status) ? (
              <p className="well mt-4 px-4 py-3 text-sm text-ink-2">
                Expected {onDate(order.estimatedDelivery.from)} – {onDate(order.estimatedDelivery.to)}
              </p>
            ) : null}
            {order.trackingUrl && isSafeHref(order.trackingUrl) ? (
              <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm mt-4">
                Track the parcel <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            ) : null}
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Paid">
            <dl className="space-y-2 text-sm">
              {order.inCoins ? (
                <>
                  <div className="flex justify-between"><dt className="text-ink-2">Items</dt><dd><Coins amount={order.inCoins.goods} /></dd></div>
                  {order.inCoins.discount ? <div className="flex justify-between"><dt className="text-ink-2">Discount</dt><dd><Coins amount={-order.inCoins.discount} /></dd></div> : null}
                  <div className="flex justify-between"><dt className="text-ink-2">Delivery</dt><dd>{order.inCoins.shipping ? <Coins amount={order.inCoins.shipping} /> : 'Free'}</dd></div>
                </>
              ) : null}
              <div className="flex justify-between border-t border-hairline pt-2 font-medium text-ink">
                <dt>Coins used</dt>
                <dd><Coins amount={order.coinsUsed} /></dd>
              </div>
              {order.payable > 0 ? (
                <div className="flex justify-between"><dt className="text-ink-2">Paid with money</dt><dd className="font-mono">{rupees(order.payable)}</dd></div>
              ) : null}
            </dl>
          </Panel>
          <Panel title={<span className="inline-flex items-center gap-2"><MapPin className="size-4 text-ink-3" aria-hidden="true" />Delivering to</span>}>
            <address className="text-sm leading-relaxed text-ink-2 not-italic">
              <span className="font-medium text-ink">{a.name}</span>
              <br />
              {a.line1}
              {a.line2 ? <>, {a.line2}</> : null}
              <br />
              {a.city}, {a.state} {a.postalCode}
              <br />
              {a.phone}
            </address>
          </Panel>
          <p className="text-[0.8125rem] leading-relaxed text-ink-3">Need to cancel, return or ask about this order? Open it in the VOKVE app, or write to us from Help & support.</p>
        </div>
      </div>
    </>
  );
}

export default function OrderPage(props: PageProps<'/account/orders/[id]'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content {...props} />
    </Suspense>
  );
}
