/**
 * What the member area reads from the API, narrowed to the fields it draws.
 * The API's own contract is `vokve-backend/src/contracts/models.ts`; these
 * mirror it (D-151) and only ever drop fields, never rename them.
 */

export type Page<T> = { data: T[]; nextCursor: string | null };

export interface Me {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  phone: string | null;
  dateOfBirth: string | null;
  gender: 'male' | 'female' | 'other' | null;
  heightCm: number | null;
  weightKg: number | null;
  goal: string;
  activityLevel: string;
  units: 'metric' | 'imperial';
  createdAt: string | null;
  country: string | null;
  phoneVerifiedAt: string | null;
  emailVerifiedAt: string | null;
  trustTier: string;
  emailForwardingOff: boolean;
}

export interface ProfileBadge {
  id: string;
  label: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt: string | null;
  progress: number;
  value: number;
  goal: number;
}

export interface ProfileSummary {
  level: number;
  tierTitle: string;
  levelProgress: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  memberSince: string;
  rank: number | null;
  totalMembers: number;
  stats: {
    coins: number;
    lifetimeCoins: number;
    currentStreak: number;
    longestStreak: number;
    totalSteps: number;
    activeDays: number;
    totalWorkouts: number;
    totalWorkoutMinutes: number;
    orders: number;
    referrals: number;
  };
  badges: ProfileBadge[];
  completeness: number;
}

export interface SignInMethods {
  password: boolean;
  providers: { provider: 'google' | 'apple' | 'facebook'; linked: boolean }[];
}

export interface PhoneDevice {
  id: string;
  platform: 'ios' | 'android';
  model: string | null;
  brand: string | null;
  osVersion: string | null;
  appVersion: string | null;
  build: string | null;
  firstSeenAt: string | null;
  lastSeenAt: string | null;
}

export interface WebSessionRow {
  id: string;
  label: string;
  method: string | null;
  ip: string | null;
  signedInAt: string;
  lastSeenAt: string;
  isCurrent: boolean;
}

export interface Wallet {
  balance: number;
  pending: number;
  lifetimeEarned: number;
  expiresAt: string | null;
  expiryDaysLeft: number;
  monthSummary: { earned: number; spent: number; net: number };
  dailyCap: number;
  earnedToday: number;
  remainingToday: number;
}

export type CoinSource = 'steps' | 'workout' | 'streak' | 'challenge' | 'referral' | 'purchase' | 'refund';

export interface CoinTransaction {
  id: string;
  title: string;
  source: CoinSource;
  amount: number;
  createdAt: string;
  earnedFor: { start: string; end: string; label: string } | null;
}

export interface DailyActivity {
  date: string;
  steps: number;
  verifiedSteps: number;
  distanceKm: number;
  activeMinutes: number;
  caloriesBurned: number;
}

export interface ActivityRange {
  from: string;
  to: string;
  granularity: 'hour' | 'day' | 'week' | 'month';
  points: { start: string; end: string; steps: number; verifiedSteps: number }[];
  totals: { steps: number; distanceKm: number; caloriesBurned: number; activeMinutes: number; activeDays: number };
  best: { date: string; steps: number } | null;
}

export interface StepGoal {
  goal: number;
}

export interface Streak {
  currentStreak: number;
  longestStreak: number | null;
  freezesAvailable: number;
  todayCovered: boolean;
  nextMilestone: { days: number; coins: number } | null;
  howToEarn: string;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  emoji: string;
  metric: string;
  cadence: 'daily' | 'weekly' | 'monthly';
  goal: number;
  progress: number;
  rewardCoins: number;
  rewardPaid: boolean;
  endsOn: string | null;
  completedAt: string | null;
}

export interface Achievement {
  id: string;
  value: number;
  label: string;
  metric: string;
  achievedAt: string | null;
}

export interface LeaderboardEntry {
  id: string;
  rank: number;
  name: string;
  location: string;
  avatarUrl: string | null;
  coins: number;
  score: number;
  perk: string;
  isCurrentUser: boolean;
}

export interface Leaderboard {
  period: { start: string; end: string; status: string };
  entries: LeaderboardEntry[];
  me: LeaderboardEntry | null;
  total: number;
}

