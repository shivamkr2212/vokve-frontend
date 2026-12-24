import { ShieldAlert, ShoppingBag } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { AddressForm, CartLineStepper, CheckoutForm } from '@/components/member/forms';
import { Coins, Empty, Failed, PageSkeleton, PageTitle, Panel, ProductImage } from '@/components/member/ui';
import { rupees } from '@/lib/member/format';
import { memberRead, memberTry } from '@/lib/member/server';
import type { Address, Cart, Me, Page, Wallet } from '@/lib/member/types';

export const metadata: Metadata = { title: 'Cart' };

async function Content() {
  const [cart, me, wallet, addresses] = await Promise.all([
    memberTry<Cart>('/cart'),
    memberRead<Me>('/me'),
    memberRead<Wallet>('/wallet'),
    memberTry<Page<Address>>('/me/addresses'),
  ]);
  if (cart.error) return <Failed error={cart.error} what="cart" />;
  const { lines, quote } = cart.data;

  if (lines.length === 0) {
    return (
      <>
        <PageTitle title="Cart" />
        <Empty title="Your cart is empty" action={<Link href="/account/shop" className="btn btn-primary">Go to the shop</Link>}>
          Anything you add here or in the app shows up in both.
        </Empty>
      </>
    );
  }

  const totalCoins = quote.inCoins?.total ?? quote.coinsMax;
  const coinsCover = quote.paymentMethods.includes('coins');
  const unverified = [!me.phoneVerifiedAt && 'phone number', !me.emailVerifiedAt && 'email'].filter(Boolean) as string[];
  const list = addresses.data?.data ?? [];

  return (
    <>
      <PageTitle title="Cart" lead="The same cart as in your app — change it here and it changes there." />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title={`${cart.data.count} ${cart.data.count === 1 ? 'item' : 'items'}`} bare>
          <ul className="divide-y divide-hairline border-t border-hairline">
            {lines.map(line => (
              <li key={`${line.item.id}-${line.size}-${line.color}`} className="flex gap-4 px-5 py-4 sm:px-6">
                <Link href={`/account/shop/${encodeURIComponent(line.item.id)}`} className="shrink-0">
                  <ProductImage src={line.item.images[0]} emoji={line.item.emoji} alt={line.item.title} className="size-20 text-3xl" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/account/shop/${encodeURIComponent(line.item.id)}`} className="line-clamp-2 font-medium text-ink hover:underline">
                    {line.item.title}
                  </Link>
                  <p className="mt-0.5 text-[0.8125rem] text-ink-3">{[line.size && `Size ${line.size}`, line.color].filter(Boolean).join(' · ') || '\u00a0'}</p>
                  <Coins amount={line.item.coinPrice * line.quantity} className="mt-1.5 text-sm text-ink" />
                  {!line.item.inStock ? <p className="mt-1 text-[0.8125rem] text-pending">Out of stock — remove it to check out.</p> : null}
                </div>
                <CartLineStepper itemId={line.item.id} quantity={line.quantity} size={line.size} color={line.color} />
              </li>
            ))}
          </ul>
        </Panel>

        <div className="space-y-4">
          <Panel title="Summary">
            <dl className="space-y-2 text-sm">
              {quote.inCoins ? (
                <>
                  <div className="flex justify-between"><dt className="text-ink-2">Items</dt><dd><Coins amount={quote.inCoins.goods} /></dd></div>
                  {quote.inCoins.discount ? <div className="flex justify-between text-positive"><dt>Discount</dt><dd><Coins amount={-quote.inCoins.discount} /></dd></div> : null}
                  <div className="flex justify-between"><dt className="text-ink-2">Delivery</dt><dd>{quote.inCoins.shipping ? <Coins amount={quote.inCoins.shipping} /> : 'Free'}</dd></div>
                </>
              ) : (
                <>
                  <div className="flex justify-between"><dt className="text-ink-2">Total</dt><dd className="font-mono">{rupees(quote.total)}</dd></div>
                  <div className="flex justify-between"><dt className="text-ink-2">Coins can pay up to</dt><dd><Coins amount={quote.coinsMax} /></dd></div>
                  {quote.payable > 0 ? <div className="flex justify-between"><dt className="text-ink-2">Left to pay</dt><dd className="font-mono">{rupees(quote.payable)}</dd></div> : null}
                </>
              )}
              <div className="flex justify-between border-t border-hairline pt-2 text-base font-medium text-ink">
                <dt>{quote.inCoins ? 'To pay in coins' : 'Coins applied'}</dt>
                <dd><Coins amount={totalCoins} /></dd>
              </div>
            </dl>
            <p className="mt-2 text-[0.8125rem] text-ink-3">You have {wallet.balance.toLocaleString('en-IN')} coins.</p>
          </Panel>

          <Panel title="Checkout">
            {unverified.length ? (
              <div className="well flex gap-3 px-4 py-3 text-sm text-ink-2">
                <ShieldAlert className="mt-0.5 size-4 shrink-0 text-pending" aria-hidden="true" />
                <p>
                  Verify your {unverified.join(' and ')} in the VOKVE app (Account → Security) to redeem rewards. Your cart will be here when you are done.
                </p>
              </div>
            ) : !coinsCover ? (
              <div className="well flex gap-3 px-4 py-3 text-sm text-ink-2">
                <ShoppingBag className="mt-0.5 size-4 shrink-0 text-ink-3" aria-hidden="true" />
                <p>
                  {quote.coinsShort > 0
                    ? `You need ${Math.ceil(quote.coinsShort).toLocaleString('en-IN')} more coins for this cart. Keep walking — or take something out.`
                    : 'Part of this cart is paid with money, so please place this order in the VOKVE app. Your cart is already there.'}
                </p>
              </div>
            ) : list.length === 0 ? (
              <>
                <p className="mb-3 text-sm text-ink-2">Where should we deliver it?</p>
                <AddressForm />
              </>
            ) : (
              <>
                <CheckoutForm
                  addresses={list.map(a => ({ id: a.id, label: `${a.label} · ${a.name}`, line: [a.line1, a.line2, a.city, a.state, a.postalCode].filter(Boolean).join(', '), isDefault: a.isDefault }))}
                  totalCoins={totalCoins}
                  balance={wallet.balance}
                  short={Math.max(0, quote.coinsShort)}
                />
                <details className="disclosure mt-4">
                  <summary className="cursor-pointer text-sm text-ink-2 hover:text-ink">Add another address</summary>
                  <div className="mt-3">
                    <AddressForm />
                  </div>
                </details>
              </>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}

export default function CartPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  );
}
