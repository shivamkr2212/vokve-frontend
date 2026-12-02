'use client';

import { X } from 'lucide-react';
import { CLOSED_KEEP, CLOSED_STORAGE_KEY } from '@/lib/theme';
import { cx } from '@/lib/format';

/** Remembers a banner as closed, in this browser, and hides it now. */
export function rememberClosed(key: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(CLOSED_STORAGE_KEY) ?? '[]') as unknown;
    const list = Array.isArray(saved) ? saved.filter((item): item is string => typeof item === 'string' && item !== key) : [];
    list.push(key);
    localStorage.setItem(CLOSED_STORAGE_KEY, JSON.stringify(list.slice(-CLOSED_KEEP)));
  } catch {
    // Private mode or storage full: it is closed for this page view only.
  }
  const root = document.documentElement;
  const now = new Set((root.dataset.closed ?? '').split(' ').filter(Boolean));
  now.add(key);
  root.dataset.closed = [...now].join(' ');
}

/** Whether a banner was closed earlier, in this browser. */
export function wasClosed(key: string): boolean {
  return (document.documentElement.dataset.closed ?? '').split(' ').includes(key);
}

export function CloseBanner({ bannerKey, label, className }: { bannerKey: string; label: string; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => rememberClosed(bannerKey)}
      className={cx('grid size-8 shrink-0 place-items-center rounded-md opacity-75 transition-opacity hover:opacity-100', className)}
    >
      <X className="size-4" aria-hidden="true" />
    </button>
  );
}
