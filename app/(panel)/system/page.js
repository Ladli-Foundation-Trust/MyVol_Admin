'use client';

import { AlertTriangle, CheckCircle2, Clock, Cpu, Database, HardDrive, MemoryStick, Radio, RefreshCw, Server, XCircle } from 'lucide-react';
import { useApi } from '@/lib/useApi';
import { bytes, dateTime, duration, num } from '@/lib/format';
import { Badge, Callout, Card, ErrorBox, KV, LoadingPage, PageHead, Stat } from '@/components/ui';
import { Donut } from '@/components/charts';
import { AdminOnly } from '@/components/Shell';

const TABLE_NAMES = {
  users: 'Accounts',
  posts: 'Posts',
  post_media: 'Post photos & videos',
  comments: 'Comments',
  post_likes: 'Likes',
  post_views: 'Video views',
  post_saves: 'Saves',
  follows: 'Follows',
  notifications: 'Notifications',
  sessions: 'Logged-in devices',
  refresh_tokens: 'Login tokens',
  auth_events: 'Security log',
  stories: 'Stories',
  story_views: 'Story views',
  reports: 'Reports',
  moderation_actions: 'Audit log',
  hashtags: 'Hashtags',
  profiles: 'Volunteer profiles',
};

function System() {
  const { data, error, loading, reload } = useApi('/admin/system');

  if (!data) {
    return (
      <>
        <PageHead icon={Server} title="System health" desc="Is everything working?" />
        <ErrorBox error={error} onRetry={reload} />
        {loading && <LoadingPage />}
      </>
    );
  }

  const s = data.server;
  const memPct = Math.round(((s.memory.systemTotal - s.memory.systemFree) / s.memory.systemTotal) * 100);
  const problems = data.services.filter((x) => !x.ok || x.warn);
  const danger = data.config.filter((c) => c.danger);

  return (
    <>
      <PageHead
        icon={Server}
        title="System health"
        desc="A quick check that the server, database, file storage and outside services (email, SMS, push) are working. Share this page with a developer if something is red."
        actions={
          <button className="btn" type="button" onClick={reload} disabled={loading}>
            <RefreshCw size={15} /> Check again
          </button>
        }
      />

      <div className="card card-pad" style={{ marginBottom: 16, display: 'flex', gap: 14, alignItems: 'center' }}>
        <span className={`icon tone-${problems.some((p) => !p.ok) || danger.length ? 'amber' : 'green'}`} style={{ width: 48, height: 48, borderRadius: 14, display: 'grid', placeItems: 'center' }}>
          {problems.some((p) => !p.ok) || danger.length ? <AlertTriangle size={24} /> : <CheckCircle2 size={24} />}
        </span>
        <div>
          <h2 style={{ fontSize: 18 }}>{problems.some((p) => !p.ok) || danger.length ? 'Running, with things to fix before launch' : 'All systems working'}</h2>
          <div className="muted small">
            API answered and the database replied in {data.database.latencyMs} ms · checked {dateTime(s.time)} ({s.timezone})
          </div>
        </div>
      </div>

      {danger.map((c) => (
        <div key={c.key} style={{ marginBottom: 12 }}>
          <Callout tone="red" icon={AlertTriangle}>
            <strong>{c.label}</strong> is ON (<span className="mono">{c.key}</span>). Turn it off before real people use the app.
          </Callout>
        </div>
      ))}

      <div className="grid g-4">
        <Stat label="Server running for" icon={Clock} tone="green" value={duration(s.uptimeSeconds)} foot={`since ${dateTime(new Date(Date.now() - s.uptimeSeconds * 1000))}`} />
        <Stat label="Database size" icon={Database} tone="violet" value={bytes(data.database.bytes)} foot={`${num(data.database.connections)} open connections`} />
        <Stat label="Uploaded files" icon={HardDrive} tone="amber" value={bytes(data.storage.totalBytes)} foot={`${num(data.storage.files)} files${data.storage.truncated ? '+ (partial count)' : ''}`} />
        <Stat label="Live connections" icon={Radio} tone="teal" value={data.realtime.users} foot={`${num(data.realtime.devices)} devices connected for notifications`} />
      </div>

      <div className="grid g-2 mt">
        <Card title="Outside services" sub="What the app needs from other companies">
          <div className="list">
            {data.services.map((x) => (
              <div key={x.key} className="list-item">
                {x.ok && !x.warn ? <CheckCircle2 size={20} color="var(--green)" /> : x.ok ? <AlertTriangle size={20} color="var(--amber)" /> : <XCircle size={20} color="var(--red)" />}
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{x.label}</div>
                  <div className="faint small">{x.detail}</div>
                </div>
                <Badge tone={x.ok && !x.warn ? 'green' : x.ok ? 'amber' : 'red'}>{x.ok && !x.warn ? 'Working' : x.ok ? 'Works, needs upgrade' : 'Not set up'}</Badge>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Server">
          <KV
            items={[
              ['Mode', <Badge key="m" tone={s.nodeEnv === 'production' ? 'green' : 'amber'}>{s.nodeEnv}</Badge>],
              ['Public address', <span key="u" className="mono">{s.publicBaseUrl}</span>],
              ['Node.js', s.node],
              ['Operating system', s.platform],
              ['Processors', s.cpus],
              ['Machine running for', duration(s.hostUptimeSeconds)],
              [
                'Memory',
                <div key="mem" style={{ width: '100%' }}>
                  <div className="bar-track" style={{ marginTop: 6 }}>
                    <div className="bar-fill" style={{ width: `${memPct}%`, background: memPct > 85 ? 'var(--red)' : 'var(--primary)' }} />
                  </div>
                  <div className="faint small">
                    Machine {memPct}% used ({bytes(s.memory.systemTotal - s.memory.systemFree)} of {bytes(s.memory.systemTotal)}) · API uses {bytes(s.memory.rss)}
                  </div>
                </div>,
              ],
              ['Database', <span key="db" className="small">{data.database.version?.split(',')[0]}</span>],
            ]}
          />
        </Card>
      </div>

      <div className="grid g-2 mt">
        <Card title="What takes space in the database" pad={false}>
          <div className="table-wrap" style={{ maxHeight: 420, overflowY: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th className="num">Rows</th>
                  <th className="num">Size</th>
                </tr>
              </thead>
              <tbody>
                {data.database.tables.map((t) => (
                  <tr key={t.name}>
                    <td>
                      {TABLE_NAMES[t.name] ?? t.name} <span className="faint mono">{TABLE_NAMES[t.name] ? t.name : ''}</span>
                    </td>
                    <td className="num">{num(t.rows)}</td>
                    <td className="num">{bytes(t.bytes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Uploaded files by folder" sub={`Stored on: ${data.storage.driver}`}>
          {Object.keys(data.storage.folders).length ? (
            <Donut items={Object.entries(data.storage.folders).map(([label, v]) => ({ label: `${label} (${num(v.files)} files)`, n: v.bytes }))} height={170} center={bytes(data.storage.totalBytes)} />
          ) : (
            <div className="faint small">No files uploaded yet.</div>
          )}
          <div className="mt">
            <Callout tone="amber">Files are on the server&apos;s own disk. Before launch, move them to cloud storage (S3 or Cloudflare R2) with a CDN so they are safe and load fast everywhere.</Callout>
          </div>
        </Card>
      </div>

      <div className="grid g-2 mt">
        <Card title="App rules (server settings)" sub="Changed by a developer in the server's .env file">
          <div className="list">
            {data.config.map((c) => (
              <div key={c.key} className="list-item">
                <div style={{ flex: 1 }}>
                  <div>{c.label}</div>
                  <div className="faint mono" style={{ fontSize: 11.5 }}>
                    {c.key}
                  </div>
                </div>
                {typeof c.value === 'boolean' ? <Badge tone={c.danger ? 'red' : c.value ? 'green' : 'gray'}>{c.value ? 'On' : 'Off'}</Badge> : <strong>{num(c.value)}</strong>}
              </div>
            ))}
          </div>
        </Card>
        <Card title="Latest database updates (migrations)">
          <div className="list">
            {data.database.migrations.map((m) => (
              <div key={m.name} className="list-item">
                <span className="mono small" style={{ flex: 1, overflowWrap: 'anywhere' }}>
                  {m.name}
                </span>
                {m.finishedAt ? <span className="faint small">{dateTime(m.finishedAt)}</span> : <Badge tone="red">not finished</Badge>}
              </div>
            ))}
          </div>
          <div className="row small faint mt" style={{ gap: 14 }}>
            <span>
              <Cpu size={12} /> load {s.loadAvg.map((n) => n.toFixed(2)).join(' / ')}
            </span>
            <span>
              <MemoryStick size={12} /> heap {bytes(s.memory.heapUsed)}
            </span>
          </div>
        </Card>
      </div>
    </>
  );
}

export default function SystemPage() {
  return (
    <AdminOnly>
      <System />
    </AdminOnly>
  );
}
