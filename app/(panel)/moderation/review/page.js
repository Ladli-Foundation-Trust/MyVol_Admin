'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Check, ClipboardCheck, ExternalLink, Flag, HeartHandshake, Hourglass, MapPin, PartyPopper, RefreshCw, X } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/useApi';
import { useCursorList } from '@/lib/useCursorList';
import { ago, num, REPORT_REASONS } from '@/lib/format';
import { Badge, Callout, Empty, ErrorBox, LoadingRows, PageHead, Person, Seg, StatusBadge } from '@/components/ui';
import { MediaViewer, useActions } from '@/components/actions';

export default function ReviewQueue() {
  const { isAdmin } = useAuth();
  const [status, setStatus] = useState('under_review');
  const list = useCursorList('/admin/posts', { status, limit: 10 }, 'posts');
  const { data: q } = useApi('/admin/queues', { status });
  const act = useActions();

  const handle = async (fn, post) => {
    const done = await fn(post);
    if (done) list.remove(post.id);
  };

  return (
    <>
      <PageHead
        icon={ClipboardCheck}
        title="Review queue"
        desc="Posts that need a decision. Look at the photos or video and the text, then approve (it goes live) or reject (it is hidden and the author is told why). The oldest posts are first."
        actions={
          <>
            <Seg
              value={status}
              onChange={setStatus}
              options={[
                { value: 'under_review', label: 'Waiting', count: q?.pendingPosts },
                { value: 'rejected', label: 'Rejected' },
              ]}
            />
            <button className="btn icon" type="button" onClick={list.reload} aria-label="Refresh" title="Refresh">
              <RefreshCw size={16} />
            </button>
          </>
        }
      />

      {q?.autoApprove && status === 'under_review' && (
        <div style={{ marginBottom: 16 }}>
          <Callout tone="amber">
            <strong>Auto-approve is on.</strong> New posts go live straight away, so posts only land here when {q.reportHideThreshold} or more people report them (they are hidden until you decide). To review every post before it goes live, set <span className="mono">POST_AUTO_APPROVE=false</span> on the server.
          </Callout>
        </div>
      )}

      <ErrorBox error={list.error} onRetry={list.reload} />
      {list.loading && list.items.length === 0 && <LoadingRows rows={3} />}
      {!list.loading && list.items.length === 0 && !list.error && (
        <div className="card">
          {status === 'under_review' ? (
            <Empty icon={PartyPopper} tone="green" title="All caught up!" text="No posts are waiting for review. New ones appear here automatically." />
          ) : (
            <Empty title="No rejected posts" />
          )}
        </div>
      )}

      <div className="stack">
        {list.items.map((p) => (
          <article key={p.id} className="card review-card">
            <MediaViewer media={p.media} height={340} />
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
              <div className="row wrap" style={{ gap: 8 }}>
                <StatusBadge value={p.status} />
                <Badge tone="violet">{p.category}</Badge>
                {p.isReel && <Badge tone="blue">Reel</Badge>}
                {p.openReports.count > 0 && (
                  <Badge tone="red" icon={Flag}>
                    {p.openReports.count} report{p.openReports.count > 1 ? 's' : ''}
                  </Badge>
                )}
                <span className="faint small" style={{ marginLeft: 'auto' }}>
                  posted {ago(p.createdAt)}
                </span>
              </div>
              <div>
                <h2 style={{ fontSize: 19 }}>{p.title}</h2>
                {p.description && <p style={{ margin: '6px 0 0', whiteSpace: 'pre-wrap' }} className="muted">{p.description}</p>}
              </div>
              <div className="row wrap small muted" style={{ gap: 16 }}>
                {p.location && (
                  <span className="row" style={{ gap: 4 }}>
                    <MapPin size={14} /> {p.location}
                  </span>
                )}
                <span className="row" style={{ gap: 4 }}>
                  <Hourglass size={14} /> {num(p.hours)} hours
                </span>
                <span className="row" style={{ gap: 4 }}>
                  <HeartHandshake size={14} /> {num(p.beneficiaries)} people helped
                </span>
              </div>
              {p.hashtags?.length > 0 && <div className="small" style={{ color: 'var(--primary-text)' }}>{p.hashtags.map((h) => `#${h}`).join(' ')}</div>}
              {p.openReports.count > 0 && (
                <div className="callout tone-red small">
                  <Flag size={15} />
                  <div>
                    Reported for:{' '}
                    {Object.entries(p.openReports.reasons)
                      .map(([r, n]) => `${REPORT_REASONS[r] ?? r} (${n})`)
                      .join(', ')}
                  </div>
                </div>
              )}
              {p.rejectionReason && (
                <div className="callout tone-gray small">
                  <X size={15} /> <div>Rejected because: {p.rejectionReason}</div>
                </div>
              )}
              <div className="row" style={{ marginTop: 'auto', paddingTop: 8, borderTop: '1px solid var(--border)', gap: 8, flexWrap: 'wrap' }}>
                <Person user={p.author} isAdmin={isAdmin} />
                <div className="row" style={{ marginLeft: 'auto', gap: 8 }}>
                  <Link className="btn" href={`/content/posts/${p.id}`}>
                    <ExternalLink size={15} /> Details
                  </Link>
                  {status === 'under_review' && (
                    <button className="btn danger" type="button" onClick={() => handle(act.rejectPost, p)}>
                      <X size={16} /> Reject
                    </button>
                  )}
                  <button className="btn success" type="button" onClick={() => handle(act.approvePost, p)}>
                    <Check size={16} /> {status === 'rejected' ? 'Approve after all' : 'Approve'}
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
      {list.hasMore && (
        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <button className="btn" type="button" onClick={list.loadMore} disabled={list.loading}>
            {list.loading ? 'Loading…' : 'Load more'}
          </button>
        </div>
      )}
    </>
  );
}
