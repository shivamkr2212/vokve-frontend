import { Globe, KeyRound, Link2, Monitor, Smartphone, UserRound } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { RemoveBrowserButton } from '@/components/member/forms';
import { Failed, PageSkeleton, PageTitle, Panel, Progress, Verified } from '@/components/member/ui';
import { cx, isSafeHref } from '@/lib/format';
import { ago, displayName, longDay, onDate } from '@/lib/member/format';
import { getAppRelease } from '@/lib/member/public';
import { memberRead, memberTry } from '@/lib/member/server';
import type { Me, Page, PhoneDevice, ProfileSummary, SignInMethods, WebSessionRow } from '@/lib/member/types';

export const metadata: Metadata = { title: 'Account & security' };

const PROVIDERS = { google: 'Google', apple: 'Apple', facebook: 'Facebook' } as const;
const METHODS: Record<string, string> = { password: 'Password', otp: 'One-time code', google: 'Google', apple: 'Apple', facebook: 'Facebook' };
const GOALS: Record<string, string> = { lose_weight: 'Lose weight', stay_active: 'Stay active', build_muscle: 'Build muscle', improve_endurance: 'Build endurance', gain_weight: 'Gain weight' };
const LEVELS: Record<string, string> = { sedentary: 'Mostly sitting', light: 'Lightly active', moderate: 'Moderately active', active: 'Active', very_active: 'Very active' };

const pretty = (value: string | null | undefined, map: Record<string, string> = {}) =>
  value ? (map[value] ?? value.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase())) : '—';

/** "1.3.0" < "1.10.0", as versions compare. */
function older(a: string, b: string): boolean {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d < 0;
  }
  return false;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
      <dt className="text-sm text-ink-3">{label}</dt>
      <dd className="flex flex-wrap items-center gap-2 text-right text-sm text-ink">{children}</dd>
    </div>
  );
}

