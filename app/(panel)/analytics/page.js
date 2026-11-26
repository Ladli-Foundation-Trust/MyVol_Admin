'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BarChart3, Download, FileText, Flag, Heart, HeartHandshake, Hourglass, MessageSquare, UserPlus, Users, CircleDashed } from 'lucide-react';
import { useApi } from '@/lib/useApi';
import { useAuth } from '@/lib/auth';
import { compact, downloadCsv, num, REPORT_REASONS, shortDay, title } from '@/lib/format';
import { BarList, Card, Delta, Empty, ErrorBox, LoadingPage, PageHead, Person, Seg, Stat, Tabs, Thumb } from '@/components/ui';
import { DailyBars, Donut, HBars, Legend, PALETTE, TrendChart } from '@/components/charts';

const RANGES = [
  { value: 7, label: '7 days' },
  { value: 30, label: '30 days' },
  { value: 90, label: '3 months' },
  { value: 365, label: '1 year' },
];

const pctOf = (a, b) => (b ? Math.round((a / b) * 100) : 0);

export default function Analytics() {
  const { isAdmin } = useAuth();
  const [days, setDays] = useState(30);
  const [tab, setTab] = useState('growth');
  const { data, error, loading, reload } = useApi('/admin/analytics', { days });

  const exportDaily = () =>
    downloadCsv(`myvol-daily-${days}d.csv`, data.daily, [
      { label: 'Date', value: (r) => r.date },
      { label: 'Active people', value: (r) => r.active },
      { label: 'New members', value: (r) => r.signups },
      { label: 'Logins', value: (r) => r.logins },
      { label: 'Posts', value: (r) => r.posts },
      { label: 'Comments', value: (r) => r.comments },
      { label: 'Likes', value: (r) => r.likes },
      { label: 'Follows', value: (r) => r.follows },
      { label: 'Stories', value: (r) => r.stories },
      { label: 'Reports', value: (r) => r.reports },
    ]);

  return (
    <>
      <PageHead
        icon={BarChart3}
        title="Analytics"
        desc="How MyVol is growing, who uses it, what they post and whether they stay. Every number compares the chosen period with the period just before it."
        actions={
          <>
            <Seg value={days} onChange={(v) => setDays(Number(v))} options={RANGES} />
            {data && (
              <button className="btn" type="button" onClick={exportDaily}>
                <Download size={15} /> Download CSV
              </button>
            )}
          </>
        }
      />
      <ErrorBox error={error} onRetry={reload} />
      {!data ? (
        loading && <LoadingPage />
      ) : (
        <div style={{ opacity: loading ? 0.6 : 1, transition: 'opacity .2s' }}>
          <div className="grid g-4">
            <Stat label="New members" icon={UserPlus} value={data.totals.signups.value} foot={<><Delta value={data.totals.signups.change} /> vs previous {days} days</>} />
            <Stat label="Avg. active per day" icon={Users} tone="green" value={data.avgDailyActive} help="Average number of people who did something in the app each day." foot={<>{num(data.daily.at(-1)?.active ?? 0)} today</>} />
            <Stat label="Posts" icon={FileText} tone="amber" value={data.totals.posts.value} foot={<><Delta value={data.totals.posts.change} /> vs previous</>} />
            <Stat label="Comments" icon={MessageSquare} tone="blue" value={data.totals.comments.value} foot={<><Delta value={data.totals.comments.change} /> vs previous</>} />
            <Stat label="Likes" icon={Heart} tone="red" value={data.totals.likes.value} foot={<><Delta value={data.totals.likes.change} /> vs previous</>} />
            <Stat label="Hours volunteered" icon={Hourglass} tone="teal" value={data.totals.hours.value} help="Sum of the hours members entered on live posts in this period." foot={<><Delta value={data.totals.hours.change} /> vs previous</>} />
            <Stat label="People helped" icon={HeartHandshake} tone="violet" value={data.totals.beneficiaries.value} help="Sum of the beneficiaries members entered on live posts in this period." foot={<><Delta value={data.totals.beneficiaries.change} /> vs previous</>} />
            <Stat label="Reports received" icon={Flag} tone="gray" value={data.totals.reports.value} help="Fewer is better. Includes bug reports from the app." foot={<><Delta value={data.totals.reports.change} invert /> vs previous</>} />
          </div>

          <div className="mt">
            <Tabs
              value={tab}
              onChange={setTab}
              options={[
                { value: 'growth', label: 'Growth & activity' },
                { value: 'audience', label: 'Audience' },
                { value: 'content', label: 'Content & impact' },
                { value: 'retention', label: 'Do people stay?' },
                { value: 'moderation', label: 'Safety' },
              ]}
            />
          </div>

          {tab === 'growth' && <Growth data={data} />}
          {tab === 'audience' && <Audience data={data} />}
          {tab === 'content' && <Content data={data} isAdmin={isAdmin} />}
          {tab === 'retention' && <Retention data={data} />}
          {tab === 'moderation' && <Safety data={data} isAdmin={isAdmin} />}
        </div>
      )}
    </>
  );
}

