'use client';

import Link from 'next/link';
import { use, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Ban,
  BadgeCheck,
  ExternalLink,
  FileText,
  Flag,
  Heart,
  HeartHandshake,
  Hourglass,
  ImageOff,
  KeyRound,
  LogOut,
  MailCheck,
  MessageSquare,
  Monitor,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  TextCursor,
  UserCog,
  Wifi,
} from 'lucide-react';
import { useApi } from '@/lib/useApi';
import { useAuth } from '@/lib/auth';
import { ACTION_LABELS, ago, date, dateTime, DANGER_EVENTS, EVENT_LABELS, num, REPORT_REASONS, title } from '@/lib/format';
import { Avatar, Badge, Card, Empty, ErrorBox, KV, LoadingPage, Stat, StatusBadge, Tabs, Thumb } from '@/components/ui';
import { useActions } from '@/components/actions';
import { AdminOnly } from '@/components/Shell';

const PUBLIC_SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://myvol.org';

function device(s) {
  const ua = s.userAgent ?? '';
  const name = s.deviceName || (/okhttp|android/i.test(ua) ? 'Android phone' : /iphone|ios|darwin/i.test(ua) ? 'iPhone' : /mozilla/i.test(ua) ? 'Web browser' : 'Device');
  const Icon = /browser|web|mozilla/i.test(name + ua) && !/android|okhttp/i.test(ua) ? Monitor : Smartphone;
  return { name, Icon };
}

