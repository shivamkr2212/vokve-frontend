'use server';

import { randomUUID } from 'node:crypto';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { ApiFailure } from '@/lib/member/api';
import { endMemberSession, memberCall } from '@/lib/member/server';
import type { Address, Cart, CheckoutResult, Quote } from '@/lib/member/types';

/**
 * Everything the member area writes (RULES WB2): each one an API call the
 * API itself allows a website session to make, and each one picked up by
 * the app from the server — the API tells the member's phones to re-read it
 * (RULES WB3). Every action re-reads the session (`memberCall`) rather than
 * trusting the page it came from, and every input is held to a schema
 * before it is sent anywhere.
 */

export type ActionState = { ok: boolean; message: string | null; code?: string | null };

const OK: ActionState = { ok: true, message: null };

function failed(error: unknown): ActionState {
  if (error instanceof ApiFailure) {
    const friendly: Record<string, string> = {
      WEB_NOT_ALLOWED: 'This can only be done in the VOKVE app.',
      NETWORK: 'We could not reach VOKVE just now. Please try again.',
      PHONE_NOT_VERIFIED: 'Verify your phone number in the VOKVE app (Account → Security) to redeem rewards.',
      EMAIL_NOT_VERIFIED: 'Verify your email in the VOKVE app (Account → Security) to redeem rewards.',
      STEP_UP_REQUIRED: 'For your safety, please place this order in the VOKVE app — it will ask you to confirm it is you.',
      MAINTENANCE: 'VOKVE is down for a short update. Please try again in a little while.',
    };
    return { ok: false, message: friendly[error.code] ?? error.message, code: error.code };
  }
  // A redirect (session over) must reach Next; anything else is a bug worth seeing in the logs.
  throw error;
}

const id = z.string().trim().min(1).max(64).regex(/^[\w-]+$/);
const optionalChoice = z.string().trim().max(24).optional().transform(v => (v ? v : null));

// ─── Basket ────────────────────────────────────────────────────────────────

const lineSchema = z.object({
  itemId: id,
  quantity: z.coerce.number().int().min(0).max(10),
  size: optionalChoice,
  color: optionalChoice,
});

/** Sets a line's quantity (0 removes it) — the app's stepper, on the website. */
export async function setCartLine(_previous: ActionState, form: FormData): Promise<ActionState> {
  const parsed = lineSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: 'Pick a size and colour, then try again.' };
  const { itemId, quantity, size, color } = parsed.data;
  try {
    if (quantity === 0) {
      await memberCall<Cart>(`/cart/lines/${encodeURIComponent(itemId)}`, { method: 'DELETE', query: { size, color } });
    } else {
      await memberCall<Cart>('/cart/lines', { method: 'PUT', body: { itemId, quantity, size, color } });
    }
  } catch (error) {
    return failed(error);
  }
  refresh();
  return OK;
}

