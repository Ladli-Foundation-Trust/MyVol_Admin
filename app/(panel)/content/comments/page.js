'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Flag, MessageSquare, Trash2, X } from 'lucide-react';
import { useApi, useDebounced, useQueryState } from '@/lib/useApi';
import { useAuth } from '@/lib/auth';
import { ago, dateTime, downloadCsv } from '@/lib/format';
import { Badge, Card, ErrorBox, LoadingRows, PageHead, Pager, Person, SearchBox, Seg, Table } from '@/components/ui';
import { useActions } from '@/components/actions';

const DEFAULTS = { q: '', offensive: '', postId: '', authorId: '', page: 1, pageSize: 25 };

export default function Comments() {
  const { isAdmin } = useAuth();
  const [f, setF] = useQueryState(DEFAULTS);
  const [text, setText] = useState(f.q);
  const q = useDebounced(text);
  useEffect(() => setText(f.q), [f.q]);
  useEffect(() => {
    if (q !== f.q) setF({ q });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const { data, error, loading, reload } = useApi('/admin/content/comments', f);
  const act = useActions();

  const columns = [
    {
      key: 'text',
      label: 'Comment',
      render: (c) => (
        <div style={{ maxWidth: 460 }}>
          <div className="clamp-2" style={{ whiteSpace: 'pre-wrap' }} title={c.text}>
            {c.text}
          </div>
          <div className="row" style={{ gap: 6, marginTop: 4 }}>
            {c.isReply && <Badge>Reply</Badge>}
            {c.isOffensive && <Badge tone="amber">Possibly offensive</Badge>}
            {c.openReports > 0 && (
              <Badge tone="red" icon={Flag}>
                {c.openReports} report{c.openReports > 1 ? 's' : ''}
              </Badge>
            )}
          </div>
        </div>
      ),
    },
    { key: 'author', label: 'Written by', render: (c) => <Person user={c.author} isAdmin={isAdmin} size={28} /> },
    {
      key: 'post',
      label: 'On post',
      render: (c) => (
        <Link href={`/content/posts/${c.post.id}`} className="ellipsis" style={{ display: 'block', maxWidth: 220, color: 'var(--primary-text)' }}>
          {c.post.title}
        </Link>
      ),
    },
    { key: 'likes', label: 'Likes', className: 'num', render: (c) => c.likesCount },
    { key: 'when', label: 'When', render: (c) => <span className="small muted" title={dateTime(c.createdAt)}>{ago(c.createdAt)}</span> },
    {
      key: 'act',
      label: '',
      render: (c) => (
        <button
          className="btn sm"
          type="button"
          onClick={async () => {
            if (await act.deleteComment(c)) reload();
          }}
        >
          <Trash2 size={14} /> Delete
        </button>
      ),
    },
  ];

  return (
    <>
      <PageHead
        icon={MessageSquare}
        title="Comments"
        desc="Every comment and reply, newest first. “Possibly offensive” means it matched the bad-words list; the post author can choose to hide those. Delete anything that breaks the rules."
      />
      {(f.postId || f.authorId) && (
        <div className="row" style={{ marginBottom: 12 }}>
          <Badge tone="violet">Filtered to one {f.postId ? 'post' : 'person'}</Badge>
          <button className="btn sm ghost" type="button" onClick={() => setF({ postId: '', authorId: '' })}>
            <X size={14} /> Clear
          </button>
        </div>
      )}
      <ErrorBox error={error} onRetry={reload} />
      <Card pad={false}>
        <div className="toolbar">
          <SearchBox value={text} onChange={setText} placeholder="Search comment text or @username" />
          <Seg
            value={f.offensive}
            onChange={(offensive) => setF({ offensive })}
            options={[
              { value: '', label: 'All' },
              { value: 'true', label: 'Possibly offensive' },
            ]}
          />
        </div>
        {loading && !data ? (
          <LoadingRows />
        ) : (
          <div style={{ opacity: loading ? 0.6 : 1 }}>
            <Table columns={columns} rows={data?.items} />
          </div>
        )}
        <Pager
          data={data}
          onPage={(page) => setF({ page })}
          onPageSize={(pageSize) => setF({ pageSize })}
          onExport={
            data?.items.length
              ? () =>
                  downloadCsv('myvol-comments.csv', data.items, [
                    { label: 'Comment', value: (c) => c.text },
                    { label: 'Author', value: (c) => c.author?.username },
                    { label: 'Post', value: (c) => c.post.title },
                    { label: 'Possibly offensive', value: (c) => (c.isOffensive ? 'yes' : 'no') },
                    { label: 'Likes', value: (c) => c.likesCount },
                    { label: 'Written', value: (c) => c.createdAt },
                  ])
              : undefined
          }
        />
      </Card>
    </>
  );
}
