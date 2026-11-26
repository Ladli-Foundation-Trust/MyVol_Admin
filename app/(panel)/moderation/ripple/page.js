'use client';

import Link from 'next/link';
import { ArrowDown, Check, PartyPopper, RefreshCw, Waves, X } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useQueryState } from '@/lib/useApi';
import { useCursorList } from '@/lib/useCursorList';
import { ago } from '@/lib/format';
import { Badge, Callout, Empty, ErrorBox, LoadingRows, PageHead, Person, Seg, StatusBadge } from '@/components/ui';
import { MediaViewer, useActions } from '@/components/actions';

export default function RippleQueue() {
  const { isAdmin } = useAuth();
  const [f, setF] = useQueryState({ all: 'false' });
  const list = useCursorList('/admin/ripple', { all: f.all, limit: 10 }, 'posts');
  const act = useActions();

  const handle = async (fn, post) => {
    if (await fn(post)) list.remove(post.id);
  };

  return (
    <>
      <PageHead
        icon={Waves}
        title="Ripple checks"
        desc="A “ripple” is when one volunteer’s post inspires someone else to volunteer too. A link usually counts once a friend who was there confirms it. When nobody can confirm it, the author asks staff to check. Look at both posts and decide if the link is real."
        actions={
          <>
            <Seg
              value={f.all}
              onChange={(all) => setF({ all })}
              options={[
                { value: 'false', label: 'Asked for a check' },
                { value: 'true', label: 'All unconfirmed' },
              ]}
            />
            <button className="btn icon" type="button" onClick={list.reload} aria-label="Refresh">
              <RefreshCw size={16} />
            </button>
          </>
        }
      />
      {f.all === 'true' && (
        <div style={{ marginBottom: 16 }}>
          <Callout>These links are still waiting for a friend to confirm. You can confirm one early if the proof is clear, but usually you can leave them.</Callout>
        </div>
      )}
      <ErrorBox error={list.error} onRetry={list.reload} />
      {list.loading && list.items.length === 0 && <LoadingRows rows={3} />}
      {!list.loading && !list.error && list.items.length === 0 && (
        <div className="card">
          <Empty icon={PartyPopper} tone="green" title="Nothing to check" text="No one is waiting for a ripple check." />
        </div>
      )}
      <div className="stack">
        {list.items.map((p) => (
          <article key={p.id} className="card review-card">
            <MediaViewer media={p.media} height={300} />
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="card" style={{ padding: 12, background: 'var(--surface-2)' }}>
                <div className="faint small">Says it was inspired by</div>
                <Link href={`/content/posts/${p.source.id}`} style={{ fontWeight: 600, color: 'var(--primary-text)' }}>
                  “{p.source.title}”
                </Link>
                <div className="mt" style={{ marginTop: 8 }}>
                  <Person user={p.source.author} isAdmin={isAdmin} size={28} />
                </div>
              </div>
              <div style={{ textAlign: 'center' }} className="faint">
                <ArrowDown size={18} />
              </div>
              <div>
                <div className="row wrap" style={{ gap: 8 }}>
                  <StatusBadge value={p.status} />
                  <Badge tone="violet">{p.category}</Badge>
                  <span className="faint small" style={{ marginLeft: 'auto' }}>
                    {p.reviewRequestedAt ? `check asked ${ago(p.reviewRequestedAt)}` : `posted ${ago(p.createdAt)}`}
                  </span>
                </div>
                <h2 style={{ fontSize: 18, marginTop: 8 }}>
                  <Link href={`/content/posts/${p.id}`}>{p.title}</Link>
                </h2>
                {p.description && <p className="muted" style={{ margin: '6px 0 0', whiteSpace: 'pre-wrap' }}>{p.description}</p>}
                <div className="mt" style={{ marginTop: 10 }}>
                  <Person user={p.author} isAdmin={isAdmin} />
                </div>
              </div>
              <div>
                <div className="faint small" style={{ marginBottom: 6 }}>
                  People they said were with them
                </div>
                {p.companions.length === 0 ? (
                  <div className="muted small">Nobody named.</div>
                ) : (
                  <div className="stack" style={{ gap: 8 }}>
                    {p.companions.map((c) => (
                      <div key={c.user.id} className="row">
                        <Person user={c.user} isAdmin={isAdmin} size={28} />
                        <span style={{ marginLeft: 'auto' }}>
                          <StatusBadge value={c.status} label={c.status === 'pending' ? 'No answer yet' : c.status === 'declined' ? 'Said “not me”' : 'Confirmed'} />
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="row" style={{ gap: 8, marginTop: 'auto', paddingTop: 12, borderTop: '1px solid var(--border)', justifyContent: 'flex-end' }}>
                <button className="btn danger" type="button" onClick={() => handle(act.rejectRipple, p)}>
                  <X size={16} /> Not inspired by it
                </button>
                <button className="btn success" type="button" onClick={() => handle(act.verifyRipple, p)}>
                  <Check size={16} /> Confirm link
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {list.hasMore && (
        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <button className="btn" type="button" onClick={list.loadMore} disabled={list.loading}>
            Load more
          </button>
        </div>
      )}
    </>
  );
}