/** "Add to cart" from a product page: one more of the chosen line. */
export async function addToCart(_previous: ActionState, form: FormData): Promise<ActionState> {
  const parsed = lineSchema.omit({ quantity: true }).extend({ quantity: z.coerce.number().int().min(1).max(10).default(1) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: 'Pick a size and colour, then try again.' };
  const { itemId, quantity, size, color } = parsed.data;
  try {
    const cart = await memberCall<Cart>('/cart');
    const existing = cart.lines.find(l => l.item.id === itemId && (l.size ?? null) === size && (l.color ?? null) === color);
    await memberCall<Cart>('/cart/lines', { method: 'PUT', body: { itemId, quantity: Math.min(10, (existing?.quantity ?? 0) + quantity), size, color } });
  } catch (error) {
    return failed(error);
  }
  refresh();
  return { ok: true, message: 'Added to your cart — it is in the app too.' };
}

/** "Buy now": the item into the basket, then straight to the checkout. */
export async function buyNow(previous: ActionState, form: FormData): Promise<ActionState> {
  const added = await addToCart(previous, form);
  if (!added.ok) return added;
  redirect('/account/cart');
}

// ─── Wishlist ──────────────────────────────────────────────────────────────

export async function toggleWishlist(_previous: ActionState, form: FormData): Promise<ActionState> {
  const parsed = z.object({ itemId: id, saved: z.enum(['0', '1']) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: 'That could not be saved.' };
  try {
    await memberCall(`/wishlist/${encodeURIComponent(parsed.data.itemId)}`, { method: parsed.data.saved === '1' ? 'DELETE' : 'PUT' });
  } catch (error) {
    return failed(error);
  }
  refresh();
  return OK;
}

// ─── Checkout ──────────────────────────────────────────────────────────────

const addressSchema = z.object({
  label: z.string().trim().min(1).max(30).default('Home'),
  name: z.string().trim().min(1, 'Enter the name to deliver to').max(80),
  // E.164 for the courier; a bare 10-digit Indian number gets its +91.
  phone: z
    .string()
    .trim()
    .transform(v => v.replace(/[\s-]/g, ''))
    .transform(v => (/^[6-9]\d{9}$/.test(v) ? `+91${v}` : v))
    .pipe(z.string().regex(/^\+[1-9]\d{7,14}$/, 'Enter a phone number with its country code')),
  line1: z.string().trim().min(1, 'Enter the address').max(120),
  line2: z.string().trim().max(120).default(''),
  city: z.string().trim().min(1, 'Enter the city').max(60),
  state: z.string().trim().min(1, 'Enter the state').max(60),
  postalCode: z.string().trim().regex(/^\d{6}$/, 'Enter a 6-digit PIN code'),
});

export async function addAddress(_previous: ActionState, form: FormData): Promise<ActionState> {
  const parsed = addressSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Check the address and try again.' };
  try {
    await memberCall<Address>('/me/addresses', { method: 'POST', body: { ...parsed.data, country: 'IN' } });
  } catch (error) {
    return failed(error);
  }
  refresh();
  return { ok: true, message: 'Address saved — you will find it in the app too.' };
}

/**
 * Places the basket as an order paid in coins (RULES WB2). The idempotency
 * key comes from the page, made when it was drawn, so a double click or a
 * retry after a lost answer is the same order — never two (RULES R2).
 * An order the coins do not fully pay is not placed here: there is no
 * payment page on the website, so the member finishes it in the app.
 */
export async function placeOrder(_previous: ActionState, form: FormData): Promise<ActionState> {
  const parsed = z.object({ addressId: id, attempt: z.uuid() }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: 'Choose where to deliver it.' };
  let orderId: string;
  try {
    const cart = await memberCall<Cart>('/cart');
    if (cart.lines.length === 0) return { ok: false, message: 'Your cart is empty.' };
    const lines = cart.lines.map(l => ({ itemId: l.item.id, quantity: l.quantity, size: l.size, color: l.color }));
    const quote = await memberCall<Quote>('/checkout/quote', { method: 'POST', body: { lines, coins: 'max' } });
    if (quote.coinsShort > 0) {
      return { ok: false, message: `You need ${quote.coinsShort} more coins for this order. Keep walking — they add up!`, code: 'COINS_SHORT' };
    }
    const coins = quote.coinsMax;
    if (quote.total - coins * quote.coinValuePaise > 0 || !quote.paymentMethods.includes('coins')) {
      return { ok: false, message: 'Part of this order is paid with money. Please place it in the VOKVE app.', code: 'NEEDS_PAYMENT' };
    }
    const result = await memberCall<CheckoutResult>('/checkout', {
      method: 'POST',
      body: { fromCart: true, addressId: parsed.data.addressId, coins, paymentMethod: 'coins' },
      idempotencyKey: `web:${parsed.data.attempt}`,
    });
    orderId = result.order.id;
  } catch (error) {
    return failed(error);
  }
  redirect(`/account/orders/${encodeURIComponent(orderId)}?placed=1`);
}

// ─── Food and water ────────────────────────────────────────────────────────

const grams = z.coerce.number().min(0).max(1000);

const foodSchema = z.object({
  slot: z.enum(['breakfast', 'lunch', 'snack', 'dinner']),
  name: z.string().trim().min(1).max(120),
  portion: z.string().trim().max(80).default(''),
  calories: z.coerce.number().min(0).max(5000),
  proteinG: grams.default(0),
  carbsG: grams.default(0),
  fatsG: grams.default(0),
  fiberG: grams.default(0),
  servings: z.coerce.number().min(0.25).max(10).default(1),
});

/** Logs a food to a meal; the app's Nutrition screen shows it on its next read (RULES WB3). */
export async function logFood(_previous: ActionState, form: FormData): Promise<ActionState> {
  const parsed = foodSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Check the food and try again.' };
  const f = parsed.data;
  const times = (n: number) => Math.round(n * f.servings * 10) / 10;
  try {
    await memberCall('/nutrition/entries', {
      method: 'POST',
      idempotencyKey: `web:food:${randomUUID()}`,
      body: {
        entries: [{
          id: `web-${randomUUID()}`,
          slot: f.slot,
          name: f.name,
          portion: f.servings === 1 ? f.portion : `${f.servings} × ${f.portion}`.slice(0, 80),
          calories: times(f.calories),
          proteinG: times(f.proteinG),
          carbsG: times(f.carbsG),
          fatsG: times(f.fatsG),
          fiberG: times(f.fiberG),
          loggedAt: new Date().toISOString(),
        }],
      },
    });
  } catch (error) {
    return failed(error);
  }
  refresh();
  return { ok: true, message: `${f.name} added to ${f.slot}.` };
}

export async function deleteFood(_previous: ActionState, form: FormData): Promise<ActionState> {
  const parsed = z.object({ entryId: z.string().trim().min(1).max(64) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: 'That could not be removed.' };
  try {
    await memberCall(`/nutrition/entries/${encodeURIComponent(parsed.data.entryId)}`, { method: 'DELETE' });
  } catch (error) {
    return failed(error);
  }
  refresh();
  return OK;
}

export async function logWater(_previous: ActionState, form: FormData): Promise<ActionState> {
  const parsed = z.object({ ml: z.coerce.number().int().min(50).max(1000) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: 'Choose how much you drank.' };
  try {
    await memberCall('/hydration/entries', {
      method: 'POST',
      idempotencyKey: `web:water:${randomUUID()}`,
      body: { id: `web-${randomUUID()}`, ml: parsed.data.ml, at: new Date().toISOString() },
    });
  } catch (error) {
    return failed(error);
  }
  refresh();
  return { ok: true, message: `${parsed.data.ml} ml added.` };
}

// ─── Notifications ─────────────────────────────────────────────────────────

export async function markAllNotificationsRead(): Promise<ActionState> {
  try {
    await memberCall('/notifications/read-all', { method: 'POST' });
  } catch (error) {
    return failed(error);
  }
  refresh();
  return OK;
}

export async function markNotificationRead(_previous: ActionState, form: FormData): Promise<ActionState> {
  const parsed = z.object({ notificationId: id }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: null };
  try {
    await memberCall(`/notifications/${encodeURIComponent(parsed.data.notificationId)}/read`, { method: 'POST' });
  } catch (error) {
    return failed(error);
  }
  refresh();
  return OK;
}

// ─── Sessions ──────────────────────────────────────────────────────────────

/** Signs another browser out of this account. Phones are removed in the app, where their steps are. */
export async function removeBrowser(_previous: ActionState, form: FormData): Promise<ActionState> {
  const parsed = z.object({ sessionId: z.string().regex(/^web_[\w-]{8,64}$/) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: 'That session could not be found.' };
  try {
    await memberCall(`/web/sessions/${encodeURIComponent(parsed.data.sessionId)}`, { method: 'DELETE' });
  } catch (error) {
    return failed(error);
  }
  refresh();
  return { ok: true, message: 'That browser is signed out.' };
}

export async function signOut(): Promise<void> {
  await endMemberSession();
  redirect('/sign-in?signed-out=1');
}