function Profile({ userId }) {
  const { user: me } = useAuth();
  const { data, error, loading, reload } = useApi(`/admin/users/${userId}`);
  const act = useActions();
  const [tab, setTab] = useState('posts');
  const after = async (fn, ...args) => {
    if (await fn(...args)) reload();
  };

  if (!data) {
    return (
      <>
        <Link href="/users" className="btn ghost sm" style={{ marginBottom: 12 }}>
          <ArrowLeft size={14} /> All members
        </Link>
        <ErrorBox error={error} onRetry={reload} />
        {loading && <LoadingPage />}
      </>
    );
  }

  const { user: u, profile, counts, impact, badges, sessions, authEvents, actions, reports, posts } = data;
  const isMe = me?.id === u.id;
  const openReports = reports.filter((r) => r.status === 'OPEN').length;

  return (
    <>
      <Link href="/users" className="btn ghost sm" style={{ marginBottom: 12 }}>
        <ArrowLeft size={14} /> All members
      </Link>

      <div className="card" style={{ padding: 22, marginBottom: 16, position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 4, background: 'var(--gradient)' }} />
        <div className="row wrap" style={{ gap: 18, alignItems: 'flex-start' }}>
          <Avatar user={u} size={84} />
          <div style={{ flex: 1, minWidth: 240 }}>
            <div className="row wrap" style={{ gap: 8 }}>
              <h1 style={{ fontSize: 24 }}>{u.name}</h1>
              <StatusBadge value={u.status} />
              {u.role !== 'USER' && <StatusBadge value={u.role} />}
              {u.isPrivate && <Badge>Private account</Badge>}
              {u.online > 0 && (
                <Badge tone="green" icon={Wifi}>
                  Online now
                </Badge>
              )}
            </div>
            <div className="muted">
              @{u.username} · joined {date(u.createdAt)} · last active {ago(u.lastActiveAt)}
            </div>
            {u.bio && <p style={{ margin: '8px 0 0', whiteSpace: 'pre-wrap' }}>{u.bio}</p>}
            <div className="row wrap small muted" style={{ gap: 16, marginTop: 10 }}>
              <span>
                <strong style={{ color: 'var(--text)' }}>{num(u.followersCount)}</strong> followers
              </span>
              <span>
                <strong style={{ color: 'var(--text)' }}>{num(u.followingCount)}</strong> following
              </span>
              {profile?.city && <span>📍 {[profile.city, profile.state].filter(Boolean).join(', ')}</span>}
            </div>
          </div>
          <div className="row wrap" style={{ gap: 8, justifyContent: 'flex-end' }}>
            {u.status === 'ACTIVE' && (
              <a className="btn" href={`${PUBLIC_SITE}/user/${u.id}`} target="_blank" rel="noreferrer">
                <ExternalLink size={15} /> Public profile
              </a>
            )}
            {!isMe &&
              (u.status === 'SUSPENDED' ? (
                <button className="btn success" type="button" onClick={() => after(act.unsuspendUser, u)}>
                  <RotateCcw size={15} /> Restore account
                </button>
              ) : (
                u.role !== 'ADMIN' &&
                u.status !== 'PENDING_DELETION' && (
                  <button className="btn danger" type="button" onClick={() => after(act.suspendUser, u)}>
                    <Ban size={15} /> Suspend
                  </button>
                )
              ))}
          </div>
        </div>
      </div>

      {u.status === 'SUSPENDED' && (
        <div className="callout tone-red" style={{ marginBottom: 16 }}>
          <ShieldAlert size={18} />
          <div>This account is suspended: they can&apos;t log in, and their profile and posts are hidden. See the staff history below for why.</div>
        </div>
      )}
      {u.deletionScheduledAt && (
        <div className="callout tone-amber" style={{ marginBottom: 16 }}>
          <ShieldAlert size={18} />
          <div>
            This person asked to delete their account. It will be erased for good on <strong>{date(u.deletionScheduledAt)}</strong> unless they log in again before then.
          </div>
        </div>
      )}

      <div className="grid g-5" style={{ marginBottom: 16 }}>
        <Stat label="Posts" icon={FileText} tone="amber" value={counts.posts} />
        <Stat label="Comments" icon={MessageSquare} tone="blue" value={counts.comments} />
        <Stat label="Likes given" icon={Heart} tone="red" value={counts.postLikes} />
        <Stat label="Hours volunteered" icon={Hourglass} tone="teal" value={impact.hours} />
        <Stat label="People helped" icon={HeartHandshake} tone="violet" value={impact.beneficiaries} />
      </div>

      <div className="grid g-main">
        <div>
          <Tabs
            value={tab}
            onChange={setTab}
            options={[
              { value: 'posts', label: 'Posts', count: counts.posts },
              { value: 'reports', label: 'Reports about them', count: counts.reportsReceived },
              { value: 'history', label: 'Staff history', count: actions.length },
              { value: 'security', label: 'Login activity', count: authEvents.length },
              { value: 'devices', label: 'Devices', count: sessions.length },
            ]}
          />

          {tab === 'posts' && (
            <Card pad={false} right={<Link className="btn sm ghost" href={`/content/posts?authorId=${u.id}`}>See all</Link>} title="Latest posts">
              {posts.length === 0 ? (
                <Empty icon={FileText} title="No posts yet" />
              ) : (
                <div className="gallery" style={{ padding: 16, gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
                  {posts.map((p) => (
                    <Link key={p.id} href={`/content/posts/${p.id}`} className="tile">
                      <div className="img" style={{ aspectRatio: '1' }}>
                        {p.thumbnailUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.thumbnailUrl} alt="" />
                        ) : (
                          <div style={{ padding: '40px 12px 12px', color: '#ddd', fontSize: 13 }}>{p.title}</div>
                        )}
                        <span className="tag">
                          <StatusBadge value={p.status} />
                        </span>
                      </div>
                      <div className="meta">
                        <div className="ellipsis small" style={{ fontWeight: 600 }}>
                          {p.title}
                        </div>
                        <div className="faint small">
                          ♥ {p.likesCount} · 💬 {p.commentsCount}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </Card>
          )}

          {tab === 'reports' && (
            <Card title="Reports about this person or their content" pad={false}>
              {reports.length === 0 ? (
                <Empty icon={Flag} tone="green" title="No reports" text="Nobody has reported this person." />
              ) : (
                <div className="list" style={{ padding: '4px 20px' }}>
                  {reports.map((r) => (
                    <div key={r.id} className="list-item" style={{ alignItems: 'flex-start' }}>
                      <Badge tone="red">{title(r.type)}</Badge>
                      <div style={{ flex: 1 }}>
                        <div className="row" style={{ gap: 6 }}>
                          <strong>{REPORT_REASONS[r.reason] ?? title(r.reason)}</strong>
                          <StatusBadge value={r.status} />
                        </div>
                        {r.details && <div className="small muted">“{r.details}”</div>}
                        {r.resolution && <div className="small faint">Outcome: {r.resolution}</div>}
                      </div>
                      <span className="faint small">
                        @{r.reporter?.username ?? '—'} · {ago(r.createdAt)}
                      </span>
                    </div>
                  ))}
                  {openReports > 0 && (
                    <div style={{ padding: '12px 0' }}>
                      <Link className="btn sm" href="/moderation/reports">
                        Handle open reports
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </Card>
          )}

          {tab === 'history' && (
            <Card title="What staff did to this account" pad={false}>
              {actions.length === 0 ? (
                <Empty title="No staff actions" />
              ) : (
                <div className="list" style={{ padding: '4px 20px' }}>
                  {actions.map((a) => (
                    <div key={a.id} className="list-item" style={{ alignItems: 'flex-start' }}>
                      <div style={{ flex: 1 }}>
                        <strong>{ACTION_LABELS[a.action] ?? title(a.action)}</strong>
                        {a.metadata?.from && (
                          <span className="muted">
                            {' '}
                            ({title(a.metadata.from)} → {title(a.metadata.to)})
                          </span>
                        )}
                        {a.reason && <div className="small muted">“{a.reason}”</div>}
                      </div>
                      <span className="faint small">
                        {a.moderator ? `@${a.moderator.username}` : 'automatic'} · {dateTime(a.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {tab === 'security' && (
            <Card title="Login and account activity" sub="Last 25 events" pad={false}>
              {authEvents.length === 0 ? (
                <Empty title="No activity recorded" />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>What happened</th>
                        <th>IP address</th>
                        <th>Device</th>
                        <th>When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {authEvents.map((e) => (
                        <tr key={e.id}>
                          <td>
                            <Badge tone={DANGER_EVENTS.has(e.type) ? 'red' : 'gray'}>{EVENT_LABELS[e.type] ?? title(e.type)}</Badge>
                          </td>
                          <td className="mono">{e.ip ?? '—'}</td>
                          <td className="small muted ellipsis" style={{ maxWidth: 220 }} title={e.userAgent}>
                            {e.userAgent ?? '—'}
                          </td>
                          <td className="small muted">{dateTime(e.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {tab === 'devices' && (
            <Card
              title="Logged-in devices"
              sub="Phones and browsers where this person is signed in"
              right={
                sessions.length > 0 &&
                !isMe && (
                  <button className="btn sm danger" type="button" onClick={() => after(act.logoutAll, u)}>
                    <LogOut size={14} /> Sign out everywhere
                  </button>
                )
              }
            >
              {sessions.length === 0 ? (
                <Empty icon={Smartphone} title="Not logged in anywhere" />
              ) : (
                <div className="list">
                  {sessions.map((s) => {
                    const { name, Icon } = device(s);
                    return (
                      <div key={s.id} className="list-item">
                        <span className="icon tone-violet" style={{ width: 36, height: 36, borderRadius: 10, display: 'grid', placeItems: 'center' }}>
                          <Icon size={18} />
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600 }}>
                            {name} {s.platform && <Badge tone="teal">Notifications on ({s.platform})</Badge>}
                          </div>
                          <div className="faint small ellipsis">
                            {s.ip ?? 'unknown IP'} · signed in {date(s.createdAt)}
                          </div>
                        </div>
                        <span className="small muted">used {ago(s.lastUsedAt)}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          )}
        </div>

        <div className="stack">
          <Card title="Account">
            <KV
              items={[
                [
                  'Email',
                  u.email ? (
                    <span className="row" style={{ gap: 4 }}>
                      {u.email} {u.emailVerified ? <BadgeCheck size={14} color="var(--green)" /> : <Badge tone="amber">not verified</Badge>}
                    </span>
                  ) : null,
                ],
                ['Phone', u.phone],
                ['Signs in with', [u.hasGoogle && 'Google', u.email && 'Email', u.phone && 'Phone'].filter(Boolean).join(', ')],
                ['Date of birth', u.dateOfBirth ? date(u.dateOfBirth) : null],
                ['Last login', u.lastLoginAt ? dateTime(u.lastLoginAt) : 'never'],
                ['Failed logins', u.failedLoginCount ? <Badge tone="red">{u.failedLoginCount}</Badge> : '0'],
                u.lockedUntil && new Date(u.lockedUntil) > new Date() ? ['Locked until', dateTime(u.lockedUntil)] : null,
                ['Terms accepted', u.termsAcceptedAt ? date(u.termsAcceptedAt) : null],
                ['Who sees activities', title(u.activityVisibility)],
                ['Blocked by', `${num(counts.blocksReceived)} people`],
                ['Muted by', `${num(counts.mutesReceived)} people`],
                ['User ID', <span key="id" className="mono">{u.id}</span>],
              ]}
            />
          </Card>

          <Card title="Volunteer profile">
            {profile ? (
              <KV
                items={[
                  ['Gender', profile.gender],
                  ['Location', [profile.city, profile.state, profile.country].filter(Boolean).join(', ') || null],
                  ['Education', [profile.qualification, profile.fieldOfStudy].filter(Boolean).join(' · ') || null],
                  ['Causes', profile.preferredAreas?.join(', ') || null],
                  ['Skills', profile.skills?.join(', ') || null],
                  ['Available', profile.availability?.join(', ') || null],
                  ['Volunteering type', profile.volunteeringTypes?.join(', ') || null],
                ]}
              />
            ) : (
              <div className="faint small">They haven&apos;t filled in their volunteer profile.</div>
            )}
          </Card>

          {badges.length > 0 && (
            <Card title="Badges earned">
              <div className="chips">
                {badges.map((b) => (
                  <Badge key={b.badgeId} tone="violet" icon={Award}>
                    {title(b.badgeId)}
                  </Badge>
                ))}
              </div>
            </Card>
          )}

          {!isMe && (
            <Card title="Account tools" sub="Each action is saved in the audit log">
              <div className="stack" style={{ gap: 8 }}>
                <RoleControl user={u} onChanged={reload} />
                {u.email && !u.emailVerified && (
                  <button className="btn" type="button" onClick={() => after(act.verifyEmail, u)}>
                    <MailCheck size={15} /> Mark email as verified
                  </button>
                )}
                {sessions.length > 0 && (
                  <button className="btn" type="button" onClick={() => after(act.logoutAll, u)}>
                    <LogOut size={15} /> Sign out of all devices
                  </button>
                )}
                {u.avatarUrl && (
                  <button className="btn" type="button" onClick={() => after(act.clearProfile, u, 'avatar')}>
                    <ImageOff size={15} /> Remove profile photo
                  </button>
                )}
                {u.bio && (
                  <button className="btn" type="button" onClick={() => after(act.clearProfile, u, 'bio')}>
                    <TextCursor size={15} /> Clear bio
                  </button>
                )}
                <Link className="btn" href={`/content/comments?authorId=${u.id}`}>
                  <MessageSquare size={15} /> See their comments
                </Link>
                <Link className="btn" href={`/audit?targetId=${u.id}`}>
                  <KeyRound size={15} /> Full audit trail
                </Link>
              </div>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

function RoleControl({ user, onChanged }) {
  const act = useActions();
  const current = user.role.toLowerCase();
  return (
    <div className="row" style={{ gap: 8 }}>
      <UserCog size={16} className="faint" />
      <span className="small" style={{ flex: 1 }}>
        Role
      </span>
      <select
        className="select"
        value={current}
        onChange={async (e) => {
          const role = e.target.value;
          const done = await act.setRole(user, role);
          if (done) onChanged();
          else e.target.value = current;
        }}
      >
        <option value="user">Member</option>
        <option value="reviewer">Reviewer</option>
        <option value="admin">Admin</option>
      </select>
    </div>
  );
}

export default function UserPage({ params }) {
  const { userId } = use(params);
  return (
    <AdminOnly>
      <Profile userId={userId} />
    </AdminOnly>
  );
}
