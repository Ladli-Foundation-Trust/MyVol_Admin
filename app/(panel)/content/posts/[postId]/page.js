'use client';

import Link from 'next/link';
import { use } from 'react';
import { ArrowLeft, Bookmark, Check, ExternalLink, Eye, Flag, Heart, HeartHandshake, Hourglass, MapPin, MessageSquare, Share2, Star, StarOff, Trash2, Waves, X } from 'lucide-react';
import { useApi } from '@/lib/useApi';
import { useAuth } from '@/lib/auth';
import { ACTION_LABELS, ago, dateTime, num, REPORT_REASONS, title } from '@/lib/format';
import { Badge, Card, Empty, ErrorBox, KV, LoadingPage, Person, Stat, StatusBadge } from '@/components/ui';
import { MediaViewer, useActions } from '@/components/actions';

const PUBLIC_SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://myvol.org';

export default function PostDetail({ params }) {
  const { postId } = use(params);
  const { isAdmin } = useAuth();
  const { data, error, loading, reload } = useApi(`/admin/content/posts/${postId}`);
  const act = useActions();
  const after = async (fn, arg, ...rest) => {
    if (await fn(arg, ...rest)) reload();
  };

  if (!data) {
    return (
      <>
        <Link href="/content/posts" className="btn ghost sm" style={{ marginBottom: 12 }}>
          <ArrowLeft size={14} /> All posts
        </Link>
        <ErrorBox error={error} onRetry={reload} />
        {loading && <LoadingPage />}
      </>
    );
  }

  const { post: p, reports, actions, comments, likers } = data;
  const openReports = reports.filter((r) => r.status === 'OPEN');

  return (
    <>
      <Link href="/content/posts" className="btn ghost sm" style={{ marginBottom: 12 }}>
        <ArrowLeft size={14} /> All posts
      </Link>

      <div className="page-head">
        <div style={{ minWidth: 0 }}>
          <div className="row wrap" style={{ gap: 8, marginBottom: 6 }}>
            <StatusBadge value={p.status} />
            <Badge tone="violet">{p.category}</Badge>
            {p.isReel && <Badge tone="blue">Reel</Badge>}
            {p.featured && (
              <Badge tone="amber" icon={Star}>
                Featured
              </Badge>
            )}
            {openReports.length > 0 && (
              <Badge tone="red" icon={Flag}>
                {openReports.length} open report{openReports.length > 1 ? 's' : ''}
              </Badge>
            )}
          </div>
          <h1 style={{ fontSize: 24 }}>{p.title}</h1>
          <p>
            Posted {dateTime(p.createdAt)}
            {p.editedAt && ` · edited ${ago(p.editedAt)}`}
          </p>
        </div>
        <div className="actions">
          {p.status === 'APPROVED' && (
            <a className="btn" href={`${PUBLIC_SITE}/post/${p.id}`} target="_blank" rel="noreferrer">
              <ExternalLink size={15} /> Public page
            </a>
          )}
          {p.status === 'APPROVED' &&
            (p.featured ? (
              <button className="btn" type="button" onClick={() => after(act.featurePost, p, false)}>
                <StarOff size={15} /> Unfeature
              </button>
            ) : (
              <button className="btn" type="button" onClick={() => after(act.featurePost, p, true)}>
                <Star size={15} /> Feature
              </button>
            ))}
          {p.status !== 'REJECTED' && (
            <button className="btn danger" type="button" onClick={() => after(act.rejectPost, p)}>
              <X size={15} /> {p.status === 'APPROVED' ? 'Take down' : 'Reject'}
            </button>
          )}
          {p.status !== 'APPROVED' && (
            <button className="btn success" type="button" onClick={() => after(act.approvePost, p)}>
              <Check size={15} /> Approve
            </button>
          )}
        </div>
      </div>

      {p.rejectionReason && (
        <div className="callout tone-red" style={{ marginBottom: 16 }}>
          <X size={16} />
          <div>
            <strong>Rejected:</strong> {p.rejectionReason}
          </div>
        </div>
      )}

      <div className="grid g-main">
        <div className="stack">
          <div className="card" style={{ overflow: 'hidden' }}>
            <MediaViewer media={p.media} height={440} hideEmpty />
            <div className="card-body">
              {p.description ? <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{p.description}</p> : <p className="faint" style={{ margin: 0 }}>No description.</p>}
              {p.hashtags.length > 0 && <div className="mt small" style={{ color: 'var(--primary-text)' }}>{p.hashtags.map((h) => `#${h}`).join(' ')}</div>}
            </div>
          </div>

          <div className="grid g-5">
            <Stat label="Likes" icon={Heart} tone="red" value={p.likesCount} />
            <Stat label="Comments" icon={MessageSquare} tone="blue" value={p.commentsCount} />
            <Stat label="Saves" icon={Bookmark} tone="amber" value={p.savesCount} />
            <Stat label="Shares" icon={Share2} tone="teal" value={p.sharesCount} />
            <Stat label="Views" icon={Eye} tone="violet" value={p.viewsCount} help="Unique viewers of the video." />
          </div>

          <Card title={`Comments (${num(p.commentsCount)})`} sub="Newest first, up to 30" right={<Link className="btn sm ghost" href={`/content/comments?postId=${p.id}`}>All comments</Link>}>
            {comments.length === 0 ? (
              <Empty icon={MessageSquare} title="No comments" />
            ) : (
              <div className="list">
                {comments.map((c) => (
                  <div key={c.id} className="list-item" style={{ alignItems: 'flex-start', paddingLeft: c.parentId ? 32 : 0 }}>
                    <Person user={c.author} isAdmin={isAdmin} size={28} sub={ago(c.createdAt)} />
                    <div style={{ flex: 1, minWidth: 0, paddingTop: 2 }}>
                      <div style={{ whiteSpace: 'pre-wrap' }}>{c.text}</div>
                      <div className="row small faint" style={{ gap: 8 }}>
                        {c.parentId && <span>reply</span>}
                        {c.likesCount > 0 && <span>♥ {c.likesCount}</span>}
                        {c.isOffensive && <Badge tone="amber">Possibly offensive</Badge>}
                      </div>
                    </div>
                    <button className="btn sm ghost icon" type="button" title="Delete comment" onClick={() => after(act.deleteComment, c)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="stack">
          <Card title="Author">
            <Person user={p.author} isAdmin={isAdmin} size={44} />
            {p.author?.status && p.author.status !== 'ACTIVE' && (
              <div className="mt">
                <StatusBadge value={p.author.status} />
              </div>
            )}
          </Card>
          <Card title="Details">
            <KV
              items={[
                [
                  'Where',
                  p.location ? (
                    <span className="row" style={{ gap: 4 }}>
                      <MapPin size={13} /> {p.location}
                    </span>
                  ) : null,
                ],
                [
                  'Hours',
                  <span key="h" className="row" style={{ gap: 4 }}>
                    <Hourglass size={13} /> {num(p.hours)}
                  </span>,
                ],
                [
                  'People helped',
                  <span key="b" className="row" style={{ gap: 4 }}>
                    <HeartHandshake size={13} /> {num(p.beneficiaries)}
                  </span>,
                ],
                ['Who can comment', title(p.commentPolicy)],
                ['Featured since', p.featuredAt ? dateTime(p.featuredAt) : null],
                ['Post ID', <span key="id" className="mono">{p.id}</span>],
              ]}
            />
          </Card>
          {p.inspiredByPost && (
            <Card title="Ripple" help="This post says another post inspired it.">
              <div className="faint small">Inspired by</div>
              <Link href={`/content/posts/${p.inspiredByPost.id}`} style={{ fontWeight: 600, color: 'var(--primary-text)' }}>
                “{p.inspiredByPost.title}”
              </Link>
              <div className="faint small">by @{p.inspiredByPost.author?.username}</div>
              <div className="row mt" style={{ gap: 8 }}>
                <Waves size={15} /> <StatusBadge value={p.rippleStatus} />
              </div>
              {p.rippleRejectionReason && <div className="small muted mt">“{p.rippleRejectionReason}”</div>}
              {p.rippleStatus !== 'VERIFIED' && (
                <div className="row mt" style={{ gap: 8 }}>
                  <button className="btn sm success" type="button" onClick={() => after(act.verifyRipple, p)}>
                    Confirm link
                  </button>
                  {p.rippleStatus !== 'REJECTED' && (
                    <button className="btn sm danger" type="button" onClick={() => after(act.rejectRipple, p)}>
                      Reject link
                    </button>
                  )}
                </div>
              )}
            </Card>
          )}
          {(p.inspiredCount > 0 || p.pledgesCount > 0) && (
            <Card title="Inspired others">
              <KV
                items={[
                  ['Posts it inspired', num(p.inspiredCount ?? 0)],
                  ['“I’ll do this too” pledges', num(p.pledgesCount ?? 0)],
                ]}
              />
            </Card>
          )}
          <Card title={`Reports (${reports.length})`}>
            {reports.length === 0 ? (
              <div className="faint small">Nobody has reported this post.</div>
            ) : (
              <div className="list">
                {reports.map((r) => (
                  <div key={r.id} className="list-item" style={{ alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <div className="row" style={{ gap: 6 }}>
                        <strong>{REPORT_REASONS[r.reason] ?? title(r.reason)}</strong>
                        <StatusBadge value={r.status} />
                      </div>
                      {r.details && <div className="small muted">“{r.details}”</div>}
                      <div className="faint small">
                        by @{r.reporter?.username ?? 'deleted'} · {ago(r.createdAt)}
                      </div>
                    </div>
                  </div>
                ))}
                {openReports.length > 0 && (
                  <Link className="btn sm mt" href="/moderation/reports?type=post">
                    Handle in Reports
                  </Link>
                )}
              </div>
            )}
          </Card>
          {likers.length > 0 && (
            <Card title="Recent likes">
              <div className="list">
                {likers.map((u) => (
                  <div className="list-item" key={u.id}>
                    <Person user={u} isAdmin={isAdmin} size={26} sub={ago(u.likedAt)} />
                  </div>
                ))}
              </div>
            </Card>
          )}
          <Card title="Staff history">
            {actions.length === 0 ? (
              <div className="faint small">No staff actions on this post.</div>
            ) : (
              <div className="list">
                {actions.map((a) => (
                  <div key={a.id} className="list-item" style={{ alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{ACTION_LABELS[a.action] ?? title(a.action)}</div>
                      {a.reason && <div className="small muted">“{a.reason}”</div>}
                      <div className="faint small">
                        {a.moderator ? `@${a.moderator.username}` : 'automatic'} · {ago(a.createdAt)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
