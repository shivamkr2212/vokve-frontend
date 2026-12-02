'use client';

import { ArrowRight, CircleCheck, TriangleAlert } from 'lucide-react';
import { useActionState, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { joinWaitlist, type WaitlistState } from '@/app/coming-soon/actions';
import type { WaitlistCopy } from '@/lib/content/schemas';
import { cx } from '@/lib/format';

/**
 * "Notify me at launch" (RULES P22). The full form sits on /coming-soon;
 * the compact one — just the address and the button — on the home page.
 * Every word is the backend's; the parts that may carry links arrive
 * rendered from the server.
 */
export function WaitlistForm({
  copy,
  page,
  compact = false,
  consent,
  success,
  failure,
  limited,
  after,
}: {
  copy: Omit<WaitlistCopy, 'consent' | 'successBody' | 'errorBody' | 'rateLimitedBody'>;
  page: string;
  compact?: boolean;
  consent: ReactNode;
  success: ReactNode;
  failure: ReactNode;
  limited: ReactNode;
  /** Shown under the thank-you: the share button. */
  after?: ReactNode;
}) {
  const [state, send, sending] = useActionState<WaitlistState, FormData>(joinWaitlist, { status: 'idle' });
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState('');
  const drawnAt = useRef(0);
  const id = useId();
  useEffect(() => {
    drawnAt.current = Date.now();
  }, []);

  if (state.status === 'joined') {
    return (
      <div role="status" className="flex flex-col gap-4">
        <div className="flex gap-4">
          <span className="icon-box [--size:2.75rem]">
            <CircleCheck className="size-4.5 text-positive" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xl font-medium text-ink">{copy.successTitle}</p>
            <p className="mt-1 leading-relaxed text-ink-2">{success}</p>
          </div>
        </div>
        {after}
      </div>
    );
  }

  const fieldError = state.status === 'invalid' ? state : null;
  const submit = (form: FormData) => {
    form.set('startedAt', String(drawnAt.current));
    form.set('page', page);
    send(form);
  };

  return (
    <form action={submit} noValidate className="flex flex-col gap-4">
      {/* People never see this box; a bot fills it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {!compact && copy.nameLabel ? (
        <div>
          <label htmlFor={`${id}-name`} className="field-label">
            {copy.nameLabel}
          </label>
          <input
            id={`${id}-name`}
            name="name"
            className="input"
            autoComplete="name"
            maxLength={80}
            value={name}
            onChange={event => setName(event.target.value)}
            aria-invalid={fieldError?.field === 'name' || undefined}
          />
          {fieldError?.field === 'name' ? <p className="field-error">{fieldError.message}</p> : null}
        </div>
      ) : null}

      {!compact && copy.platformLabel ? (
        <fieldset>
          <legend className="field-label">{copy.platformLabel}</legend>
          <div className="flex gap-2">
            {(
              [
                ['android', copy.androidLabel],
                ['ios', copy.iosLabel],
              ] as const
            ).map(([value, label]) => (
              <label
                key={value}
                className={cx(
                  'flex h-11 flex-1 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-[0.9375rem] transition-colors',
                  platform === value ? 'bg-ink text-bg' : 'bg-surface text-ink-2 shadow-[inset_0_0_0_1px_var(--hairline)] hover:text-ink',
                )}
              >
                <input
                  type="radio"
                  name="platform"
                  value={value}
                  checked={platform === value}
                  onChange={() => setPlatform(value)}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <div>
        <label htmlFor={`${id}-email`} className={cx('field-label', compact && 'sr-only')}>
          {copy.emailLabel}
        </label>
        <div className={cx('flex gap-2', compact ? 'flex-col sm:flex-row' : 'flex-col')}>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            required
            inputMode="email"
            autoComplete="email"
            maxLength={160}
            placeholder={copy.emailPlaceholder ?? undefined}
            className="input"
            value={email}
            onChange={event => setEmail(event.target.value)}
            aria-invalid={fieldError?.field === 'email' || undefined}
          />
          <button type="submit" disabled={sending} className={cx('btn btn-primary shrink-0', !compact && 'btn-lg w-full')}>
            {sending ? copy.sendingLabel : copy.submitLabel}
            {sending ? null : <ArrowRight className="size-4" aria-hidden="true" />}
          </button>
        </div>
        {fieldError?.field === 'email' ? <p className="field-error">{fieldError.message}</p> : null}
      </div>

      {state.status === 'error' || state.status === 'limited' ? (
        <p role="alert" className="flex items-start gap-2 text-sm text-brand-ink">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{state.status === 'error' ? failure : limited}</span>
        </p>
      ) : null}

      {consent ? <p className="prose-legal text-[0.8125rem] leading-relaxed">{consent}</p> : null}
    </form>
  );
}