export interface AppNotification {
  id: string;
  topic: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface NotificationCounts {
  all: number;
  activity: number;
  reward: number;
  system: number;
  unread: number;
}

export type PaymentMode = 'coins' | 'money' | 'mixed';

export interface ShopItem {
  id: string;
  title: string;
  description: string;
  price: number;
  mrp: number | null;
  currency: string;
  coinsMax: number;
  coinPrice: number;
  mrpCoins: number | null;
  paymentMode: PaymentMode;
  category: string;
  emoji: string;
  badge: string | null;
  isDeal: boolean;
  inStock: boolean;
  sizes: string[];
  colors: { name: string; hex: string }[];
  rating: { average: number; count: number };
  images: string[];
  ribbon: string | null;
  highlights: { label: string; value: string }[];
  features: { icon: string; title: string; caption: string }[];
  specs: { label: string; value: string }[];
  returnDays: number | null;
  seller: string | null;
  shareUrl?: string | null;
}

export interface ShopCategory {
  category: string;
  label: string;
  department: string | null;
  count: number;
}

export interface ShopDepartment {
  department: string;
  label: string;
  count: number;
  categories: string[];
}

export interface Quote {
  currency: string;
  lines: { itemId: string; title: string; emoji: string; image: string | null; quantity: number; size: string | null; color: string | null; coinPrice: number; lineCoins: number; inStock: boolean }[];
  paymentMode: PaymentMode;
  total: number;
  shipping: number;
  coinValuePaise: number;
  coinsMax: number;
  coinsMin: number;
  coinsShort: number;
  payable: number;
  paymentMethods: string[];
  inCoins: { mrp: number; goods: number; discount: number; shipping: number; total: number } | null;
}

export interface Cart {
  lines: { item: ShopItem; quantity: number; size: string | null; color: string | null; addedAt: string }[];
  count: number;
  quote: Quote;
}

export interface Address {
  id: string;
  label: string;
  name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault: boolean;
}

export type OrderStatus = 'pending_payment' | 'placed' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';

export interface Order {
  id: string;
  number: string;
  status: OrderStatus;
  headline: string;
  items: { itemId: string; title: string; emoji: string; image: string | null; coinPrice: number; quantity: number; size: string | null; color: string | null; coinsUsed: number }[];
  currency: string;
  total: number;
  payable: number;
  coinsUsed: number;
  inCoins: { goods: number; discount: number; shipping: number; total: number } | null;
  address: { label: string; name: string; phone: string; line1: string; line2: string; city: string; state: string; postalCode: string };
  placedAt: string;
  estimatedDelivery: { from: string; to: string } | null;
  trackingUrl: string | null;
  timeline: { status: OrderStatus; title: string; at: string | null; done: boolean }[];
}

export interface CheckoutResult {
  order: Order;
  balance?: number;
}

export interface FoodEntry {
  id: string;
  slot: 'breakfast' | 'lunch' | 'snack' | 'dinner';
  name: string;
  portion: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  loggedAt: string;
}

export interface NutritionTotals {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  fiberG?: number;
}

export interface NutritionDay {
  date: string;
  entries: FoodEntry[];
  totals: NutritionTotals;
  goals: NutritionTotals;
}

export interface FoodItem {
  id: string;
  name: string;
  portion: string;
  emoji: string;
  imageUrl: string | null;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  fiberG: number;
}

export interface FoodSuggestions {
  remaining: NutritionTotals;
  note: string | null;
  data: { food: FoodItem; gap: string; reason: string }[];
}

export interface Hydration {
  date: string;
  consumedMl: number;
  goalMl: number;
}

export interface HealthScore {
  score: number;
  outOf: number;
  band: string;
  factors: { id: string; label: string; weight: number; points: number; detail: string }[];
  disclaimer: string;
}

export interface ReferralSummary {
  code: string;
  shareUrl: string;
  rewards: { inviter: number; invitee: number; qualifier: string };
  stats: { successful: number; pending: number; coinsEarned: number };
}

export interface SupportHome {
  topics: { id: string; title: string; subtitle: string; kind: string; category: string | null; count?: number }[];
  chat: { title: string; subtitle: string; responseTime: string };
  channels: { kind: string; label: string; value: string; url: string; note?: string | null }[];
  hours: string | null;
}

export interface SupportFaq {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export interface SupportTicket {
  id: string;
  reference: string;
  subject: string;
  category: string;
  status: string;
  messages: { from: 'user' | 'support'; body: string; createdAt: string }[];
  createdAt?: string;
  updatedAt?: string;
}

export interface AppAbout {
  version: string | null;
  latestVersion: string;
  storeUrl: string | null;
  releaseNotes: { version: string; releasedAt: string; notes: string | null }[];
}
