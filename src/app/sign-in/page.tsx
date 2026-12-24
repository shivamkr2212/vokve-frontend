import { Award, Footprints, ShieldCheck, ShoppingBag } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SignInForms } from '@/components/member/SignInForms';
import { StoreButtons } from '@/components/ui/StoreButtons';
import { getSiteConfig } from '@/lib/content';
import { safeNext } from '@/lib/member/paths';
import { getWebConfig } from '@/lib/member/public';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to your VOKVE account to see your steps, coins, orders and more.',
  robots: { index: false, follow: false },
};

const NOTICES: Record<string, string> = {
  expired: 'You were signed out — please sign in again.',
  'signed-out': 'You are signed out of this browser.',
};

async function Forms({ searchParams }: { searchParams: PageProps<'/sign-in'>['searchParams'] }) {
  const [query, config] = await Promise.all([searchParams, getWebConfig()]);
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const next = safeNext(one(query.next) ?? null);
  const notice = one(query.expired) ? NOTICES.expired : one(query['signed-out']) ? NOTICES['signed-out'] : null;
  return <SignInForms config={config} next={next} notice={notice} />;
}

const PERKS = [
  { icon: Footprints, text: 'Every week of steps, day by day' },
  { icon: Award, text: 'Challenges, achievements and your rank' },
  { icon: ShoppingBag, text: 'Shop with your coins — your cart is the app’s cart' },
  { icon: ShieldCheck, text: 'Your phones and browsers, and what is verified' },
];

export default async function SignInPage(props: PageProps<'/sign-in'>) {
  const site = await getSiteConfig();
  return (
    <section className="section">
      <div className="container-x grid items-start gap-10 lg:grid-cols-[1fr_minmax(0,28rem)] lg:gap-16">
        <div className="max-w-xl pt-2 lg:pt-8">
          <p className="section-label">Your VOKVE account</p>
          <h1 className="mt-3 text-[clamp(2rem,4.5vw,3rem)] leading-[1.05] font-medium tracking-tight text-ink">Your walk, on the big screen.</h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-2">
            Sign in with the same account as the app. What you do here — a food logged, an item in your cart, an order placed with coins — is in the app
            too.
          </p>
          <ul className="mt-8 space-y-3">
            {PERKS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-ink-2">
                <span className="icon-box [--size:2.25rem]">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                {text}
              </li>
            ))}
          </ul>
          <div className="mt-10 hidden lg:block">
            <p className="mb-3 text-sm text-ink-3">New to VOKVE? Make your account in the app.</p>
            <StoreButtons stores={site.stores} />
          </div>
        </div>
        <div className="card p-6 sm:p-8">
          <h2 className="mb-6 text-xl font-medium text-ink">Sign in</h2>
          <Suspense fallback={<div className="h-96 animate-pulse rounded-control bg-raised" aria-busy="true" />}>
            <Forms searchParams={props.searchParams} />
          </Suspense>
          <p className="mt-6 text-center text-[0.8125rem] leading-relaxed text-ink-3">
            No account yet? Download VOKVE and sign up in the app — then sign in here with the same details.
          </p>
          <div className="mt-4 flex justify-center lg:hidden">
            <StoreButtons stores={site.stores} />
          </div>
        </div>
      </div>
    </section>
  );
}
