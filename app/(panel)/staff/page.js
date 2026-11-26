'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Search, ShieldCheck, UserCog, UserPlus } from 'lucide-react';
import { useApi, useDebounced } from '@/lib/useApi';
import { useAuth } from '@/lib/auth';
import { ago } from '@/lib/format';
import { Callout, Card, Empty, ErrorBox, LoadingRows, PageHead, Person, SearchBox, StatusBadge } from '@/components/ui';
import { useActions } from '@/components/actions';
import { AdminOnly } from '@/components/Shell';

const ROLE_INFO = [
  {
    role: 'Admin',
    tone: 'violet',
    can: ['Everything a Reviewer can do', 'Suspend and restore accounts', 'Give or remove staff roles', 'See members’ private details (email, phone, devices)', 'Security log, audit log and system health'],
  },
  {
    role: 'Reviewer',
    tone: 'blue',
    can: ['Approve or reject posts', 'Handle reports (keep or remove content)', 'Delete comments and stories', 'Feature posts and check ripple links', 'See dashboards and analytics'],
  },
  { role: 'Member', tone: 'gray', can: ['Uses the app normally', 'Cannot sign in to this panel'] },
];

function Staff() {
  const { user: me } = useAuth();
  const admins = useApi('/admin/users', { role: 'admin', pageSize: 100 });
  const reviewers = useApi('/admin/users', { role: 'reviewer', pageSize: 100 });
  const [text, setText] = useState('');
  const q = useDebounced(text);
  const found = useApi(q.trim().length >= 2 ? '/admin/users' : null, { q, role: 'user', pageSize: 6 });
  const act = useActions();

  const reload = () => {
    admins.reload();
    reviewers.reload();
    found.reload();
  };
  const change = async (u, role) => {
    if (await act.setRole(u, role)) reload();
  };

  const StaffList = ({ data, empty }) =>
    !data ? (
      <LoadingRows rows={2} />
    ) : data.items.length === 0 ? (
      <Empty icon={UserCog} title={empty} />
    ) : (
      <div className="list">
        {data.items.map((u) => (
          <div key={u.id} className="list-item">
            <Person user={u} sub={`@${u.username} · last login ${ago(u.lastLoginAt)}`} />
            {u.status !== 'ACTIVE' && <StatusBadge value={u.status} />}
            <div className="row" style={{ marginLeft: 'auto', gap: 6 }}>
              {u.id === me?.id ? (
                <span className="faint small">That’s you</span>
              ) : (
                <>
                  {u.role === 'ADMIN' ? (
                    <button className="btn sm" type="button" onClick={() => change(u, 'reviewer')}>
                      Make Reviewer
                    </button>
                  ) : (
                    <button className="btn sm" type="button" onClick={() => change(u, 'admin')}>
                      Make Admin
                    </button>
                  )}
                  <button className="btn sm danger" type="button" onClick={() => change(u, 'user')}>
                    Remove access
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    );

  return (
    <>
      <PageHead icon={UserCog} title="Staff & roles" desc="Who can sign in to this panel, and what each role can do. To add someone, they first need a normal MyVol account; then find them below and give them a role." />
      <ErrorBox error={admins.error || reviewers.error} onRetry={reload} />

      <div className="grid g-3" style={{ marginBottom: 16 }}>
        {ROLE_INFO.map((r) => (
          <div key={r.role} className="card card-pad">
            <div className="row" style={{ gap: 8, marginBottom: 8 }}>
              <span className={`badge tone-${r.tone}`}>
                <ShieldCheck size={12} /> {r.role}
              </span>
            </div>
            <ul style={{ margin: 0, paddingLeft: 18 }} className="small muted">
              {r.can.map((c) => (
                <li key={c} style={{ margin: '3px 0' }}>
                  {c}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="grid g-2">
        <div className="stack">
          <Card title={`Admins (${admins.data?.total ?? '…'})`}>
            <StaffList data={admins.data} empty="No admins" />
          </Card>
          <Card title={`Reviewers (${reviewers.data?.total ?? '…'})`}>
            <StaffList data={reviewers.data} empty="No reviewers yet" />
          </Card>
        </div>
        <Card title="Add a staff member" sub="Search for their MyVol account">
          <SearchBox value={text} onChange={setText} placeholder="Name, @username or email" />
          <div className="mt">
            {q.trim().length < 2 ? (
              <div className="faint small row" style={{ gap: 6 }}>
                <Search size={14} /> Type at least 2 letters.
              </div>
            ) : !found.data ? (
              <LoadingRows rows={2} />
            ) : found.data.items.length === 0 ? (
              <Empty title="No members found" text="They need to sign up in the MyVol app first." />
            ) : (
              <div className="list">
                {found.data.items.map((u) => (
                  <div key={u.id} className="list-item">
                    <Person user={u} sub={u.email ?? `@${u.username}`} />
                    <div className="row" style={{ marginLeft: 'auto', gap: 6 }}>
                      <button className="btn sm" type="button" onClick={() => change(u, 'reviewer')}>
                        <UserPlus size={14} /> Reviewer
                      </button>
                      <button className="btn sm" type="button" onClick={() => change(u, 'admin')}>
                        Admin
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="mt">
            <Callout tone="amber">
              Give Admin only to people you trust completely. You cannot change your own role, so there is always at least one admin. The very first admin is created on the server with <span className="mono">npm run user:role -- username ADMIN</span>.
            </Callout>
          </div>
          <div className="mt small">
            <Link href="/audit" style={{ color: 'var(--primary-text)' }}>
              See every role change in the audit log →
            </Link>
          </div>
        </Card>
      </div>
    </>
  );
}

export default function StaffPage() {
  return (
    <AdminOnly>
      <Staff />
    </AdminOnly>
  );
}
