import type { z } from 'zod';
import type { comingSoonPageSchema, seasonalSchema } from '@/lib/content/schemas';

/**
 * MOCK — stands in for `GET /site/seasonal`: no festive look, and the launch
 * strip the backend ships with. To see a look while working on the design,
 * set `festive` to e.g. `{ festival: 'holi', greeting: 'Happy Holi!', link:
 * null, strength: 'lively', where: 'everywhere' }`.
 */
export const seasonal = {
  festive: null,
  banners: [
    {
      key: 'app-coming-soon-mock',
      placement: 'bar',
      style: 'dark',
      badge: 'Coming soon',
      title: 'The VOKVE app is almost here — be the first to know',
      text: null,
      link: { label: 'Join the waitlist', href: '/coming-soon#waitlist' },
      image: null,
      icon: 'rocket',
      countdownTo: null,
      dismissible: true,
      homeOnly: false,
      delaySeconds: 4,
    },
  ],
  words: { days: 'days', hours: 'hrs', minutes: 'min', seconds: 'sec', close: 'Close' },
  nextChangeAt: null,
} satisfies z.input<typeof seasonalSchema>;

/** MOCK — stands in for `GET /site/pages/coming-soon`; a snapshot of the backend's shipped copy. */
export const comingSoonPage = {
  seo: {
    title: 'The VOKVE app is coming soon',
    description:
      'VOKVE pays you coins for the steps you already walk. Join the waitlist to hear the day it is out on Google Play and the App Store, and see what is in it.',
  },
  hero: {
    eyebrow: 'Coming soon',
    title: 'Your walk is about to start paying you back',
    highlight: 'paying you back',
    subtitle:
      'VOKVE is getting ready for its first day on Google Play and the App Store. Leave your email and we will write once — the day you can download it.',
  },
  launch: {
    date: null,
    at: null,
    launched: false,
    note: 'Android first, iPhone soon after.',
    launchedText: 'It’s here — VOKVE is out now.',
    words: { days: 'days', hours: 'hours', minutes: 'minutes', seconds: 'seconds' },
  },
  waitlist: {
    title: 'Be the first to know',
    subtitle: 'One email on launch day. No newsletters, no spam.',
    emailLabel: 'Email',
    emailPlaceholder: 'you@example.com',
    nameLabel: 'Name (optional)',
    platformLabel: 'Your phone',
    androidLabel: 'Android',
    iosLabel: 'iPhone',
    submitLabel: 'Notify me',
    sendingLabel: 'Adding you…',
    successTitle: 'You’re on the list',
    successBody: 'We will write to you the day VOKVE is out. Until then, keep walking — every step will count.',
    errorBody: 'That did not go through. Please try again in a minute, or write to {{email}}.',
    rateLimitedBody: 'That is a lot of tries from here. Please try again a little later.',
    consent: 'We use your email only to tell you about the launch. See our [Privacy Policy](/privacy).',
    countText: '{count} people are already waiting',
    countMinimum: 50,
    count: null,
  },
  features: {
    eyebrow: 'What’s coming',
    title: 'Everything in the app on day one — and what follows',
    subtitle: 'Built, tested, and lined up for launch.',
    items: [
      { icon: 'footprints', title: 'Coins for verified steps', body: 'Your phone already counts your steps. VOKVE checks each day is real walking and pays you coins for it.', status: 'ready', eta: 'At launch' },
      { icon: 'trophy', title: 'Challenges and leaderboards', body: 'Daily, weekly and monthly challenges, each with its own coin reward, and a weekly board to climb.', status: 'ready', eta: 'At launch' },
      { icon: 'shopping-bag', title: 'A shop paid in coins', body: 'Spend what you earn on real products, delivered to your door.', status: 'ready', eta: 'At launch' },
      { icon: 'salad', title: 'Meals, water and diet plans', body: 'Log what you eat and drink, and follow a plan built around your day.', status: 'ready', eta: 'At launch' },
      { icon: 'smartphone', title: 'VOKVE for iPhone', body: 'The same app on iPhone, counting through Apple Health.', status: 'testing', eta: 'Soon after launch' },
      { icon: 'wallet', title: 'Pay with UPI and cards', body: 'Top up a coin order with rupees when you are a few coins short.', status: 'planned', eta: null },
    ],
  },
  statusWords: { planned: 'Planned', building: 'Being built', testing: 'In testing', ready: 'Ready' },
  share: {
    title: 'Walk with a friend',
    body: 'Tell someone who walks every day — they should be paid for it too.',
    message: 'VOKVE pays you coins for the steps you already walk. It’s coming soon — join the waitlist:',
    buttonLabel: 'Share',
    copiedLabel: 'Link copied',
  },
  home: {
    eyebrow: 'Coming soon',
    title: 'The app is almost here',
    subtitle: 'Leave your email and hear the day VOKVE is out — and see what is in it.',
    items: 3,
    cta: { label: 'See what’s coming', href: '/coming-soon' },
  },
} satisfies z.input<typeof comingSoonPageSchema>;
