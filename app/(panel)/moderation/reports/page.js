'use client';

import { Flag, PartyPopper, RefreshCw } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useQueryState } from '@/lib/useApi';
import { useCursorList } from '@/lib/useCursorList';
import { Callout, Empty, ErrorBox, LoadingRows, PageHead, Seg, Tabs } from '@/components/ui';
import ReportCard from '@/components/ReportCard';

export default function Reports() {
  const { isAdmin } = useAuth();
  const [f, setF] = useQueryState({ status: 'open', type: 'content' });
  const list = useCursorList('/admin/reports', { status: f.status, type: f.type, limit: 20 }, 'reports');

  return (
    <>
      <PageHead
        icon={Flag}
        title="Reports"
        desc="Things members reported from the app. Look at each one and choose: keep it (no rule broken), remove it, or suspend the person. Closing one report closes every other open report about the same thing."
        actions={
          <>
            <Seg
              value={f.status}
              onChange={(status) => setF({ status })}
              options={[
                { value: 'open', label: 'Open' },
                { value: 'resolved', label: 'Resolved' },
                { value: 'dismissed', label: 'Dismissed' },
              ]}
            />
            <button className="btn icon" type="button" onClick={list.reload} aria-label="Refresh" title="Refresh">
              <RefreshCw size={16} />
            </button>
          </>
        }
      />
      <Tabs
        value={f.type}
        onChange={(type) => setF({ type })}
        options={[
          { value: 'content', label: 'Everything' },
          { value: 'post', label: 'Posts' },
          { value: 'comment', label: 'Comments' },
          { value: 'story', label: 'Stories' },
          { value: 'user', label: 'Accounts' },
        ]}
      />
      {!isAdmin && f.status === 'open' && (
        <div style={{ marginBottom: 16 }}>
          <Callout>As a Reviewer you can keep or remove content. Only Admins can suspend accounts. If someone should be suspended, tell an admin.</Callout>
        </div>
      )}
      <ErrorBox error={list.error} onRetry={list.reload} />
      {list.loading && list.items.length === 0 && <LoadingRows rows={4} />}
      {!list.loading && !list.error && list.items.length === 0 && (
        <div className="card">
          {f.status === 'open' ? <Empty icon={PartyPopper} tone="green" title="No open reports" text="Nothing to look at right now. New reports appear here." /> : <Empty title="Nothing here yet" />}
        </div>
      )}
      <div className="grid g-2">
        {list.items.map((r) => (
          <ReportCard key={r.id} report={r} isAdmin={isAdmin} onDone={() => list.reload()} />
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
