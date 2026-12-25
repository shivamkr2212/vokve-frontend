'use client';

import { Check, Heart, LoaderCircle, LogOut, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useActionState, useEffect, useId, useOptimistic, useState, useTransition } from 'react';
import {
  addAddress, addToCart, buyNow, deleteFood, logFood, logWater, markAllNotificationsRead, markNotificationRead, placeOrder, removeBrowser,
  setCartLine, signOut, toggleWishlist, type ActionState,
} from '@/app/account/actions';
import { cx } from '@/lib/format';

const IDLE: ActionState = { ok: true, message: null };

function Spinner() {
  return <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />;
}

function Note({ state, className }: { state: ActionState; className?: string }) {
  if (!state.message) return null;
  return (
    <p className={cx('text-sm', state.ok ? 'text-positive' : 'text-brand-ink', className)} role={state.ok ? 'status' : 'alert'}>
      {state.message}
    </p>
  );
}

// ─── Product page ──────────────────────────────────────────────────────────

/**
 * Size, colour, quantity, then Add to cart or Buy now. The server refuses a
 * sized item without a size, so the choice is asked for here first.
 */
export function ProductBuyBox({
  itemId,
  sizes,
  colors,
  inStock,
  canBuy,
  max = 5,
}: {
  itemId: string;
  sizes: string[];
  colors: { name: string; hex: string }[];
  inStock: boolean;
  canBuy: boolean;
  max?: number;
}) {
  const [addState, add, adding] = useActionState(addToCart, IDLE);
  const [buyState, buy, buying] = useActionState(buyNow, IDLE);
  const [size, setSize] = useState<string>(sizes.length === 1 ? sizes[0] : '');
  const [color, setColor] = useState<string>(colors.length === 1 ? colors[0].name : '');
  const [quantity, setQuantity] = useState(1);
  const ready = inStock && (sizes.length === 0 || size) && (colors.length === 0 || color);
  const busy = adding || buying;

  return (
    <form className="space-y-5">
      <input type="hidden" name="itemId" value={itemId} />
      <input type="hidden" name="size" value={size} />
      <input type="hidden" name="color" value={color} />
      <input type="hidden" name="quantity" value={quantity} />
      {sizes.length > 0 ? (
        <fieldset>
          <legend className="field-label">Size</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {sizes.map(s => (
              <button
                key={s}
                type="button"
                onClick={() => setSize(s)}
                aria-pressed={size === s}
                className={cx('btn btn-sm min-w-12', size === s ? 'btn-primary' : 'btn-secondary')}
              >
                {s}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}
      {colors.length > 0 ? (
        <fieldset>
          <legend className="field-label">Colour{color ? <span className="ml-1 font-normal text-ink-2">· {color}</span> : null}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {colors.map(c => (
              <button
                key={c.name}
                type="button"
                onClick={() => setColor(c.name)}
                aria-pressed={color === c.name}
                aria-label={c.name}
                title={c.name}
                className={cx('size-9 rounded-full ring-offset-2 ring-offset-surface', color === c.name ? 'ring-2 ring-ink' : 'ring-1 ring-hairline')}
                style={{ background: c.hex }}
              />
            ))}
          </div>
        </fieldset>
      ) : null}
      <div className="flex items-center gap-3">
        <span className="field-label">Quantity</span>
        <div className="flex items-center rounded-control bg-raised">
          <button type="button" className="grid size-9 place-items-center" onClick={() => setQuantity(q => Math.max(1, q - 1))} aria-label="One fewer">
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <span className="w-8 text-center font-mono tabular-nums" aria-live="polite">{quantity}</span>
          <button type="button" className="grid size-9 place-items-center" onClick={() => setQuantity(q => Math.min(max, q + 1))} aria-label="One more" disabled={quantity >= max}>
            <Plus className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <button formAction={add} disabled={!ready || busy} className="btn btn-secondary btn-lg flex-1 disabled:opacity-50">
          {adding ? <Spinner /> : <ShoppingBag className="size-4" aria-hidden="true" />}
          Add to cart
        </button>
        {canBuy ? (
          <button formAction={buy} disabled={!ready || busy} className="btn btn-primary btn-lg flex-1 disabled:opacity-50">
            {buying ? <Spinner /> : null}
            Buy now with coins
          </button>
        ) : null}
      </div>
      {!inStock ? <p className="text-sm text-pending">Out of stock right now. Save it to your wishlist to hear when it is back.</p> : null}
      {inStock && !ready ? <p className="text-sm text-ink-3">Choose {sizes.length && !size ? 'a size' : 'a colour'} first.</p> : null}
      <Note state={buyState.ok ? addState : buyState} />
    </form>
  );
}

export function WishlistButton({ itemId, saved, compact = false }: { itemId: string; saved: boolean; compact?: boolean }) {
  const [state, action, pending] = useActionState(toggleWishlist, IDLE);
  // The heart answers the tap; the server is told behind it. If it refuses,
  // the heart goes back to what is really saved and the reason is said.
  const [shown, setShown] = useOptimistic(saved);
  return (
    <form
      action={form => {
        setShown(!saved);
        action(form);
      }}
      className="inline-flex flex-col items-start gap-1"
    >
      <input type="hidden" name="itemId" value={itemId} />
      <input type="hidden" name="saved" value={saved ? '1' : '0'} />
      <button
        className={cx(compact ? 'grid size-9 place-items-center rounded-full bg-surface/90 shadow-float' : 'btn btn-secondary')}
        aria-pressed={shown}
        aria-label={shown ? 'Remove from wishlist' : 'Save to wishlist'}
        disabled={pending}
      >
        <Heart className={cx('size-4', shown ? 'fill-brand text-brand' : 'text-ink-2')} aria-hidden="true" />
        {compact ? null : shown ? 'Saved' : 'Save to wishlist'}
      </button>
      {!compact ? <Note state={state} /> : null}
    </form>
  );
}

// ─── Cart ──────────────────────────────────────────────────────────────────

export function CartLineStepper({ itemId, quantity, size, color }: { itemId: string; quantity: number; size: string | null; color: string | null }) {
  const [state, action, pending] = useActionState(setCartLine, IDLE);
  // The new number shows at once; the coins beside it wait for the server,
  // which is the only one that works them out.
  const [shown, setShown] = useOptimistic(quantity);
  const button = (next: number, label: string, icon: React.ReactNode) => (
    <button name="quantity" value={next} className="grid size-9 place-items-center disabled:opacity-40" aria-label={label} disabled={pending}>
      {icon}
    </button>
  );
  return (
    <form
      action={form => {
        setShown(Number(form.get('quantity')));
        action(form);
      }}
      className={cx('flex flex-col items-end gap-1 transition-opacity', shown === 0 && 'opacity-40')}
    >
      <input type="hidden" name="itemId" value={itemId} />
      <input type="hidden" name="size" value={size ?? ''} />
      <input type="hidden" name="color" value={color ?? ''} />
      <div className="flex items-center gap-1">
        <div className="flex items-center rounded-control bg-raised">
          {button(quantity - 1, 'One fewer', <Minus className="size-4" aria-hidden="true" />)}
          <span className="w-7 text-center font-mono tabular-nums">{shown}</span>
          {button(Math.min(10, quantity + 1), 'One more', <Plus className="size-4" aria-hidden="true" />)}
        </div>
        {button(0, 'Remove', <Trash2 className="size-4 text-ink-3" aria-hidden="true" />)}
      </div>
      <Note state={state} />
    </form>
  );
}

/**
 * The checkout: where to deliver, then one button. The attempt id is made
 * once, when the form is drawn, so pressing twice is one order (RULES R2).
 */
export function CheckoutForm({
  addresses,
  totalCoins,
  balance,
  short,
}: {
  addresses: { id: string; label: string; line: string; isDefault: boolean }[];
  totalCoins: number;
  balance: number;
  short: number;
}) {
  const [state, action, pending] = useActionState(placeOrder, IDLE);
  const [attempt] = useState(() => crypto.randomUUID());
  const fallback = addresses.find(a => a.isDefault)?.id ?? addresses[0]?.id ?? '';
  const name = useId();
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="attempt" value={attempt} />
      <fieldset>
        <legend className="field-label">Deliver to</legend>
        <div className="mt-2 space-y-2">
          {addresses.map(a => (
            <label key={a.id} className="well flex cursor-pointer items-start gap-3 px-4 py-3 has-[:checked]:ring-2 has-[:checked]:ring-ink">
              <input type="radio" name="addressId" value={a.id} defaultChecked={a.id === fallback} className="mt-1 accent-[var(--brand)]" aria-describedby={`${name}-${a.id}`} />
              <span>
                <span className="block text-sm font-medium text-ink">{a.label}</span>
                <span id={`${name}-${a.id}`} className="block text-sm leading-snug text-ink-2">{a.line}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <button className="btn btn-primary btn-lg w-full disabled:opacity-50" disabled={pending || short > 0 || addresses.length === 0}>
        {pending ? <Spinner /> : <Check className="size-4" aria-hidden="true" />}
        Place order · {totalCoins.toLocaleString('en-IN')} coins
      </button>
      <p className="text-center text-[0.8125rem] text-ink-3">
        {short > 0
          ? `You have ${balance.toLocaleString('en-IN')} coins — ${short.toLocaleString('en-IN')} short.`
          : 'Coins come off your balance at once; the order shows in the app too.'}
      </p>
      <Note state={state} className="text-center" />
    </form>
  );
}

export function AddressForm() {
  const [state, action, pending] = useActionState(addAddress, IDLE);
  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block">
      <span className="field-label">{label}</span>
      <input name={name} className="input mt-1.5" {...props} />
    </label>
  );
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      {field('name', 'Full name', { required: true, autoComplete: 'name', maxLength: 80 })}
      {field('phone', 'Phone', { required: true, autoComplete: 'tel', inputMode: 'tel', maxLength: 20 })}
      <div className="sm:col-span-2">{field('line1', 'House, street', { required: true, autoComplete: 'address-line1', maxLength: 120 })}</div>
      <div className="sm:col-span-2">{field('line2', 'Area, landmark (optional)', { autoComplete: 'address-line2', maxLength: 120 })}</div>
      {field('city', 'City', { required: true, autoComplete: 'address-level2', maxLength: 60 })}
      {field('state', 'State', { required: true, autoComplete: 'address-level1', maxLength: 60 })}
      {field('postalCode', 'PIN code', { required: true, autoComplete: 'postal-code', inputMode: 'numeric', pattern: '[0-9]{6}', maxLength: 6 })}
      {field('label', 'Save as', { defaultValue: 'Home', maxLength: 30 })}
      <div className="flex items-center gap-3 sm:col-span-2">
        <button className="btn btn-secondary" disabled={pending}>
          {pending ? <Spinner /> : null}
          Save address
        </button>
        <Note state={state} />
      </div>
    </form>
  );
}

// ─── Food and water ────────────────────────────────────────────────────────

export interface LoggableFood {
  id: string;
  name: string;
  portion: string;
  emoji: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  fiberG: number;
}

const SLOTS = [
  ['breakfast', 'Breakfast'],
  ['lunch', 'Lunch'],
  ['snack', 'Snack'],
  ['dinner', 'Dinner'],
] as const;

/** A suggested or searched food, added to a meal in one go. */
export function AddFoodButton({ food, defaultSlot }: { food: LoggableFood; defaultSlot: (typeof SLOTS)[number][0] }) {
  const [state, action, pending] = useActionState(logFood, IDLE);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      {(['name', 'portion', 'calories', 'proteinG', 'carbsG', 'fatsG', 'fiberG'] as const).map(key => (
        <input key={key} type="hidden" name={key} value={String(food[key])} />
      ))}
      <label className="sr-only" htmlFor={`slot-${food.id}`}>Meal</label>
      <select id={`slot-${food.id}`} name="slot" defaultValue={defaultSlot} className="input h-9 w-auto py-0 text-sm">
        {SLOTS.map(([value, label]) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </select>
      <label className="sr-only" htmlFor={`servings-${food.id}`}>Servings</label>
      <select id={`servings-${food.id}`} name="servings" defaultValue="1" className="input h-9 w-auto py-0 text-sm">
        {['0.5', '1', '1.5', '2', '3'].map(v => (
          <option key={v} value={v}>{v}×</option>
        ))}
      </select>
      <button className="btn btn-secondary btn-sm" disabled={pending}>
        {pending ? <Spinner /> : <Plus className="size-4" aria-hidden="true" />}
        Add
      </button>
      {state.message && !state.ok ? <Note state={state} /> : null}
      {state.ok && state.message ? <span className="text-xs text-positive">Added</span> : null}
    </form>
  );
}

export function RemoveFoodButton({ entryId, name }: { entryId: string; name: string }) {
  const [, action, pending] = useActionState(deleteFood, IDLE);
  return (
    <form action={action}>
      <input type="hidden" name="entryId" value={entryId} />
      <button className="grid size-8 place-items-center rounded-md text-ink-3 hover:bg-raised hover:text-ink" aria-label={`Remove ${name}`} disabled={pending}>
        {pending ? <Spinner /> : <Trash2 className="size-4" aria-hidden="true" />}
      </button>
    </form>
  );
}

export function WaterButtons() {
  const [state, action, pending] = useActionState(logWater, IDLE);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      {[150, 250, 500].map(ml => (
        <button key={ml} name="ml" value={ml} className="btn btn-secondary btn-sm" disabled={pending}>
          + {ml} ml
        </button>
      ))}
      <Note state={state} />
    </form>
  );
}

// ─── Notifications and sessions ────────────────────────────────────────────

export function MarkAllReadButton({ disabled }: { disabled: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button className="btn btn-secondary btn-sm" disabled={disabled || pending} onClick={() => start(async () => void (await markAllNotificationsRead()))}>
      {pending ? <Spinner /> : <Check className="size-4" aria-hidden="true" />}
      Mark all read
    </button>
  );
}

export function MarkReadButton({ notificationId }: { notificationId: string }) {
  const [, action, pending] = useActionState(markNotificationRead, IDLE);
  return (
    <form action={action}>
      <input type="hidden" name="notificationId" value={notificationId} />
      <button className="text-xs text-ink-3 underline-offset-2 hover:text-ink hover:underline" disabled={pending}>
        Mark read
      </button>
    </form>
  );
}

export function RemoveBrowserButton({ sessionId, label }: { sessionId: string; label: string }) {
  const [state, action, pending] = useActionState(removeBrowser, IDLE);
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(false), 5000);
    return () => clearTimeout(timer);
  }, [confirming]);
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="sessionId" value={sessionId} />
      {confirming ? (
        <button className="btn btn-primary btn-sm" disabled={pending} aria-label={`Sign out ${label}`}>
          {pending ? <Spinner /> : null}
          Sign it out
        </button>
      ) : (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirming(true)} aria-label={`Sign ${label} out`}>
          Remove
        </button>
      )}
      <Note state={state} />
    </form>
  );
}

export function SignOutButton({ className }: { className?: string }) {
  const [pending, start] = useTransition();
  return (
    <button className={cx('btn btn-secondary', className)} disabled={pending} onClick={() => start(() => signOut())}>
      {pending ? <Spinner /> : <LogOut className="size-4" aria-hidden="true" />}
      Sign out
    </button>
  );
}

/**
 * Tells the server the browser's time zone, so "today" on these pages is
 * the member's today. A plain preference cookie — nothing about the session.
 */
export function TimezoneCookie() {
  useEffect(() => {
    try {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (zone && !document.cookie.includes(`vokve-tz=${encodeURIComponent(zone)}`)) {
        document.cookie = `vokve-tz=${encodeURIComponent(zone)}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
      }
    } catch {
      // No zone: the server's default (India) stands.
    }
  }, []);
  return null;
}
