/** Only paths inside the member area, so `?next=` can never send anybody off the site (no open redirect). */
export function safeNext(value: string | null | undefined): string {
  if (!value || !value.startsWith('/account') || value.startsWith('//') || value.includes('\\') || value.length > 512) return '/account';
  try {
    // A path that resolves somewhere other than this site is refused too.
    const url = new URL(value, 'https://vokve.invalid');
    if (url.origin !== 'https://vokve.invalid' || !url.pathname.startsWith('/account')) return '/account';
    return `${url.pathname}${url.search}`;
  } catch {
    return '/account';
  }
}
