'use client';

import { Check, Share2 } from 'lucide-react';
import { useState } from 'react';
import { cx } from '@/lib/format';

function WhatsAppGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35zM12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.57.94.95-3.48-.22-.36a9.38 9.38 0 0 1-1.44-5.01c0-5.19 4.23-9.42 9.43-9.42a9.37 9.37 0 0 1 6.67 2.77 9.36 9.36 0 0 1 2.75 6.66c0 5.2-4.23 9.42-9.42 9.42zm8.02-17.44A11.27 11.27 0 0 0 12.05.75C5.8.75.72 5.83.71 12.08c0 2 .52 3.95 1.52 5.66L.62 23.25l5.65-1.48a11.3 11.3 0 0 0 5.4 1.38h.01c6.25 0 11.33-5.08 11.34-11.33a11.26 11.26 0 0 0-3.32-8.02z" />
    </svg>
  );
}

/**
 * "Walk with a friend": WhatsApp, where most of our visitors would send it,
 * and the phone's own share sheet (or a copied link where there is none).
 */
export function ShareButton({ url, message, label, copiedLabel, className }: { url: string; message: string; label: string; copiedLabel: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${message} ${url}`)}`;

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ text: message, url });
        return;
      } catch {
        // Closed the sheet, or it failed: fall through to copying.
      }
    }
    try {
      await navigator.clipboard.writeText(`${message} ${url}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // No clipboard either: WhatsApp beside it still works.
    }
  };

  return (
    <div className={cx('flex flex-wrap gap-2', className)}>
      <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
        <WhatsAppGlyph className="size-4 text-[#1a9e4b]" />
        WhatsApp
      </a>
      <button type="button" onClick={share} className="btn btn-secondary">
        {copied ? <Check className="size-4 text-positive" aria-hidden="true" /> : <Share2 className="size-4" aria-hidden="true" />}
        <span aria-live="polite">{copied ? copiedLabel : label}</span>
      </button>
    </div>
  );
}
