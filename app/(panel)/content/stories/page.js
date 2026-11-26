'use client';

import { useEffect, useState } from 'react';
import { CircleDashed, Eye, Flag, Heart, Trash2, X } from 'lucide-react';
import { useApi, useDebounced, useQueryState } from '@/lib/useApi';
import { useAuth } from '@/lib/auth';
import { ago } from '@/lib/format';
import { Badge, Card, Empty, ErrorBox, LoadingRows, PageHead, Pager, Person, SearchBox } from '@/components/ui';
import { useActions } from '@/components/actions';

export default function Stories() {
  const { isAdmin } = useAuth();
  const [f, setF] = useQueryState({ q: '', page: 1, pageSize: 24 });
  const [text, setText] = useState(f.q);
  const q = useDebounced(text);
  useEffect(() => {
    if (q !== f.q) setF({ q });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const { data, error, loading, reload } = useApi('/admin/content/stories', f);
  const act = useActions();
  const [viewing, setViewing] = useState(null);

  return (
    <>
      <PageHead icon={CircleDashed} title="Stories" desc="Stories that are live right now. Each one disappears by itself 24 hours after it was shared. Click a story to watch it; remove anything that breaks the rules." />
      <ErrorBox error={error} onRetry={reload} />
      <Card pad={false}>
        <div className="toolbar">
          <SearchBox value={text} onChange={setText} placeholder="Search caption or @username" />
        </div>
        {loading && !data ? (
          <LoadingRows />
        ) : data?.items.length === 0 ? (
          <Empty icon={CircleDashed} title="No live stories" text="When members share stories, they show here for 24 hours." />
        ) : (
          <div className="gallery" style={{ padding: 16, gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))' }}>
            {data?.items.map((s) => (
              <div key={s.id} className="tile" onClick={() => setViewing(s)}>
                <div className="img" style={{ aspectRatio: '9 / 16' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.thumbnailUrl} alt="" />
                  {s.openReports > 0 && (
                    <span className="tag">
                      <Badge tone="red" icon={Flag}>
                        {s.openReports}
                      </Badge>
                    </span>
                  )}
                </div>
                <div className="meta">
                  <div className="ellipsis small" style={{ fontWeight: 600 }}>
                    @{s.author?.username}
                  </div>
                  <div className="faint small row" style={{ gap: 8 }}>
                    <span>
                      <Eye size={11} /> {s.viewsCount}
                    </span>
                    <span>
                      <Heart size={11} /> {s.likesCount}
                    </span>
                    <span>ends {ago(s.expiresAt)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        <Pager data={data} onPage={(page) => setF({ page })} />
      </Card>

      {viewing && (
        <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && setViewing(null)}>
          <div className="modal" style={{ width: 'min(420px, 100%)', overflow: 'hidden' }}>
            <div style={{ background: '#000', position: 'relative' }}>
              {viewing.type === 'video' ? (
                // eslint-disable-next-line jsx-a11y/media-has-caption
                <video src={viewing.url} controls autoPlay style={{ width: '100%', maxHeight: '65vh' }} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={viewing.url} alt="" style={{ width: '100%', maxHeight: '65vh', objectFit: 'contain' }} />
              )}
              <button className="btn icon sm" type="button" style={{ position: 'absolute', top: 10, right: 10 }} onClick={() => setViewing(null)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="modal-body stack" style={{ gap: 10 }}>
              <Person user={viewing.author} isAdmin={isAdmin} sub={`shared ${ago(viewing.createdAt)} · ends ${ago(viewing.expiresAt)}`} />
              {viewing.caption && <div>“{viewing.caption}”</div>}
              <div className="faint small">
                {viewing.viewsCount} views · {viewing.likesCount} likes
              </div>
            </div>
            <div className="modal-foot">
              <button
                className="btn danger"
                type="button"
                onClick={async () => {
                  if (await act.deleteStory(viewing)) {
                    setViewing(null);
                    reload();
                  }
                }}
              >
                <Trash2 size={15} /> Remove story
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
