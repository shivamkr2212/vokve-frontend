'use client';

import { ArrowRight, X } from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/components/ui/Icon';
import { SmartLink } from '@/components/ui/SmartLink';
import type { Banner } from '@/lib/content/schemas';
import { cx } from '@/lib/format';
import { rememberClosed, wasClosed } from './CloseBanner';

/**
 * A small card in the corner, a few seconds after the page opens — never
 * on top of what the visitor came for, never twice once closed. Following
 * its link counts as closing it too: whoever tapped it has seen it.
 */
export function Popup({ banner, close, className, style }: { banner: Banner; close: string; className: string; style?: CSSProperties }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (wasClosed(banner.key)) return;
    const timer = window.setTimeout(() => setOpen(true), banner.delaySeconds * 1000);
    return () => window.clearTimeout(timer);
  }, [banner.key, banner.delaySeconds]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismiss();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  function dismiss() {
    setOpen(false);
    if (banner.dismissible) rememberClosed(banner.key);
  }

  if (!open) return null;
  // Into <body>, so it floats above the page's layers wherever it is rendered from.
  return createPortal(
    <aside
      aria-label={banner.badge ?? banner.title}
      className={cx(
        'popup-enter no-print fixed right-4 bottom-4 left-4 z-40 overflow-hidden rounded-[var(--radius-card)] shadow-float sm:left-auto sm:w-[22rem]',
        className,
      )}
      style={style}
    >
      {banner.image ? (
        // eslint-disable-next-line @next/next/no-img-element -- pictures come from the panel's image library
        <img src={banner.image} alt="" className="h-36 w-full object-cover" />
      ) : null}
      <div className="p-5">
        <div className="flex items-start gap-3 pr-8">
          {banner.icon && !banner.image ? <Icon name={banner.icon} className="mt-0.5 size-4.5 shrink-0 opacity-85" /> : null}
          <div>
            {banner.badge ? <p className="text-sm font-medium opacity-85">{banner.badge}</p> : null}
            <p className="text-[1.0625rem] leading-snug font-medium">{banner.title}</p>
          </div>
        </div>
        {banner.text ? <p className="mt-2 text-sm leading-relaxed opacity-85">{banner.text}</p> : null}
        {banner.link ? (
          <SmartLink href={banner.link.href} onClick={dismiss} className="banner-button mt-4">
            {banner.link.label}
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </SmartLink>
        ) : null}
      </div>
      <button
        type="button"
        aria-label={close}
        onClick={dismiss}
        className="absolute top-2.5 right-2.5 grid size-8 place-items-center rounded-md opacity-75 transition-opacity hover:opacity-100"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </aside>,
    document.body,
  );
}