function Growth({ data }) {
  const activity = [
    { key: 'posts', label: 'Posts' },
    { key: 'comments', label: 'Comments' },
    { key: 'likes', label: 'Likes' },
    { key: 'follows', label: 'Follows' },
    { key: 'stories', label: 'Stories' },
  ];
  return (
    <div className="stack">
      <Card title="People" sub="Active people, new members and logins per day" help="Active = opened the app or did anything (post, like, comment, follow, watch).">
        <TrendChart
          data={data.daily}
          series={[
            { key: 'active', label: 'Active people' },
            { key: 'signups', label: 'New members' },
            { key: 'logins', label: 'Logins' },
          ]}
        />
        <Legend
          series={[
            { key: 'active', label: 'Active people' },
            { key: 'signups', label: 'New members' },
            { key: 'logins', label: 'Logins' },
          ]}
        />
      </Card>
      <Card title="What people do" sub="Everything created per day, stacked">
        <DailyBars data={data.daily} series={activity} />
        <Legend series={activity} />
      </Card>
      <Card title="Day by day" sub="The same numbers as a table (newest first)" pad={false}>
        <div className="table-wrap" style={{ maxHeight: 380, overflowY: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Day</th>
                <th className="num">Active</th>
                <th className="num">New members</th>
                <th className="num">Posts</th>
                <th className="num">Comments</th>
                <th className="num">Likes</th>
                <th className="num">Follows</th>
                <th className="num">Stories</th>
                <th className="num">Reports</th>
              </tr>
            </thead>
            <tbody>
              {[...data.daily].reverse().map((d) => (
                <tr key={d.date}>
                  <td>{shortDay(d.date)}</td>
                  {['active', 'signups', 'posts', 'comments', 'likes', 'follows', 'stories', 'reports'].map((k) => (
                    <td key={k} className="num">
                      {d[k] ? num(d[k]) : <span className="faint">0</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Audience({ data }) {
  const a = data.audience;
  return (
    <div className="stack">
      <div className="grid g-3">
        <Card title="How people sign up">
          <Donut items={a.signupMethod} height={150} />
        </Card>
        <Card title="Gender" help="From the optional Profile Details screen. Most people don't fill it in.">
          <Donut items={a.gender} height={150} />
        </Card>
        <Card title="Phones with notifications on" help="Signed-in devices that registered for push notifications, by platform.">
          {a.platforms.length ? <Donut items={a.platforms.map((p) => ({ label: title(p.label), n: p.n }))} height={150} /> : <Empty title="No devices yet" />}
        </Card>
      </div>
      <div className="grid g-2">
        <Card title="Age groups" sub="From date of birth at sign-up">
          <HBars items={a.age} color={PALETTE} />
        </Card>
        <Card title="Top cities" sub="From profiles">
          <BarList items={a.cities} color="var(--chart-2)" />
        </Card>
        <Card title="Causes people care about" sub="“Preferred areas” on profiles">
          <BarList items={a.causes} color="var(--chart-1)" labelWidth={180} />
        </Card>
        <Card title="Top skills" sub="What volunteers say they can do">
          <BarList items={a.skills} color="var(--chart-3)" labelWidth={180} />
        </Card>
      </div>
      <div className="grid g-3">
        <Stat label="Email verified" value={`${pctOf(a.emailVerified.verified, a.emailVerified.total)}%`} tone="green" foot={`${num(a.emailVerified.verified)} of ${num(a.emailVerified.total)} accounts`} />
        <Stat label="Private accounts" value={`${pctOf(a.privateAccounts.count, a.privateAccounts.total)}%`} tone="violet" foot={`${num(a.privateAccounts.count)} accounts approve their followers`} />
        <Card title="Top states">
          <BarList items={a.states} color="var(--chart-5)" />
        </Card>
      </div>
    </div>
  );
}

function Content({ data, isAdmin }) {
  const c = data.content;
  return (
    <div className="stack">
      <div className="grid g-3">
        <Card title="Type of posts" sub={`Posted in the last ${data.range.days} days`}>
          {c.mediaMix.length ? <Donut items={c.mediaMix} height={150} /> : <Empty title="No posts yet" />}
        </Card>
        <Stat label="Likes per post" value={c.perPost.likes} tone="red" icon={Heart} help="Likes in this period divided by posts in this period." />
        <Stat label="Comments per post" value={c.perPost.comments} tone="blue" icon={MessageSquare} />
      </div>
      <Card title="Impact by cause" sub="Live activities posted in this period" pad={false}>
        {c.categories.length === 0 ? (
          <Empty title="No activities in this period" />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Cause</th>
                  <th className="num">Activities</th>
                  <th className="num">Hours</th>
                  <th className="num">People helped</th>
                  <th style={{ width: '35%' }}>Share of activities</th>
                </tr>
              </thead>
              <tbody>
                {c.categories.map((row, i) => {
                  const max = Math.max(...c.categories.map((x) => x.posts));
                  return (
                    <tr key={row.category}>
                      <td>
                        <Link href={`/content/posts?category=${encodeURIComponent(row.category)}`} style={{ fontWeight: 600 }}>
                          {row.category}
                        </Link>
                      </td>
                      <td className="num">{num(row.posts)}</td>
                      <td className="num">{num(row.hours)}</td>
                      <td className="num">{num(row.beneficiaries)}</td>
                      <td>
                        <div className="bar-track">
                          <div className="bar-fill" style={{ width: `${(row.posts / max) * 100}%`, background: PALETTE[i % PALETTE.length] }} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <div className="grid g-2">
        <Card title="Top posts" sub="Most engagement in this period">
          {c.topPosts.length === 0 ? (
            <Empty title="No posts" />
          ) : (
            <div className="list">
              {c.topPosts.map((p) => (
                <Link key={p.id} href={`/content/posts/${p.id}`} className="list-item">
                  <Thumb url={p.thumbnailUrl} video={p.isReel} size={42} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="ellipsis" style={{ fontWeight: 600 }}>
                      {p.title}
                    </div>
                    <div className="faint small">@{p.author?.username}</div>
                  </div>
                  <span className="small muted">
                    ♥ {compact(p.likesCount)} · 💬 {compact(p.commentsCount)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Card>
        <Card title="Top volunteers" sub="Most live activities in this period">
          {c.topCreators.length === 0 ? (
            <Empty title="No activities" />
          ) : (
            <div className="list">
              {c.topCreators.map((t) => (
                <div key={t.user.id} className="list-item">
                  <Person user={t.user} isAdmin={isAdmin} size={30} />
                  <span className="small" style={{ marginLeft: 'auto', textAlign: 'right' }}>
                    <strong>{num(t.posts)}</strong> posts
                    <div className="faint">
                      {num(t.hours)} h · {num(t.beneficiaries)} helped
                    </div>
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
      <Card title="Most used hashtags" right={<Link className="btn sm ghost" href="/content/hashtags">All hashtags</Link>}>
        <BarList items={c.hashtags.map((h) => ({ label: `#${h.name}`, n: h.postsCount }))} color="var(--chart-6)" />
      </Card>
    </div>
  );
}

function Retention({ data }) {
  const rows = data.retention;
  return (
    <div className="stack">
      <Card
        title="Do new members stay?"
        sub="People grouped by the week they joined"
        help="“Still active” = used the app in the last 7 days. “Posted” = shared at least one activity, ever. Higher is better."
        pad={false}
      >
        {rows.length === 0 ? (
          <Empty title="No sign-ups in the last 8 weeks" />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Joined in week of</th>
                  <th className="num">Joined</th>
                  <th>Still active (last 7 days)</th>
                  <th>Posted at least once</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.week}>
                    <td style={{ fontWeight: 600 }}>{shortDay(r.week)}</td>
                    <td className="num">{num(r.joined)}</td>
                    <td>
                      <RateBar rate={r.activeRate} n={r.active} color="var(--chart-2)" />
                    </td>
                    <td>
                      <RateBar rate={r.postedRate} n={r.posted} color="var(--chart-1)" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <div className="callout tone-blue">
        <CircleDashed size={18} />
        <div>
          <strong>How to read this:</strong> if a week shows 40% still active, 4 in every 10 people who joined that week opened MyVol in the last 7 days. Older weeks are naturally lower. A sudden drop for a recent week can mean sign-up or first-use problems.
        </div>
      </div>
    </div>
  );
}

function RateBar({ rate, n, color }) {
  return (
    <div className="row" style={{ gap: 10 }}>
      <div className="bar-track" style={{ flex: 1, maxWidth: 260 }}>
        <div className="bar-fill" style={{ width: `${rate}%`, background: color }} />
      </div>
      <strong style={{ width: 42 }}>{rate}%</strong>
      <span className="faint small">({num(n)})</span>
    </div>
  );
}

function Safety({ data, isAdmin }) {
  const m = data.moderation;
  return (
    <div className="stack">
      <div className="grid g-3">
        <Stat label="Average time to close a report" value={m.avgResolveHours ? `${m.avgResolveHours} h` : '—'} tone="amber" help="From when someone reports something to when staff close it. Lower is better." />
        <Stat label="Reports closed" value={m.resolved} tone="green" />
        <Card title="What gets reported">
          <Donut items={m.types.map((t) => ({ label: title(t.label), n: t.n }))} height={130} />
        </Card>
      </div>
      <div className="grid g-2">
        <Card title="Why people report" sub={`Posts, comments, stories and accounts, last ${data.range.days} days`}>
          <BarList items={m.reasons.map((r) => ({ label: REPORT_REASONS[r.label] ?? title(r.label), n: r.n }))} color="var(--chart-4)" labelWidth={170} />
        </Card>
        <Card title="Staff actions" sub="Who handled the most">
          {m.byModerator.length === 0 ? (
            <Empty title="No staff actions in this period" />
          ) : (
            <div className="list">
              {m.byModerator.map((row, i) => (
                <div key={row.moderator?.id ?? `auto-${i}`} className="list-item">
                  {row.moderator ? <Person user={row.moderator} isAdmin={isAdmin} size={30} /> : <span className="muted">Automatic (report limit)</span>}
                  <strong style={{ marginLeft: 'auto' }}>{num(row.n)}</strong>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
