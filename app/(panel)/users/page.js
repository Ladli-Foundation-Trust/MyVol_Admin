'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BadgeCheck, Flag, Lock, Users } from 'lucide-react';
import { useApi, useDebounced, useQueryState } from '@/lib/useApi';
import { ago, date, downloadCsv, num } from '@/lib/format';
import { Badge, Card, ErrorBox, LoadingRows, PageHead, Pager, Person, SearchBox, Select, StatusBadge, Table } from '@/components/ui';
import { AdminOnly } from '@/components/Shell';

const DEFAULTS = { q: '', status: '', role: '', verified: '', sort: 'newest', page: 1, pageSize: 25 };

function Members() {
  const router = useRouter();
  const [f, setF] = useQueryState(DEFAULTS);
  const [text, setText] = useState(f.q);
  const q = useDebounced(text);
  useEffect(() => setText(f.q), [f.q]);
  useEffect(() => {
    if (q !== f.q) setF({ q });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const { data, error, loading, reload } = useApi('/admin/users', f);

  const columns = [
    {
      key: 'who',
      label: 'Member',
      render: (u) => (
        <div className="row" style={{ gap: 6 }}>
          <Person user={u} link={false} />
          {u.isPrivate && <Lock size={13} className="faint" title="Private account" />}
        </div>
      ),
    },
    {
      key: 'contact',
      label: 'Contact',
      render: (u) => (
        <div className="small" style={{ lineHeight: 1.4 }}>
          {u.email ? (
            <div className="row" style={{ gap: 4 }}>
              {u.email} {u.emailVerified && <BadgeCheck size={13} color="var(--green)" title="Verified" />}
            </div>
          ) : null}
          {u.phone && <div className="muted">{u.phone}</div>}
        </div>
      ),
    },
    { key: 'status', label: 'Status', render: (u) => <StatusBadge value={u.status} /> },
    { key: 'role', label: 'Role', render: (u) => (u.role === 'USER' ? <span className="faint small">Member</span> : <StatusBadge value={u.role} />) },
    { key: 'city', label: 'City', render: (u) => <span className="small">{u.city ?? <span className="faint">—</span>}</span> },
    { key: 'posts', label: 'Posts', className: 'num', render: (u) => num(u.postsCount) },
    { key: 'followers', label: 'Followers', className: 'num', render: (u) => num(u.followersCount) },
    {
      key: 'reports',
      label: 'Reports',
      className: 'num',
      render: (u) =>
        u.openReports ? (
          <Badge tone="red" icon={Flag}>
            {u.openReports}
          </Badge>
        ) : (
          <span className="faint">—</span>
        ),
    },
    { key: 'last', label: 'Last login', render: (u) => <span className="small muted">{ago(u.lastLoginAt)}</span> },
    { key: 'joined', label: 'Joined', render: (u) => <span className="small muted">{date(u.createdAt)}</span> },
  ];

  return (
    <>
      <PageHead icon={Users} title="Members" desc="Everyone with a MyVol account. Search by name, @username, email or phone, then click a person to see their full profile, devices, history and account tools." />
      <ErrorBox error={error} onRetry={reload} />
      <Card pad={false}>
        <div className="toolbar">
          <SearchBox value={text} onChange={setText} placeholder="Name, @username, email or phone" />
          <Select
            value={f.status}
            onChange={(status) => setF({ status })}
            label="Status"
            options={[
              { value: '', label: 'Any status' },
              { value: 'active', label: 'Active' },
              { value: 'suspended', label: 'Suspended' },
              { value: 'deactivated', label: 'Deactivated' },
              { value: 'pending_deletion', label: 'Deleting' },
            ]}
          />
          <Select
            value={f.role}
            onChange={(role) => setF({ role })}
            label="Role"
            options={[
              { value: '', label: 'Any role' },
              { value: 'user', label: 'Members' },
              { value: 'reviewer', label: 'Reviewers' },
              { value: 'admin', label: 'Admins' },
            ]}
          />
          <Select
            value={f.verified}
            onChange={(verified) => setF({ verified })}
            label="Email"
            options={[
              { value: '', label: 'Any email' },
              { value: 'true', label: 'Email verified' },
              { value: 'false', label: 'Email not verified' },
            ]}
          />
          <div className="right">
            <Select
              value={f.sort}
              onChange={(sort) => setF({ sort })}
              label="Sort"
              options={[
                { value: 'newest', label: 'Newest first' },
                { value: 'oldest', label: 'Oldest first' },
                { value: 'lastLogin', label: 'Recently logged in' },
                { value: 'followers', label: 'Most followers' },
                { value: 'name', label: 'Name A–Z' },
              ]}
            />
          </div>
        </div>
        {loading && !data ? (
          <LoadingRows />
        ) : (
          <div style={{ opacity: loading ? 0.6 : 1 }}>
            <Table columns={columns} rows={data?.items} onRowClick={(u) => router.push(`/users/${u.id}`)} />
          </div>
        )}
        <Pager
          data={data}
          onPage={(page) => setF({ page })}
          onPageSize={(pageSize) => setF({ pageSize })}
          onExport={
            data?.items.length
              ? () =>
                  downloadCsv('myvol-members.csv', data.items, [
                    { label: 'Name', value: (u) => u.name },
                    { label: 'Username', value: (u) => u.username },
                    { label: 'Email', value: (u) => u.email },
                    { label: 'Email verified', value: (u) => (u.emailVerified ? 'yes' : 'no') },
                    { label: 'Phone', value: (u) => u.phone },
                    { label: 'Status', value: (u) => u.status },
                    { label: 'Role', value: (u) => u.role },
                    { label: 'City', value: (u) => u.city },
                    { label: 'Posts', value: (u) => u.postsCount },
                    { label: 'Followers', value: (u) => u.followersCount },
                    { label: 'Last login', value: (u) => u.lastLoginAt },
                    { label: 'Joined', value: (u) => u.createdAt },
                  ])
              : undefined
          }
        />
      </Card>
    </>
  );
}

export default function MembersPage() {
  return (
    <AdminOnly>
      <Members />
    </AdminOnly>
  );
}
