'use client';

import { ArrowLeft, Eye, EyeOff, KeyRound, LoaderCircle, Mail } from 'lucide-react';
import { useActionState, useCallback, useEffect, useState } from 'react';
import { resetPassword, sendCode, signInWithCode, signInWithPassword, type SignInState } from '@/app/sign-in/actions';
import { cx } from '@/lib/format';
import type { WebConfig } from '@/lib/member/public';
import { SocialButtons } from './SocialButtons';

const IDLE: SignInState = { ok: true, message: null };

type Mode = 'password' | 'code' | 'reset';

function Message({ state }: { state: SignInState }) {
  if (!state.message) return null;
  return (
    <p
      className={cx('rounded-control px-3.5 py-2.5 text-sm leading-relaxed', state.ok ? 'bg-raised text-ink-2' : 'bg-brand/8 text-brand-ink')}
      role={state.ok ? 'status' : 'alert'}
    >
      {state.message}
    </p>
  );
}

function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button className="btn btn-primary btn-lg w-full disabled:opacity-60" disabled={pending}>
      {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

function Identifier({ defaultValue }: { defaultValue?: string }) {
  return (
    <label className="block">
      <span className="field-label">Email or phone number</span>
      <input
        name="identifier"
        className="input mt-1.5"
        type="text"
        inputMode="email"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
        maxLength={254}
        defaultValue={defaultValue}
        placeholder="you@example.com or 98765 43210"
      />
    </label>
  );
}

function PasswordField({ name = 'password', label = 'Password', autoComplete = 'current-password' }: { name?: string; label?: string; autoComplete?: string }) {
  const [shown, setShown] = useState(false);
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <span className="relative mt-1.5 block">
        <input name={name} className="input pr-11" type={shown ? 'text' : 'password'} autoComplete={autoComplete} required maxLength={256} minLength={autoComplete === 'new-password' ? 8 : 1} />
        <button
          type="button"
          className="absolute inset-y-0 right-0 grid w-11 place-items-center text-ink-3 hover:text-ink"
          onClick={() => setShown(v => !v)}
          aria-label={shown ? 'Hide password' : 'Show password'}
        >
          {shown ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
        </button>
      </span>
    </label>
  );
}

function CodeField({ length }: { length: number }) {
  return (
    <label className="block">
      <span className="field-label">The {length}-digit code</span>
      <input
        name="code"
        className="input mt-1.5 font-mono text-lg tracking-[0.4em]"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern={`[0-9]{${length}}`}
        maxLength={length}
        required
        autoFocus
      />
    </label>
  );
}

/** "Send a new code" waits out the API's resend pause — it refuses an early one anyway. */
function ResendLater({ seconds, onRestart }: { seconds: number; onRestart: () => void }) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const timer = setInterval(() => setLeft(v => Math.max(0, v - 1)), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <p className="text-center text-sm text-ink-3">
      {left > 0 ? (
        <span>No code? You can ask for a new one in {left} s.</span>
      ) : (
        <button type="button" className="underline-offset-4 hover:text-ink hover:underline" onClick={onRestart}>
          Send a new code, or use a different email or phone
        </button>
      )}
    </p>
  );
}

function PasswordSignIn({ next, onForgot }: { next: string; onForgot: () => void }) {
  const [state, action, pending] = useActionState(signInWithPassword, IDLE);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <Identifier />
      <PasswordField />
      <div className="flex justify-end">
        <button type="button" className="text-sm text-ink-2 underline-offset-4 hover:text-ink hover:underline" onClick={onForgot}>
          Forgot password?
        </button>
      </div>
      <Message state={state} />
      <Submit pending={pending}>Sign in</Submit>
    </form>
  );
}

function CodeSignIn({ next, onRestart }: { next: string; onRestart: () => void }) {
  const [sent, send, sending] = useActionState(sendCode, IDLE);
  const [state, verify, verifying] = useActionState(signInWithCode, IDLE);

  if (!sent.challenge) {
    return (
      <form action={send} className="space-y-4">
        <input type="hidden" name="purpose" value="login" />
        <Identifier />
        <p className="text-[0.8125rem] text-ink-3">We will send a code by email or SMS — no password needed.</p>
        <Message state={sent} />
        <Submit pending={sending}>Send me a code</Submit>
      </form>
    );
  }
  return (
    <div className="space-y-4">
      <form action={verify} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="verificationId" value={sent.challenge.verificationId} />
        <Message state={state.message ? state : sent} />
        {sent.devCode ? <p className="font-mono text-xs text-ink-3">Development code: {sent.devCode}</p> : null}
        <CodeField length={sent.challenge.codeLength} />
        <Submit pending={verifying}>Sign in</Submit>
      </form>
      <ResendLater key={sent.challenge.verificationId} seconds={sent.challenge.resendInSeconds} onRestart={onRestart} />
    </div>
  );
}

