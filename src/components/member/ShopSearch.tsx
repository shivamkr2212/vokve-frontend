'use client';

import { LoaderCircle, Search } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useTransition } from 'react';

/** Long enough that a word being typed is one search, short enough not to be waited for. */
const PAUSE_MS = 300;

/**
 * The shop's search box. The shelves follow the typing, a pause behind it,
 * so "bottle" asks the API once and not six times; Enter asks at once.
 *
 * It sits outside the shelves' own Suspense boundary: they are read again on
 * every search, and a box that was read again with them would lose what is
 * being typed. The address says what is searched for, so Back, a reload and a
 * shared link all work — and each pause replaces it rather than adding a step
 * to go back through.
 */
export function ShopSearch() {
  const router = useRouter();
  const q = useSearchParams().get('q') ?? '';
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);
  // "See everything", or Back: the box says what the shelves show. Never
  // under somebody's typing.
  useEffect(() => {
    if (input.current && document.activeElement !== input.current) input.current.value = q;
  }, [q]);

  const search = (typed: string) => {
    clearTimeout(timer.current);
    const word = typed.trim();
    // Read when it is used: a department may have been picked in the pause.
    const params = new URLSearchParams(window.location.search);
    if (word === (params.get('q') ?? '')) return;
    if (word) params.set('q', word);
    else params.delete('q');
    // A search looks in the whole department, from its first page.
    params.delete('category');
    params.delete('cursor');
    const query = params.toString();
    start(() => router.replace(`/account/shop${query ? `?${query}` : ''}`, { scroll: false }));
  };

  return (
    <form
      action="/account/shop"
      className="relative mb-4"
      role="search"
      onSubmit={event => {
        event.preventDefault();
        search(input.current?.value ?? '');
      }}
    >
      {pending ? (
        <LoaderCircle className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 animate-spin text-ink-3" aria-hidden="true" />
      ) : (
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
      )}
      <label htmlFor="shop-q" className="sr-only">Search the shop</label>
      <input
        ref={input}
        id="shop-q"
        name="q"
        type="search"
        defaultValue={q}
        maxLength={60}
        placeholder="Search tees, bottles, mats…"
        className="input pl-10"
        autoComplete="off"
        onChange={event => {
          const typed = event.target.value;
          clearTimeout(timer.current);
          // One letter matches half the shop: wait for the second.
          if (typed.trim().length !== 1) timer.current = setTimeout(() => search(typed), PAUSE_MS);
        }}
      />
    </form>
  );
}

/** The box before the page knows what was searched for: the same height, so nothing moves. */
export function ShopSearchPlaceholder() {
  return <div className="input mb-4" aria-hidden="true">&nbsp;</div>;
}
