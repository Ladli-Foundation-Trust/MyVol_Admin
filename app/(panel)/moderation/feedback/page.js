'use client';

import { MessageSquareWarning, PartyPopper, RefreshCw } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useQueryState } from '@/lib/useApi';
import { useCursorList } from '@/lib/useCursorList';
import { Empty, ErrorBox, LoadingRows, PageHead, Seg } from '@/components/ui';
import ReportCard from '@/components/ReportCard';

export default function Feedback() {
  const { isAdmin } = useAuth();
  const [f, setF] = useQueryState({ status: 'open' });
  const list = useCursorList('/admin/reports', { status: f.status, type: 'problem', limit: 20 }, 'reports');

  return (
    <>
      <PageHead
        icon={MessageSquareWarning}
        title="User feedback"
        desc="What members sent from Settings → Report a problem: bugs, account trouble, content problems and ideas. Share bugs with the developers, then mark each one handled."
        actions={
          <>
            <Seg
              value={f.status}
              onChange={(status) => setF({ status })}
              options={[
                { value: 'open', label: 'New' },
                { value: 'resolved', label: 'Handled' },
                { value: 'dismissed', label: 'Dismissed' },
              ]}
            />
            <button className="btn icon" type="button" onClick={list.reload} aria-label="Refresh" title="Refresh">
              <RefreshCw size={16} />
            </button>
          </>
        }
      />
      <ErrorBox error={list.error} onRetry={list.reload} />
      {list.loading && list.items.length === 0 && <LoadingRows rows={4} />}
      {!list.loading && !list.error && list.items.length === 0 && (
        <div className="card">{f.status === 'open' ? <Empty icon={PartyPopper} tone="green" title="No new feedback" /> : <Empty title="Nothing here yet" />}</div>
      )}
      <div className="grid g-2">
        {list.items.map((r) => (
          <ReportCard key={r.id} report={r} isAdmin={isAdmin} onDone={() => list.remove(r.id)} />
        ))}
      </div>
      {list.hasMore && (
        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <button className="btn" type="button" onClick={list.loadMore} disabled={list.loading}>
            {list.loading ? 'Loading…' : 'Load more'}
          </button>
        </div>
      )}
    </>
  );
}