function ResetPassword({ onDone }: { onDone: () => void }) {
  const [sent, send, sending] = useActionState(sendCode, IDLE);
  const [state, reset, resetting] = useActionState(resetPassword, IDLE);
  return (
    <div className="space-y-4">
      <button type="button" className="inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink" onClick={onDone}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to sign in
      </button>
      <h2 className="text-lg font-medium text-ink">Set a new password</h2>
      {state.done ? (
        <>
          <Message state={state} />
          <button type="button" className="btn btn-primary btn-lg w-full" onClick={onDone}>
            Sign in
          </button>
        </>
      ) : sent.challenge ? (
        <form action={reset} className="space-y-4">
          <Message state={state.message ? state : sent} />
          {sent.devCode ? <p className="font-mono text-xs text-ink-3">Development code: {sent.devCode}</p> : null}
          <input type="hidden" name="verificationId" value={sent.challenge.verificationId} />
          <CodeField length={sent.challenge.codeLength} />
          <PasswordField label="New password" autoComplete="new-password" />
          <p className="text-[0.8125rem] text-ink-3">At least 8 characters. Every phone and browser signed in to your account will be signed out.</p>
          <Submit pending={resetting}>Change password</Submit>
        </form>
      ) : (
        <form action={send} className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-2">We will send a code to your email or phone. If there is no account for it, nothing is sent.</p>
          <input type="hidden" name="purpose" value="reset_password" />
          <Identifier />
          <Message state={sent} />
          <Submit pending={sending}>Send the code</Submit>
        </form>
      )}
    </div>
  );
}

export function SignInForms({ config, next, notice }: { config: WebConfig; next: string; notice: string | null }) {
  const [mode, setMode] = useState<Mode>('password');
  const [round, setRound] = useState(0);
  const [social, setSocial] = useState<SignInState>(IDLE);
  const onSocial = useCallback((state: SignInState) => setSocial(state), []);
  const go = (to: Mode) => {
    setRound(v => v + 1);
    setMode(to);
  };

  if (!config.enabled) {
    return <Message state={{ ok: true, message: 'Signing in on the website is paused for a moment. Your account is safe, and the VOKVE app works as always.' }} />;
  }

  if (mode === 'reset') {
    return <ResetPassword key={round} onDone={() => go('password')} />;
  }

  return (
    <div className="space-y-6">
      {notice ? <Message state={{ ok: true, message: notice }} /> : null}
      <div className="grid grid-cols-2 gap-1 rounded-control bg-raised p-1" role="tablist" aria-label="How to sign in">
        {(
          [
            ['password', 'Password', KeyRound],
            ['code', 'One-time code', Mail],
          ] as const
        ).map(([value, label, Icon]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mode === value}
            onClick={() => go(value)}
            className={cx(
              'flex h-9 items-center justify-center gap-2 rounded-[calc(var(--radius-control)-2px)] text-sm font-medium transition-colors',
              mode === value ? 'bg-surface text-ink shadow-sm' : 'text-ink-2 hover:text-ink',
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
      {mode === 'password' ? (
        <PasswordSignIn key={round} next={next} onForgot={() => go('reset')} />
      ) : (
        <CodeSignIn key={round} next={next} onRestart={() => go('code')} />
      )}
      {config.google || config.apple || config.facebook ? (
        <>
          <div className="flex items-center gap-3 text-[0.8125rem] text-ink-3" aria-hidden="true">
            <span className="h-px flex-1 bg-hairline" />
            or
            <span className="h-px flex-1 bg-hairline" />
          </div>
          <SocialButtons config={config} next={next} onResult={onSocial} />
          <Message state={social} />
        </>
      ) : null}
    </div>
  );
}
