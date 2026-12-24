import { Search } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ProductCard } from '@/components/member/ProductCard';
import { Coins, Empty, Failed, PageSkeleton, PageTitle } from '@/components/member/ui';
import { cx } from '@/lib/format';
import { memberRead, memberTry } from '@/lib/member/server';
import type { ShopCategory, ShopDepartment, ShopItem, Wallet } from '@/lib/member/types';

export const metadata: Metadata = { title: 'Shop' };

const SORTS = [
  ['popular', 'Popular'],
  ['newest', 'Newest'],
  ['price_asc', 'Fewest coins'],
  ['price_desc', 'Most coins'],
  ['rating', 'Best rated'],
] as const;

const word = (v: unknown, max = 60) => (typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : undefined);
const slug = (v: unknown) => (typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : undefined);

async function Content({ searchParams }: { searchParams: PageProps<'/account/shop'>['searchParams'] }) {
  const query = await searchParams;
  const q = word(query.q);
  const department = slug(query.department);
  const category = slug(query.category);
  const sort = SORTS.find(([v]) => v === query.sort)?.[0] ?? 'popular';
  const cursor = typeof query.cursor === 'string' && /^[\w.:-]{1,64}$/.test(query.cursor) ? query.cursor : undefined;

  const [wallet, items, cats, saved] = await Promise.all([
    memberRead<Wallet>('/wallet'),
    memberTry<{ data: ShopItem[]; nextCursor: string | null; total?: number }>('/shop/items', { q, department, category, sort, cursor, limit: 24 }),
    memberTry<{ data: ShopCategory[]; departments: ShopDepartment[] }>('/shop/categories'),
    memberTry<{ data: string[] }>('/wishlist/ids'),
  ]);
  const savedIds = new Set(saved.data?.data ?? []);
  const href = (patch: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    const merged = { q, department, category, sort: sort === 'popular' ? undefined : sort, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, v);
    const s = params.toString();
    return `/account/shop${s ? `?${s}` : ''}`;
  };
  const departments = cats.data?.departments ?? [];
  const categories = (cats.data?.data ?? []).filter(c => !department || c.department === department || departments.find(d => d.department === department)?.categories.includes(c.category));

  return (
    <>
      <PageTitle
        title="Shop"
        lead="Rewards you buy with the coins you walked for. Your cart and wishlist are the same as in the app."
        action={
          <span className="chip">
            You have <Coins amount={wallet.balance} className="text-ink" />
          </span>
        }
      />

      <form action="/account/shop" className="relative mb-4" role="search">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
        <label htmlFor="shop-q" className="sr-only">Search the shop</label>
        <input id="shop-q" name="q" defaultValue={q} maxLength={60} placeholder="Search tees, bottles, mats…" className="input pl-10" type="search" />
        {department ? <input type="hidden" name="department" value={department} /> : null}
      </form>

      {departments.length ? (
        <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1" aria-label="Departments">
          <Link href={href({ department: undefined, category: undefined, cursor: undefined })} className={cx('chip shrink-0', !department && 'bg-ink text-bg')}>
            Everything
          </Link>
          {departments.map(d => (
            <Link
              key={d.department}
              href={href({ department: d.department, category: undefined, cursor: undefined })}
              className={cx('chip shrink-0', department === d.department && 'bg-ink text-bg')}
            >
              {d.label}
            </Link>
          ))}
        </div>
      ) : null}
      {categories.length ? (
        <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1" aria-label="Categories">
          {categories.map(c => (
            <Link
              key={c.category}
              href={href({ category: category === c.category ? undefined : c.category, cursor: undefined })}
              className={cx('chip shrink-0', category === c.category && 'bg-ink text-bg')}
            >
              {c.label} <span className="text-ink-3">{c.count}</span>
            </Link>
          ))}
        </div>
      ) : null}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-3">{items.data ? `${items.data.total ?? items.data.data.length} items` : ''}</p>
        <div className="flex gap-1 overflow-x-auto" aria-label="Sort">
          {SORTS.map(([value, label]) => (
            <Link key={value} href={href({ sort: value, cursor: undefined })} className={cx('chip shrink-0', sort === value && 'bg-ink text-bg')} scroll={false}>
              {label}
            </Link>
          ))}
        </div>
      </div>

      {items.error ? (
        <Failed error={items.error} what="shop" />
      ) : items.data.data.length === 0 ? (
        <Empty title={q ? `Nothing found for “${q}”` : 'Nothing here right now'} action={<Link href="/account/shop" className="btn btn-secondary btn-sm">See everything</Link>}>
          Try another word, or look in another department.
        </Empty>
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {items.data.data.map(item => (
              <ProductCard key={item.id} item={item} saved={savedIds.has(item.id)} />
            ))}
          </ul>
          <div className="mt-5 flex justify-between">
            {cursor ? <Link href={href({ cursor: undefined })} className="btn btn-secondary btn-sm">First page</Link> : <span />}
            {items.data.nextCursor ? <Link href={href({ cursor: items.data.nextCursor })} className="btn btn-secondary btn-sm">More</Link> : null}
          </div>
        </>
      )}
    </>
  );
}

export default function ShopPage(props: PageProps<'/account/shop'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content searchParams={props.searchParams} />
    </Suspense>
  );
}
