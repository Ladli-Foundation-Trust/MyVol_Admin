'use client';

import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  ClipboardCheck,
  Clock,
  FileText,
  Flag,
  Heart,
  HeartHandshake,
  MessageSquare,
  MessageSquareWarning,
  Radio,
  RefreshCw,
  UserPlus,
  Users,
  Waves,
  Film,
} from 'lucide-react';
import { useApi } from '@/lib/useApi';
import { useAuth } from '@/lib/auth';
import { ACTION_LABELS, ago, compact, num, REPORT_REASONS, title } from '@/lib/format';
import { Badge, Card, Empty, ErrorBox, HelpTip, LoadingPage, PageHead, Person, Stat, Thumb } from '@/components/ui';
import { Donut, Legend, Sparkline, TrendChart } from '@/components/charts';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

function Attention({ href, n, label, icon: Icon, tone }) {
  return (
    <Link href={href} className="attention">
      <span className={`icon tone-${n > 0 ? tone : 'gray'}`} style={{ width: 42, height: 42, borderRadius: 12, display: 'grid', placeItems: 'center' }}>
        <Icon size={20} />
      </span>
      <div style={{ flex: 1 }}>
        <div className="n">{num(n)}</div>
        <div className="t">{label}</div>
      </div>
      <ArrowRight size={18} className="faint" />
    </Link>
  );
}

