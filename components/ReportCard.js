'use client';

import Link from 'next/link';
import { Ban, Check, CheckCheck, ExternalLink, Flag, MessageSquare, Smartphone, Trash2, Users } from 'lucide-react';
import { ago, REPORT_REASONS, title } from '@/lib/format';
import { Badge, Person, StatusBadge, Thumb } from './ui';
import { useActions } from './actions';

const TYPE_TONE = { post: 'amber', comment: 'blue', story: 'violet', user: 'red', problem: 'teal' };

// One report with what was reported, who reported it and the buttons to close it.
export default function ReportCard({ report: r, isAdmin, onDone }) {
  const act = useActions();
  const open = r.status === 'OPEN';
  const go = async (action) => {
    const done = await act.resolveReport(r, action);
    if (done) onDone?.(r.id);
  };
  const removable = ['post', 'comment', 'story'].includes(r.type) && (r.post || r.comment || r.story);

  return (
    <article className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="row wrap" style={{ gap: 8 }}>
        <Badge tone={TYPE_TONE[r.type]}>{r.type === 'problem' ? title(r.category ?? 'problem') : title(r.type)}</Badge>
        {r.reason && (
          <Badge tone="red" icon={Flag}>
            {REPORT_REASONS[r.reason] ?? title(r.reason)}
          </Badge>
        )}
        {r.openReportsOnTarget > 1 && open && <Badge tone="red">{r.openReportsOnTarget} people reported this</Badge>}
        {!open && <StatusBadge value={r.status} />}
        <span className="faint small" style={{ marginLeft: 'auto' }}>
          {ago(r.createdAt)}
        </span>
      </div>

      {r.type === 'post' &&
        (r.post ? (
          <Link href={`/content/posts/${r.post.id}`} className="row" style={{ gap: 12 }}>
            <Thumb url={r.post.thumbnailUrl} size={64} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600 }}>{r.post.title}</div>
              <div className="row small" style={{ gap: 6 }}>
                <StatusBadge value={r.post.status} />
                <span className="faint">Open the post →</span>
              </div>
            </div>
          </Link>
        ) : (
          <div className="faint">The post has been deleted.</div>
        ))}

      {r.type === 'comment' &&
        (r.comment ? (
          <div className="callout tone-gray">
            <MessageSquare size={16} />
            <div>
              <div style={{ whiteSpace: 'pre-wrap' }}>“{r.comment.text}”</div>
              <Link href={`/content/posts/${r.comment.postId}`} className="small" style={{ color: 'var(--primary-text)' }}>
                See it on the post →
              </Link>
            </div>
          </div>
        ) : (
          <div className="faint">The comment has been deleted.</div>
        ))}

      {r.type === 'story' &&
        (r.story ? (
          <div className="row" style={{ gap: 12 }}>
            <a href={r.story.url} target="_blank" rel="noreferrer">
              <Thumb url={r.story.thumbnailUrl} video={r.story.type === 'video'} size={72} />
            </a>
            <div>
              {r.story.caption && <div>“{r.story.caption}”</div>}
              <div className="faint small">Story disappears {ago(r.story.expiresAt)}</div>
            </div>
          </div>
        ) : (
          <div className="faint">The story has expired or was deleted.</div>
        ))}

      {r.details && (
        <div style={{ background: 'var(--surface-2)', borderRadius: 10, padding: '10px 12px', whiteSpace: 'pre-wrap' }}>
          <div className="faint small" style={{ marginBottom: 2 }}>
            {r.type === 'problem' ? 'What they wrote' : 'Extra details from the reporter'}
          </div>
          {r.details}
        </div>
      )}
      {r.deviceInfo && (
        <div className="faint small row" style={{ gap: 6 }}>
          <Smartphone size={13} /> {r.deviceInfo}
        </div>
      )}

      <div className="grid g-2" style={{ gap: 10 }}>
        <div>
          <div className="faint small" style={{ marginBottom: 4 }}>
            Reported by
          </div>
          <Person user={r.reporter} isAdmin={isAdmin} size={30} />
        </div>
        {r.user && r.type !== 'problem' && (
          <div>
            <div className="faint small" style={{ marginBottom: 4 }}>
              {r.type === 'user' ? 'Reported account' : 'Author'}
            </div>
            <div className="row" style={{ gap: 8 }}>
              <Person user={r.user} isAdmin={isAdmin} size={30} />
              {r.user.status && r.user.status !== 'ACTIVE' && <StatusBadge value={r.user.status} />}
            </div>
          </div>
        )}
      </div>

      {!open && (
        <div className="small muted" style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
          <CheckCheck size={14} style={{ verticalAlign: -2 }} /> {title(r.resolution?.split(':')[0])}
          {r.resolution?.includes(':') && <> — “{r.resolution.split(':').slice(1).join(':').trim()}”</>}
          {r.resolvedBy && <> by @{r.resolvedBy.username}</>} · {ago(r.resolvedAt)}
        </div>
      )}

      {open && (
        <div className="row wrap" style={{ gap: 8, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          {r.type === 'problem' ? (
            <>
              <button className="btn success" type="button" onClick={() => go('resolve')}>
                <Check size={15} /> Mark handled
              </button>
              <button className="btn" type="button" onClick={() => go('dismiss')}>
                Dismiss
              </button>
            </>
          ) : (
            <>
              <button className="btn" type="button" onClick={() => go('dismiss')} title="Nothing breaks the rules">
                <Check size={15} /> Keep (no violation)
              </button>
              {removable && (
                <button className="btn danger" type="button" onClick={() => go('remove')}>
                  <Trash2 size={15} /> Remove {r.type}
                </button>
              )}
              {isAdmin && r.user && r.user.status !== 'SUSPENDED' && (
                <button className="btn danger" type="button" onClick={() => go('suspend')}>
                  <Ban size={15} /> Suspend {r.type === 'user' ? 'account' : 'author'}
                </button>
              )}
              {isAdmin && r.user && (
                <Link className="btn ghost" href={`/users/${r.user.id}`} style={{ marginLeft: 'auto' }}>
                  <Users size={15} /> Profile <ExternalLink size={13} />
                </Link>
              )}
            </>
          )}
        </div>
      )}
    </article>
  );
}
