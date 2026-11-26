'use client';

import Link from 'next/link';
import { Ban, Check, History, Megaphone, MessageSquareX, RefreshCw, Shield, Star, Trash2, UserCog, Waves, X } from 'lucide-react';
import { useQueryState } from '@/lib/useApi';
import { useCursorList } from '@/lib/useCursorList';
import { ACTION_LABELS, dateTime, title } from '@/lib/format';
import { Badge, Card, Empty, ErrorBox, LoadingRows, PageHead } from '@/components/ui';
import { AdminOnly } from '@/components/Shell';

const ICONS = {
  APPROVE_POST: [Check, 'green'],
  REJECT_POST: [X, 'red'],
  AUTO_HIDE_POST: [Shield, 'amber'],
  DELETE_COMMENT: [MessageSquareX, 'red'],
  DELETE_STORY: [Trash2, 'red'],
  SUSPEND_USER: [Ban, 'red'],
  UNSUSPEND_USER: [Check, 'green'],
  SET_ROLE: [UserCog, 'violet'],
  FEATURE_POST: [Star, 'amber'],
  UNFEATURE_POST: [Star, 'gray'],
  VERIFY_RIPPLE: [Waves, 'green'],
  REJECT_RIPPLE: [Waves, 'red'],
  SEND_ANNOUNCEMENT: [Megaphone, 'violet'],
  SCHEDULE_ANNOUNCEMENT: [Megaphone, 'amber'],
  CANCEL_ANNOUNCEMENT: [Megaphone, 'gray'],
  WITHDRAW_ANNOUNCEMENT: [Megaphone, 'red'],
};

const targetLink = (a) => {
  if (a.targetType === 'post') return `/content/posts/${a.targetId}`;
  if (a.targetType === 'user') return `/users/${a.targetId}`;
  if (a.targetType === 'comment' && a.metadata?.postId) return `/content/posts/${a.metadata.postId}`;
  if (a.targetType === 'story' && a.metadata?.authorId) return `/users/${a.metadata.authorId}`;
  if (a.targetType === 'report') return '/moderation/reports?status=resolved';
  if (a.targetType === 'announcement') return '/announcements';
  return null;
};

function Audit() {
  const [f, setF] = useQueryState({ targetId: '' });
  const list = useCursorList('/admin/actions', { targetId: f.targetId, limit: 50 }, 'actions');

  return (
    <>
      <PageHead
        icon={History}
        title="Audit log"
        desc="A permanent record of everything staff did (and what the system did by itself), with who did it and why. Nothing here can be edited or deleted. Use it to answer appeals and check the team’s work."
        actions={
          <button className="btn icon" type="button" onClick={list.reload} aria-label="Refresh">
            <RefreshCw size={16} />
          </button>
        }
      />
      {f.targetId && (
        <div className="row" style={{ marginBottom: 12 }}>
          <Badge tone="violet">Showing one item only</Badge>
          <button className="btn sm ghost" type="button" onClick={() => setF({ targetId: '' })}>
            <X size={14} /> Show everything
          </button>
        </div>
      )}
      <ErrorBox error={list.error} onRetry={list.reload} />
      <Card pad={false}>
        {list.loading && list.items.length === 0 ? (
          <LoadingRows />
        ) : list.items.length === 0 ? (
          <Empty icon={History} title="No staff actions yet" />
        ) : (
          <div style={{ padding: '8px 20px' }} className="timeline">
            {list.items.map((a) => {
              const [Icon, tone] = ICONS[a.action] ?? [History, 'gray'];
              const href = targetLink(a);
              return (
                <div key={a.id} className="tl-item">
                  <span className={`tl-dot tone-${tone}`}>
                    <Icon size={14} />
                  </span>
                  <div style={{ paddingBottom: 6 }}>
                    <div className="row wrap" style={{ gap: 8 }}>
                      <strong>{ACTION_LABELS[a.action] ?? title(a.action)}</strong>
                      {a.metadata?.from && (
                        <span className="muted small">
                          {title(a.metadata.from)} → {title(a.metadata.to)}
                        </span>
                      )}
                      <span className="faint small" style={{ marginLeft: 'auto' }}>
                        {dateTime(a.createdAt)}
                      </span>
                    </div>
                    <div className="small muted">
                      by {a.moderator ? <Link href={`/users/${a.moderator.id}`} style={{ color: 'var(--primary-text)' }}>@{a.moderator.username}</Link> : 'the system (automatic)'}
                      {href && (
                        <>
                          {' · '}
                          <Link href={href} style={{ color: 'var(--primary-text)' }}>
                            open the {a.targetType}
                          </Link>
                        </>
                      )}
                      {' · '}
                      <button type="button" className="btn ghost sm" style={{ height: 'auto', padding: 0, color: 'var(--text-3)', fontWeight: 400 }} onClick={() => setF({ targetId: a.targetId })}>
                        history of this {a.targetType}
                      </button>
                    </div>
                    {a.reason && <div style={{ marginTop: 4, background: 'var(--surface-2)', borderRadius: 8, padding: '6px 10px', display: 'inline-block' }}>“{a.reason}”</div>}
                    {a.metadata?.text && <div className="small faint" style={{ marginTop: 4 }}>Deleted text: “{a.metadata.text}”</div>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
      {list.hasMore && (
        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <button className="btn" type="button" onClick={list.loadMore} disabled={list.loading}>
            Load older
          </button>
        </div>
      )}
    </>
  );
}

export default function AuditPage() {
  return (
    <AdminOnly>
      <Audit />
    </AdminOnly>
  );
}
