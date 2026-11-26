'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileText, Flag, Heart, LayoutGrid, List, MessageSquare, Star, Eye } from 'lucide-react';
import { useApi, useDebounced, useQueryState } from '@/lib/useApi';
import { useAuth } from '@/lib/auth';
import { ago, compact, date, downloadCsv, num } from '@/lib/format';
import { Badge, Card, ErrorBox, LoadingRows, MediaIcon, PageHead, Pager, Person, SearchBox, Select, Seg, StatusBadge, Table, Thumb } from '@/components/ui';

// authorId: set by a member page's "See all" link (exact, unlike a text search).
const DEFAULTS = { q: '', authorId: '', status: '', category: '', media: '', featured: '', sort: 'newest', page: 1, pageSize: 25, view: 'table' };

export default function Posts() {
  const { isAdmin } = useAuth();
  const router = useRouter();
  const [f, setF] = useQueryState(DEFAULTS);
  const [text, setText] = useState(f.q);
  const q = useDebounced(text);
  useEffect(() => setText(f.q), [f.q]);
  useEffect(() => {
    if (q !== f.q) setF({ q });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const { data, error, loading, reload } = useApi('/admin/content/posts', {
    q: f.q,
    authorId: f.authorId,
    status: f.status,
    category: f.category,
    media: f.media,
    featured: f.featured,
    sort: f.sort,
    page: f.page,
    pageSize: f.pageSize,
  });

  const open = (p) => router.push(`/content/posts/${p.id}`);

  const exportPage = () =>
    downloadCsv('myvol-posts.csv', data.items, [
      { label: 'Title', value: (p) => p.title },
      { label: 'Author', value: (p) => p.author?.username },
      { label: 'Category', value: (p) => p.category },
      { label: 'Status', value: (p) => p.status },
      { label: 'Location', value: (p) => p.location },
      { label: 'Hours', value: (p) => p.hours },
      { label: 'People helped', value: (p) => p.beneficiaries },
      { label: 'Likes', value: (p) => p.likesCount },
      { label: 'Comments', value: (p) => p.commentsCount },
      { label: 'Views', value: (p) => p.viewsCount },
      { label: 'Open reports', value: (p) => p.openReports },
      { label: 'Posted', value: (p) => p.createdAt },
      { label: 'Link', value: (p) => `${window.location.origin}/content/posts/${p.id}` },
    ]);

  const columns = [
    {
      key: 'post',
      label: 'Post',
      render: (p) => (
        <div className="row" style={{ gap: 12, minWidth: 260 }}>
          <Thumb url={p.thumbnailUrl} video={p.hasVideo} text={!p.mediaCount} />
          <div style={{ minWidth: 0 }}>
            <div className="ellipsis" style={{ fontWeight: 600, maxWidth: 320 }}>
              {p.title}
            </div>
            <div className="row" style={{ gap: 6, marginTop: 3 }}>
              <MediaIcon post={p} />
              {p.featured && (
                <Badge tone="amber" icon={Star}>
                  Featured
                </Badge>
              )}
            </div>
          </div>
        </div>
      ),
    },
    { key: 'author', label: 'Author', render: (p) => <Person user={p.author} isAdmin={isAdmin} size={28} /> },
    { key: 'category', label: 'Cause', render: (p) => <span className="small">{p.category}</span> },
    { key: 'status', label: 'Status', render: (p) => <StatusBadge value={p.status} /> },
    {
      key: 'eng',
      label: 'Engagement',
      render: (p) => (
        <span className="row small muted" style={{ gap: 10, whiteSpace: 'nowrap' }}>
          <span>
            <Heart size={12} /> {compact(p.likesCount)}
          </span>
          <span>
            <MessageSquare size={12} /> {compact(p.commentsCount)}
          </span>
          {p.hasVideo && (
            <span>
              <Eye size={12} /> {compact(p.viewsCount)}
            </span>
          )}
        </span>
      ),
    },
    {
      key: 'reports',
      label: 'Reports',
      className: 'num',
      render: (p) =>
        p.openReports ? (
          <Badge tone="red" icon={Flag}>
            {p.openReports}
          </Badge>
        ) : (
          <span className="faint">—</span>
        ),
    },
    { key: 'date', label: 'Posted', render: (p) => <span className="small muted" title={date(p.createdAt)}>{ago(p.createdAt)}</span> },
  ];

  return (
    <>
      <PageHead icon={FileText} title="Posts & reels" desc="Every activity members have shared. Search, filter and click any post to see everything about it and act on it." />
      <ErrorBox error={error} onRetry={reload} />
      {f.authorId ? (
        <div className="row" style={{ gap: 8, marginBottom: 12 }}>
          <Badge>Showing one member’s posts</Badge>
          <button type="button" className="btn sm ghost" onClick={() => setF({ authorId: '' })}>
            Show everyone’s
          </button>
        </div>
      ) : null}
      <Card pad={false}>
        <div className="toolbar">
          <SearchBox value={text} onChange={setText} placeholder="Search title, text, place or @username" />
          <Select
            value={f.status}
            onChange={(status) => setF({ status })}
            label="Status"
            options={[
              { value: '', label: 'Any status' },
              { value: 'approved', label: 'Live' },
              { value: 'under_review', label: 'Waiting for review' },
              { value: 'rejected', label: 'Rejected' },
            ]}
          />
          <Select
            value={f.media}
            onChange={(media) => setF({ media })}
            label="Type"
            options={[
              { value: '', label: 'Any type' },
              { value: 'photo', label: 'Photos' },
              { value: 'video', label: 'Videos' },
              { value: 'reel', label: 'Reels' },
              { value: 'text', label: 'Text only' },
            ]}
          />
          <Select value={f.category} onChange={(category) => setF({ category })} label="Cause" options={[{ value: '', label: 'Any cause' }, ...(data?.categories ?? []).map((c) => ({ value: c, label: c }))]} />
          <Select
            value={f.featured}
            onChange={(featured) => setF({ featured })}
            label="Featured"
            options={[
              { value: '', label: 'Featured or not' },
              { value: 'true', label: 'Featured only' },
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
                { value: 'likes', label: 'Most liked' },
                { value: 'comments', label: 'Most comments' },
                { value: 'views', label: 'Most viewed' },
              ]}
            />
            <Seg
              value={f.view}
              onChange={(view) => setF({ view, page: f.page })}
              options={[
                { value: 'table', label: '', icon: List },
                { value: 'grid', label: '', icon: LayoutGrid },
              ]}
            />
          </div>
        </div>
        {loading && !data ? (
          <LoadingRows />
        ) : f.view === 'grid' ? (
          <div style={{ padding: 16, opacity: loading ? 0.6 : 1 }}>
            {data?.items.length ? (
              <div className="gallery">
                {data.items.map((p) => (
                  <div key={p.id} className="tile" onClick={() => open(p)}>
                    <div className="img">
                      {p.thumbnailUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.thumbnailUrl} alt="" />
                      ) : (
                        <div style={{ padding: '44px 14px 14px', color: '#ddd', fontWeight: 600 }}>{p.title}</div>
                      )}
                      <span className="tag">
                        <StatusBadge value={p.status} />
                      </span>
                    </div>
                    <div className="meta">
                      <div className="ellipsis" style={{ fontWeight: 600 }}>
                        {p.title}
                      </div>
                      <div className="faint small row" style={{ gap: 8 }}>
                        @{p.author?.username} · ♥ {compact(p.likesCount)}
                        {p.openReports > 0 && <Badge tone="red">{p.openReports} reports</Badge>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Table columns={columns} rows={[]} />
            )}
          </div>
        ) : (
          <div style={{ opacity: loading ? 0.6 : 1 }}>
            <Table columns={columns} rows={data?.items} onRowClick={open} />
          </div>
        )}
        <Pager data={data} onPage={(page) => setF({ page })} onPageSize={(pageSize) => setF({ pageSize })} onExport={data?.items.length ? exportPage : undefined} />
      </Card>
      {data && <p className="faint small">Total matching: {num(data.total)} posts.</p>}
    </>
  );
}
