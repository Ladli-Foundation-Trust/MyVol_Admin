'use client';

import { useEffect, useState } from 'react';
import { KeyRound, Lock, LogIn, ShieldAlert, ShieldCheck, UserPlus } from 'lucide-react';
import { useApi, useDebounced, useQueryState } from '@/lib/useApi';
import { ago, dateTime, DANGER_EVENTS, downloadCsv, EVENT_LABELS, num, title } from '@/lib/format';
import { Badge, Card, ErrorBox, LoadingRows, PageHead, Pager, Person, SearchBox, Select, Stat, Table } from '@/components/ui';
import { AdminOnly } from '@/components/Shell';

function Security() {
  const [f, setF] = useQueryState({ q: '', type: '', page: 1, pageSize: 50 });
  const [text, setText] = useState(f.q);
  const q = useDebounced(text);
  useEffect(() => {
    if (q !== f.q) setF({ q });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const { data, error, loading, reload } = useApi('/admin/security', f);
  const day = data?.last24h ?? {};

  return (
    <>
      <PageHead
        icon={ShieldCheck}
        title="Security log"
        desc="Every login, failed login, password change and other account event. Watch for many failed logins from one IP address (someone guessing passwords) and “stolen token detected” (a session that was copied)."
      />
      <ErrorBox error={error} onRetry={reload} />
      <div className="grid g-4" style={{ marginBottom: 16 }}>
        <Stat label="Logins (24 h)" icon={LogIn} tone="green" value={day.login ?? 0} />
        <Stat label="New sign-ups (24 h)" icon={UserPlus} tone="violet" value={day.signup ?? 0} />
        <Stat label="Failed logins (24 h)" icon={KeyRound} tone={day.login_failed ? 'amber' : 'gray'} value={day.login_failed ?? 0} help="Wrong password or unknown account. A few are normal; hundreds mean an attack." />
        <Stat
          label="Lockouts & stolen tokens (24 h)"
          icon={ShieldAlert}
          tone={(day.account_locked ?? 0) + (day.refresh_token_reuse ?? 0) ? 'red' : 'gray'}
          value={(day.account_locked ?? 0) + (day.refresh_token_reuse ?? 0)}
          help="Accounts locked after too many wrong passwords, and sessions used after being replaced (possible theft; the API ends that session automatically)."
        />
      </div>

      {data && (data.failedIps.length > 0 || data.locked.length > 0) && (
        <div className="grid g-2" style={{ marginBottom: 16 }}>
          <Card title="Most failed logins by IP (24 h)" help="Many failures from one address can mean someone is guessing passwords. Mobile networks in India share IPs, so a handful is normal.">
            {data.failedIps.length === 0 ? (
              <div className="faint small">None.</div>
            ) : (
              <div className="list">
                {data.failedIps.map((r) => (
                  <button key={r.ip} type="button" className="list-item" style={{ background: 'none', border: 0, borderBottom: '1px solid var(--border)', textAlign: 'left', cursor: 'pointer' }} onClick={() => setText(r.ip)}>
                    <span className="mono" style={{ flex: 1 }}>
                      {r.ip}
                    </span>
                    <Badge tone={r.n >= 20 ? 'red' : 'amber'}>{num(r.n)} failures</Badge>
                  </button>
                ))}
              </div>
            )}
          </Card>
          <Card title="Accounts locked right now" help="Locked for a short time after too many wrong passwords. They unlock by themselves.">
            {data.locked.length === 0 ? (
              <div className="faint small">None.</div>
            ) : (
              <div className="list">
                {data.locked.map((u) => (
                  <div className="list-item" key={u.id}>
                    <Person user={u} size={28} />
                    <span className="small muted" style={{ marginLeft: 'auto' }}>
                      <Lock size={12} /> unlocks {ago(u.lockedUntil)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      <Card pad={false}>
        <div className="toolbar">
          <SearchBox value={text} onChange={setText} placeholder="IP address, @username or email" />
          <Select
            value={f.type}
            onChange={(type) => setF({ type })}
            label="Event"
            options={[{ value: '', label: 'All events' }, ...Object.entries(EVENT_LABELS).map(([value, label]) => ({ value, label }))]}
          />
        </div>
        {loading && !data ? (
          <LoadingRows />
        ) : (
          <div style={{ opacity: loading ? 0.6 : 1 }}>
            <Table
              rows={data?.items}
              columns={[
                { key: 'type', label: 'Event', render: (e) => <Badge tone={DANGER_EVENTS.has(e.type) ? 'red' : e.type === 'signup' ? 'violet' : e.type === 'login' ? 'green' : 'gray'}>{EVENT_LABELS[e.type] ?? title(e.type)}</Badge> },
                { key: 'user', label: 'Account', render: (e) => (e.user ? <Person user={e.user} size={26} /> : <span className="faint small">{e.metadata?.reason === 'unknown_user' ? 'No such account' : '—'}</span>) },
                { key: 'ip', label: 'IP address', render: (e) => <span className="mono">{e.ip ?? '—'}</span> },
                {
                  key: 'ua',
                  label: 'Device',
                  render: (e) => (
                    <span className="small muted ellipsis" style={{ display: 'block', maxWidth: 240 }} title={e.userAgent}>
                      {e.userAgent ?? '—'}
                    </span>
                  ),
                },
                {
                  key: 'meta',
                  label: 'Details',
                  render: (e) =>
                    e.metadata ? (
                      <span className="small muted">
                        {Object.entries(e.metadata)
                          .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
                          .join(', ')}
                      </span>
                    ) : null,
                },
                { key: 'when', label: 'When', render: (e) => <span className="small muted">{dateTime(e.createdAt)}</span> },
              ]}
            />
          </div>
        )}
        <Pager
          data={data}
          onPage={(page) => setF({ page })}
          onPageSize={(pageSize) => setF({ pageSize })}
          onExport={
            data?.items.length
              ? () =>
                  downloadCsv('myvol-security-log.csv', data.items, [
                    { label: 'Event', value: (e) => e.type },
                    { label: 'Username', value: (e) => e.user?.username },
                    { label: 'IP', value: (e) => e.ip },
                    { label: 'Device', value: (e) => e.userAgent },
                    { label: 'Details', value: (e) => (e.metadata ? JSON.stringify(e.metadata) : '') },
                    { label: 'When', value: (e) => e.createdAt },
                  ])
              : undefined
          }
        />
      </Card>
    </>
  );
}

export default function SecurityPage() {
  return (
    <AdminOnly>
      <Security />
    </AdminOnly>
  );
}
