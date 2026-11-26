'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Hash } from 'lucide-react';
import { useApi, useDebounced, useQueryState } from '@/lib/useApi';
import { date, num } from '@/lib/format';
import { Card, ErrorBox, LoadingRows, PageHead, Pager, SearchBox, Table } from '@/components/ui';

export default function Hashtags() {
  const [f, setF] = useQueryState({ q: '', page: 1, pageSize: 50 });
  const [text, setText] = useState(f.q);
  const q = useDebounced(text);
  useEffect(() => {
    if (q !== f.q) setF({ q });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const { data, error, loading, reload } = useApi('/admin/content/hashtags', f);
  const max = Math.max(1, ...(data?.items ?? []).map((h) => h.postsCount));

  return (
    <>
      <PageHead icon={Hash} title="Hashtags" desc="Every #tag members have used, most popular first. Click one to see its posts. Spotting a bad or spammy tag here is the quickest way to find content to review." />
      <ErrorBox error={error} onRetry={reload} />
      <Card pad={false}>
        <div className="toolbar">
          <SearchBox value={text} onChange={setText} placeholder="Search hashtags" />
        </div>
        {loading && !data ? (
          <LoadingRows />
        ) : (
          <Table
            rows={data?.items}
            columns={[
              {
                key: 'name',
                label: 'Hashtag',
                render: (h) => (
                  <Link href={`/content/posts?q=${encodeURIComponent(`#${h.name}`)}`} style={{ fontWeight: 600, color: 'var(--primary-text)' }}>
                    #{h.name}
                  </Link>
                ),
              },
              {
                key: 'bar',
                label: 'Popularity',
                render: (h) => (
                  <div className="bar-track" style={{ width: 240 }}>
                    <div className="bar-fill" style={{ width: `${(h.postsCount / max) * 100}%` }} />
                  </div>
                ),
              },
              { key: 'n', label: 'Posts', className: 'num', render: (h) => num(h.postsCount) },
              { key: 'first', label: 'First used', render: (h) => <span className="muted small">{date(h.createdAt)}</span> },
            ]}
          />
        )}
        <Pager data={data} onPage={(page) => setF({ page })} onPageSize={(pageSize) => setF({ pageSize })} />
      </Card>
    </>
  );
}
