/**
 * The member area's figures, in one locale and one zone (IST, where VOKVE's
 * members are), so the server and the browser always print the same string.
 */
const ZONE = 'Asia/Kolkata';

const whole = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const coinFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
// Three figures, so 9,985 reads 9.99K and not 10K — a goal of 10,000 it never reached.
const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumSignificantDigits: 3 });
const dayMonth = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: ZONE });
const dayMonthYear = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: ZONE });
const weekday = new Intl.DateTimeFormat('en-IN', { weekday: 'short', timeZone: ZONE });
const dateTime = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: ZONE });

export const steps = (n: number) => whole.format(Math.round(n));
export const coins = (n: number) => coinFormat.format(n);
export const compactNumber = (n: number) => compact.format(n);
export const km = (n: number) => `${coinFormat.format(Math.round(n * 10) / 10)} km`;

/** A calendar day the API names as `YYYY-MM-DD` — read as noon UTC so no zone moves it a day. */
const fromDay = (day: string) => new Date(`${day}T12:00:00Z`);

export const shortDay = (day: string) => dayMonth.format(fromDay(day));
export const weekdayOf = (day: string) => weekday.format(fromDay(day));
export const longDay = (day: string) => dayMonthYear.format(fromDay(day));
export const when = (iso: string) => dateTime.format(new Date(iso));
export const onDate = (iso: string) => dayMonthYear.format(new Date(iso));

export function weekLabel(start: string, end: string): string {
  return `${shortDay(start)} – ${shortDay(end)}`;
}

/** "3 min ago", "yesterday", or the date — for a feed. */
export function ago(iso: string, now = Date.now()): string {
  const seconds = Math.round((now - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  return onDate(iso);
}

/** Today in IST as `YYYY-MM-DD`. */
export function todayIst(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(now);
}

export function addDays(day: string, delta: number): string {
  const d = fromDay(day);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** Rupees from paise, for the rare money figure. */
export const rupees = (paise: number) => `₹${whole.format(Math.round(paise / 100))}`;

export const isDay = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

/** What a member is called here: their name, else the start of their email. */
export function displayName(me: { name?: string | null; email?: string | null }): string {
  const name = me.name?.trim();
  if (name) return name;
  const local = me.email?.split('@')[0] ?? '';
  return local ? local.replace(/[._-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : 'VOKVE member';
}

/** The Monday of the week a day falls in — weeks here run Monday to Sunday, as the app's do. */
export function mondayOf(day: string): string {
  const dow = fromDay(day).getUTCDay();
  return addDays(day, -((dow + 6) % 7));
}

export const monthLabel = (day: string) => new Intl.DateTimeFormat('en-IN', { month: 'short', timeZone: 'UTC' }).format(fromDay(day));
export const monthYearLabel = (day: string) => new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(fromDay(day));