async function Content() {
  const [me, profile, methods, devices, browsers, android, ios] = await Promise.all([
    memberRead<Me>('/me'),
    memberRead<ProfileSummary>('/me/profile'),
    memberTry<SignInMethods>('/me/sign-in-methods'),
    memberTry<Page<PhoneDevice>>('/me/devices'),
    memberTry<Page<WebSessionRow>>('/web/sessions'),
    getAppRelease('android'),
    getAppRelease('ios'),
  ]);
  const latest = { android: android?.latestVersion ?? null, ios: ios?.latestVersion ?? null };
  const store = { android: android?.storeUrl ?? null, ios: ios?.storeUrl ?? null };

  return (
    <>
      <PageTitle
        title="Account & security"
        lead="Your details as the app holds them. To change any of them, open the VOKVE app → Account — changes show here at once."
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title={<span className="inline-flex items-center gap-2"><UserRound className="size-4 text-ink-3" aria-hidden="true" />Your details</span>}>
          <dl className="divide-y divide-hairline">
            <Row label="Name">{me.name?.trim() || <span className="text-ink-3">Not added — {displayName(me)} for now</span>}</Row>
            <Row label="Email">
              <span className="break-all">{me.email || '—'}</span>
              {me.email ? <Verified ok={Boolean(me.emailVerifiedAt)} /> : null}
            </Row>
            <Row label="Phone">
              <span>{me.phone || '—'}</span>
              {me.phone ? <Verified ok={Boolean(me.phoneVerifiedAt)} /> : null}
            </Row>
            <Row label="Date of birth">{me.dateOfBirth ? longDay(me.dateOfBirth) : '—'}</Row>
            <Row label="Gender">{pretty(me.gender)}</Row>
            <Row label="Height · weight">
              {me.heightCm ? `${me.heightCm} cm` : '—'} · {me.weightKg ? `${me.weightKg} kg` : '—'}
            </Row>
            <Row label="Goal">{pretty(me.goal, GOALS)}</Row>
            <Row label="Activity level">{pretty(me.activityLevel, LEVELS)}</Row>
            <Row label="Member since">{onDate(profile.memberSince)}</Row>
          </dl>
          <div className="well mt-4 px-4 py-3">
            <div className="flex justify-between text-sm">
              <span className="text-ink-2">Profile complete</span>
              <span className="font-mono text-ink">{profile.completeness}%</span>
            </div>
            <div className="mt-2">
              <Progress value={profile.completeness / 100} label="Profile completeness" />
            </div>
          </div>
        </Panel>

        <Panel title={<span className="inline-flex items-center gap-2"><KeyRound className="size-4 text-ink-3" aria-hidden="true" />How you sign in</span>}>
          {methods.error ? (
            <Failed error={methods.error} what="sign-in methods" />
          ) : (
            <dl className="divide-y divide-hairline">
              <Row label="Password">{methods.data.password ? <Verified ok yes="Set" /> : <Verified ok={false} no="Not set" />}</Row>
              {methods.data.providers.map(p => (
                <Row key={p.provider} label={PROVIDERS[p.provider]}>
                  {p.linked ? (
                    <span className="chip text-positive">
                      <Link2 className="size-3.5" aria-hidden="true" />
                      Connected
                    </span>
                  ) : (
                    <span className="chip text-ink-3">Not connected</span>
                  )}
                </Row>
              ))}
            </dl>
          )}
          <p className="mt-4 text-[0.8125rem] leading-relaxed text-ink-3">
            Connect or remove Google, Apple or Facebook, change your password, email or phone in the app: Account → Security.
          </p>
        </Panel>
      </div>

      <Panel title={<span className="inline-flex items-center gap-2"><Smartphone className="size-4 text-ink-3" aria-hidden="true" />Phones with the app</span>} className="mt-4">
        {devices.error ? (
          <Failed error={devices.error} what="phones" />
        ) : devices.data.data.length === 0 ? (
          <p className="text-sm text-ink-2">No phone is signed in to the app right now.</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {devices.data.data.map(d => {
              const newest = latest[d.platform];
              const behind = d.appVersion && newest ? older(d.appVersion, newest) : false;
              return (
                <li key={d.id} className="well flex items-start gap-3 p-4">
                  <span className="icon-box">
                    <Smartphone className="size-4.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ink">{[d.brand, d.model].filter(Boolean).join(' ') || (d.platform === 'ios' ? 'iPhone' : 'Android phone')}</p>
                    <p className="text-[0.8125rem] text-ink-2">
                      {d.platform === 'ios' ? 'iOS' : 'Android'} {d.osVersion ?? ''} · App {d.appVersion ?? '—'}
                      {d.build ? ` (${d.build})` : ''}
                    </p>
                    <p className="text-xs text-ink-3">Last used {d.lastSeenAt ? ago(d.lastSeenAt) : '—'}</p>
                    {behind ? (
                      <p className="mt-1.5 text-[0.8125rem] text-pending">
                        Version {newest} is out.{' '}
                        {store[d.platform] && isSafeHref(store[d.platform]!) ? (
                          <a href={store[d.platform]!} className="underline underline-offset-2" target="_blank" rel="noopener noreferrer">
                            Update
                          </a>
                        ) : null}
                      </p>
                    ) : d.appVersion ? (
                      <p className="mt-1.5 text-[0.8125rem] text-positive">Up to date</p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-4 text-[0.8125rem] text-ink-3">To sign a phone out, use the app: Account → Security → Devices. Your steps stay safe.</p>
      </Panel>

      <Panel title={<span className="inline-flex items-center gap-2"><Monitor className="size-4 text-ink-3" aria-hidden="true" />Browsers signed in</span>} className="mt-4">
        {browsers.error ? (
          <Failed error={browsers.error} what="browsers" />
        ) : (
          <ul className="divide-y divide-hairline">
            {browsers.data.data.map(b => (
              <li key={b.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className={cx('icon-box [--size:2.25rem]', b.isCurrent && 'bg-ink text-bg')}>
                  <Globe className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink">
                    {b.label}
                    {b.isCurrent ? <span className="ml-2 chip">This browser</span> : null}
                  </p>
                  <p className="text-xs text-ink-3">
                    Signed in {onDate(b.signedInAt)} with {METHODS[b.method ?? ''] ?? 'VOKVE'} · last active {ago(b.lastSeenAt)}
                    {b.ip ? ` · ${b.ip}` : ''}
                  </p>
                </div>
                {b.isCurrent ? null : <RemoveBrowserButton sessionId={b.id} label={b.label} />}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-[0.8125rem] text-ink-3">
          A browser stays signed in for up to 30 days, and is signed out after a week unused. Changing your password signs every browser out.
        </p>
      </Panel>

      <Panel title="The VOKVE app" className="mt-4">
        <dl className="grid gap-3 sm:grid-cols-2">
          {(['android', 'ios'] as const).map(p => (
            <div key={p} className="well flex items-center justify-between gap-3 px-4 py-3">
              <div>
                <dt className="text-sm text-ink-3">{p === 'ios' ? 'iPhone' : 'Android'}</dt>
                <dd className="font-mono text-ink">{latest[p] ? `Version ${latest[p]}` : 'Coming soon'}</dd>
              </div>
              {store[p] && isSafeHref(store[p]!) ? (
                <a href={store[p]!} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                  Store
                </a>
              ) : null}
            </div>
          ))}
        </dl>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <Link href="/legal" className="text-ink-2 underline-offset-4 hover:text-ink hover:underline">Privacy & terms</Link>
          <Link href="/delete-account" className="text-ink-2 underline-offset-4 hover:text-ink hover:underline">Deleting your account</Link>
          <Link href="/account/support" className="text-ink-2 underline-offset-4 hover:text-ink hover:underline">Help & support</Link>
        </div>
      </Panel>
    </>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  );
}
