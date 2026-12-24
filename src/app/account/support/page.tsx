import { LifeBuoy, Mail, MessageSquare, Phone } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Empty, Failed, PageSkeleton, PageTitle, Panel } from '@/components/member/ui';
import { cx, isSafeHref } from '@/lib/format';
import { ago, when } from '@/lib/member/format';
import { memberTry } from '@/lib/member/server';
import type { Page, SupportFaq, SupportHome, SupportTicket } from '@/lib/member/types';

export const metadata: Metadata = { title: 'Help & support' };

const CHANNEL_ICONS = { email: Mail, phone: Phone } as const;
const STATUS: Record<string, string> = { open: 'Open', pending: 'Waiting for you', answered: 'Answered', resolved: 'Resolved', closed: 'Closed' };

async function Content() {
  const [home, faqs, tickets] = await Promise.all([
    memberTry<SupportHome>('/support/home'),
    memberTry<Page<SupportFaq>>('/support/faqs'),
    memberTry<Page<SupportTicket>>('/support/tickets'),
  ]);
  const groups = new Map<string, SupportFaq[]>();
  for (const f of faqs.data?.data ?? []) groups.set(f.category, [...(groups.get(f.category) ?? []), f]);

  return (
    <>
      <PageTitle title="Help & support" lead="Answers to the usual questions, your conversations with us, and how to reach a person." />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Questions people ask">
          {faqs.error ? (
            <Failed error={faqs.error} what="answers" />
          ) : (
            [...groups.entries()].map(([category, list]) => (
              <div key={category} className="mb-4 last:mb-0">
                <h3 className="section-label mb-1 capitalize">{category.replace(/_/g, ' ')}</h3>
                <div className="divide-y divide-hairline">
                  {list.map(f => (
                    <details key={f.id} className="disclosure group py-3" name="faq">
                      <summary className="cursor-pointer list-none text-[0.9375rem] font-medium text-ink marker:hidden">{f.question}</summary>
                      <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-ink-2">{f.answer}</p>
                    </details>
                  ))}
                </div>
              </div>
            ))
          )}
        </Panel>

        <div className="space-y-4">
          <Panel title={<span className="inline-flex items-center gap-2"><LifeBuoy className="size-4 text-ink-3" aria-hidden="true" />Talk to us</span>}>
            {home.error ? (
              <Failed error={home.error} what="contact details" />
            ) : (
              <>
                <ul className="space-y-2">
                  {home.data.channels.filter(c => isSafeHref(c.url)).map(c => {
                    const Icon = CHANNEL_ICONS[c.kind as keyof typeof CHANNEL_ICONS] ?? MessageSquare;
                    return (
                      <li key={c.url}>
                        <a href={c.url} className="well flex items-center gap-3 px-4 py-3 hover:bg-raised">
                          <Icon className="size-4 text-ink-3" aria-hidden="true" />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium text-ink">{c.label}</span>
                            <span className="block truncate text-[0.8125rem] text-ink-2">{c.value}</span>
                          </span>
                        </a>
                        {c.note ? <p className="mt-1 px-1 text-xs text-ink-3">{c.note}</p> : null}
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-3 text-[0.8125rem] text-ink-3">{home.data.chat.responseTime}</p>
                <Link href="/contact" className="btn btn-secondary btn-sm mt-3">Write to us</Link>
              </>
            )}
          </Panel>

          <Panel title="Your conversations">
            {tickets.error ? (
              <Failed error={tickets.error} what="conversations" />
            ) : tickets.data.data.length === 0 ? (
              <Empty title="No conversations">When you write to us from the app, the thread shows here.</Empty>
            ) : (
              <ul className="space-y-3">
                {tickets.data.data.map(t => {
                  const last = t.messages[t.messages.length - 1];
                  return (
                    <li key={t.id} className="well px-4 py-3">
                      <details>
                        <summary className="cursor-pointer list-none">
                          <p className="flex items-start justify-between gap-2">
                            <span className="text-sm font-medium text-ink">{t.subject}</span>
                            <span className={cx('chip shrink-0', ['resolved', 'closed'].includes(t.status) ? 'text-ink-3' : 'text-pending')}>
                              {STATUS[t.status] ?? t.status}
                            </span>
                          </p>
                          <p className="text-xs text-ink-3">
                            #{t.reference}
                            {last ? ` · ${ago(last.createdAt)}` : ''}
                          </p>
                        </summary>
                        <ol className="mt-3 space-y-2">
                          {t.messages.map((m, i) => (
                            <li key={i} className={cx('rounded-control px-3 py-2 text-sm', m.from === 'user' ? 'ml-6 bg-surface text-ink' : 'mr-6 bg-raised text-ink-2')}>
                              <p className="whitespace-pre-line">{m.body}</p>
                              <p className="mt-1 text-[0.6875rem] text-ink-3">
                                {m.from === 'user' ? 'You' : 'VOKVE support'} · {when(m.createdAt)}
                              </p>
                            </li>
                          ))}
                        </ol>
                        <p className="mt-2 text-xs text-ink-3">Reply from the app: Account → Help & support.</p>
                      </details>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
          {home.data?.hours ? <p className="px-1 text-[0.8125rem] text-ink-3">Support hours: {home.data.hours}</p> : null}
        </div>
      </div>
    </>
  );
}

export default function SupportPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  );
}