export default function Overview() {
  const { user, isAdmin } = useAuth();
  const { data, error, loading, reload } = useApi('/admin/overview');

  if (!data) {
    return (
      <>
        <PageHead title={`${greeting()}, ${user?.name?.split(' ')[0] ?? ''}`} desc="Here is what is happening on MyVol." />
        <ErrorBox error={error} onRetry={reload} />
        {loading && <LoadingPage />}
      </>
    );
  }

  const d = data;
  const total = (k) => d.daily.reduce((s, x) => s + x[k], 0);
  const waiting = d.queues.pendingPosts + d.queues.openReports + d.queues.rippleQueue;

  return (
    <>
      <PageHead
        title={`${greeting()}, ${user?.name?.split(' ')[0] ?? ''} 👋`}
        desc={waiting > 0 ? `${num(waiting)} thing${waiting === 1 ? '' : 's'} need${waiting === 1 ? 's' : ''} a person to look at them. Start with the boxes below.` : 'Everything is reviewed. Nice work! Here is how MyVol is doing.'}
        actions={
          <button className="btn" type="button" onClick={reload} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'spin' : ''} /> Refresh
          </button>
        }
      />

      <div className="grid g-4" style={{ marginBottom: 16 }}>
        <Attention href="/moderation/review" n={d.queues.pendingPosts} label="Posts waiting for review" icon={ClipboardCheck} tone="amber" />
        <Attention href="/moderation/reports" n={d.queues.openReports} label="Open reports" icon={Flag} tone="red" />
        <Attention href="/moderation/ripple" n={d.queues.rippleQueue} label="Ripple links to check" icon={Waves} tone="blue" />
        <Attention href="/moderation/feedback" n={d.queues.openProblems} label="Bug reports & ideas" icon={MessageSquareWarning} tone="violet" />
      </div>

      <div className="grid g-4">
        <Stat
          label="Members"
          icon={Users}
          value={d.users.total}
          help="Every account ever created, including suspended and deactivated ones."
          foot={
            <>
              <strong style={{ color: 'var(--green)' }}>+{num(d.users.new7d)}</strong> this week · +{num(d.users.newToday)} today
            </>
          }
          spark={<Sparkline data={d.daily} dataKey="signups" />}
          href={isAdmin ? '/users' : undefined}
        />
        <Stat
          label="Active this week"
          icon={Activity}
          tone="green"
          value={d.activeUsers.week}
          help="People who opened the app in the last 7 days. Today and 30-day numbers are below."
          foot={
            <>
              {num(d.activeUsers.day)} today · {num(d.activeUsers.month)} this month
            </>
          }
          spark={<Sparkline data={d.daily} dataKey="active" color="var(--chart-2)" />}
        />
        <Stat
          label="Online right now"
          icon={Radio}
          tone="teal"
          value={d.online.users}
          help="People with the app open at this moment (connected for live notifications)."
          foot={<>{num(d.online.devices)} device{d.online.devices === 1 ? '' : 's'} connected</>}
        />
        <Stat
          label="Activities posted"
          icon={FileText}
          tone="amber"
          value={d.posts.total}
          help="All posts and reels, live or not."
          foot={
            <>
              {num(d.posts.byStatus.APPROVED ?? 0)} live · {num(d.posts.reels)} reels
            </>
          }
          spark={<Sparkline data={d.daily} dataKey="posts" color="var(--chart-3)" />}
          href="/content/posts"
        />
      </div>

      <div className="impact-band mt">
        <div className="row wrap" style={{ gap: 36 }}>
          <div>
            <div className="lbl">
              <HeartHandshake size={14} style={{ verticalAlign: -2 }} /> Volunteer impact (all live activities)
            </div>
            <div style={{ opacity: 0.85, fontSize: 13, marginTop: 2 }}>What MyVol members say they have done</div>
          </div>
          <div>
            <div className="big">{compact(d.impact.hours)}</div>
            <div className="lbl">hours volunteered</div>
          </div>
          <div>
            <div className="big">{compact(d.impact.beneficiaries)}</div>
            <div className="lbl">people helped</div>
          </div>
          <div>
            <div className="big">{compact(d.impact.activities)}</div>
            <div className="lbl">activities shared</div>
          </div>
          <div>
            <div className="big">{compact(d.engagement.likes)}</div>
            <div className="lbl">likes given</div>
          </div>
        </div>
      </div>

      <div className="grid g-main mt">
        <Card
          title="Last 30 days"
          sub={`${num(total('signups'))} new members · ${num(total('posts'))} posts · ${num(total('comments'))} comments`}
          help="Each point is one day. Hover the chart to see the exact numbers."
          right={
            <Link className="btn sm" href="/analytics">
              Full analytics <ArrowRight size={14} />
            </Link>
          }
        >
          <TrendChart
            data={d.daily}
            series={[
              { key: 'active', label: 'Active people' },
              { key: 'signups', label: 'New members' },
              { key: 'posts', label: 'Posts' },
              { key: 'comments', label: 'Comments' },
            ]}
            type="line"
          />
          <Legend
            series={[
              { key: 'active', label: 'Active people' },
              { key: 'signups', label: 'New members' },
              { key: 'posts', label: 'Posts' },
              { key: 'comments', label: 'Comments' },
            ]}
          />
        </Card>
        <Card title="Causes people volunteer for" sub="Live activities by category" help="Which kind of volunteering members post about most.">
          {d.categories.length ? <Donut items={d.categories.map((c) => ({ label: c.category, n: c.count }))} height={170} /> : <Empty title="No activities yet" />}
        </Card>
      </div>

      <div className="grid g-2 mt">
        <Card title="Top posts this month" sub="Most liked, commented, saved and shared" right={<Link className="btn sm ghost" href="/content/posts?sort=likes">See all</Link>}>
          {d.topPosts.length === 0 ? (
            <Empty icon={FileText} title="No posts in the last 30 days" />
          ) : (
            <div className="list">
              {d.topPosts.map((p, i) => (
                <Link key={p.id} href={`/content/posts/${p.id}`} className="list-item">
                  <span className="faint" style={{ width: 16, fontWeight: 700 }}>
                    {i + 1}
                  </span>
                  <Thumb url={p.thumbnailUrl} video={p.isReel} size={46} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="ellipsis" style={{ fontWeight: 600 }}>
                      {p.title}
                    </div>
                    <div className="faint small">
                      @{p.author?.username} · {p.category}
                    </div>
                  </div>
                  <div className="row small muted" style={{ gap: 12 }}>
                    <span className="row" style={{ gap: 4 }}>
                      <Heart size={13} /> {compact(p.likesCount)}
                    </span>
                    <span className="row" style={{ gap: 4 }}>
                      <MessageSquare size={13} /> {compact(p.commentsCount)}
                    </span>
                    {p.isReel && (
                      <span className="row" style={{ gap: 4 }}>
                        <Film size={13} /> {compact(p.viewsCount)}
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
        <Card title="Most active volunteers" sub="Live activities posted in the last 30 days">
          {d.topCreators.length === 0 ? (
            <Empty icon={Users} title="No activities yet" />
          ) : (
            <div className="list">
              {d.topCreators.map((c) => (
                <div key={c.user.id} className="list-item">
                  <Person user={c.user} isAdmin={isAdmin} sub={`${num(c.user.followersCount)} followers`} />
                  <div style={{ marginLeft: 'auto', textAlign: 'right' }} className="small">
                    <div>
                      <strong>{num(c.posts)}</strong> posts
                    </div>
                    <div className="faint">
                      {num(c.hours)} h · {num(c.beneficiaries)} helped
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid g-3 mt">
        <Card title="Newest members" right={isAdmin && <Link className="btn sm ghost" href="/users">All members</Link>}>
          <div className="list">
            {d.newestUsers.map((u) => (
              <div key={u.id} className="list-item">
                <Person user={u} isAdmin={isAdmin} size={30} />
                <span className="faint small" style={{ marginLeft: 'auto', whiteSpace: 'nowrap' }}>
                  <UserPlus size={12} style={{ verticalAlign: -1 }} /> {ago(u.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Latest open reports" right={<Link className="btn sm ghost" href="/moderation/reports">Open queue</Link>}>
          {d.latestReports.length === 0 ? (
            <Empty icon={Flag} tone="green" title="No open reports" text="Nobody has reported anything new." />
          ) : (
            <div className="list">
              {d.latestReports.map((r) => (
                <Link key={r.id} href={r.type === 'problem' ? '/moderation/feedback' : '/moderation/reports'} className="list-item">
                  <Badge tone={r.type === 'problem' ? 'violet' : 'red'}>{title(r.type)}</Badge>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="ellipsis" style={{ fontWeight: 600 }}>
                      {REPORT_REASONS[r.reason] ?? title(r.reason)}
                    </div>
                    <div className="faint small ellipsis">{r.details || `by @${r.reporter?.username ?? 'unknown'}`}</div>
                  </div>
                  <span className="faint small">{ago(r.createdAt)}</span>
                </Link>
              ))}
            </div>
          )}
        </Card>
        <Card title="Recent staff actions" right={isAdmin && <Link className="btn sm ghost" href="/audit">Audit log</Link>}>
          {d.recentActions.length === 0 ? (
            <Empty icon={Clock} title="No actions yet" />
          ) : (
            <div className="list">
              {d.recentActions.map((a) => (
                <div key={a.id} className="list-item">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600 }}>{ACTION_LABELS[a.action] ?? title(a.action)}</div>
                    <div className="faint small ellipsis">
                      {a.moderator ? `by @${a.moderator.username}` : 'automatic'}
                      {a.reason ? ` · “${a.reason}”` : ''}
                    </div>
                  </div>
                  <span className="faint small">{ago(a.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid g-4 mt">
        <Stat label="Comments" icon={MessageSquare} tone="blue" value={d.engagement.comments} compactValue />
        <Stat label="Likes" icon={Heart} tone="red" value={d.engagement.likes} compactValue />
        <Stat label="Follows" icon={Users} tone="teal" value={d.engagement.follows} compactValue />
        <Stat label="Live stories" icon={Radio} tone="violet" value={d.engagement.liveStories} help="Stories disappear after 24 hours." href="/content/stories" />
      </div>
    </>
  );
}
