'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Download,
  Film,
  ImageIcon,
  Inbox,
  Info,
  Play,
  RefreshCw,
  Search,
  Type,
} from 'lucide-react';
import { compact, num } from '@/lib/format';

export function PageHead({ title, desc, actions, icon: Icon }) {
  return (
    <div className="page-head">
      {Icon && (
        <div className="stat" style={{ padding: 0 }}>
          <div className="icon tone-violet" style={{ width: 44, height: 44, borderRadius: 14, display: 'grid', placeItems: 'center' }}>
            <Icon size={22} />
          </div>
        </div>
      )}
      <div>
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}

export function Card({ title, sub, right, children, pad = true, className = '', help, style }) {
  return (
    <section className={`card ${className}`} style={style}>
      {(title || right) && (
        <div className="card-head">
          <div>
            <div className="row" style={{ gap: 6 }}>
              <h3>{title}</h3>
              {help && <HelpTip text={help} />}
            </div>
            {sub && <div className="sub">{sub}</div>}
          </div>
          {right && <div className="right">{right}</div>}
        </div>
      )}
      {pad ? <div className="card-body">{children}</div> : children}
    </section>
  );
}

export function HelpTip({ text, size = 14 }) {
  return (
    <span className="tip" tabIndex={0} aria-label={text}>
      <CircleHelp size={size} />
      <span className="bubble">{text}</span>
    </span>
  );
}

export function Delta({ value, invert = false }) {
  if (value === null || value === undefined) return <span className="faint">new</span>;
  if (value === 0) return <span className="faint">no change</span>;
  const good = invert ? value < 0 : value > 0;
  return (
    <span className={`delta ${good ? 'up' : 'down'}`}>
      {value > 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
      {Math.abs(value)}%
    </span>
  );
}

export function Stat({ label, value, icon: Icon, tone = 'violet', foot, help, spark, href, compactValue = false }) {
  const body = (
    <div className="card stat" style={href ? { cursor: 'pointer' } : undefined}>
      <div className="label">
        {Icon && (
          <span className={`icon tone-${tone}`}>
            <Icon size={17} />
          </span>
        )}
        <span>{label}</span>
        {help && <HelpTip text={help} size={13} />}
      </div>
      <div className="value">{typeof value === 'number' ? (compactValue ? compact(value) : num(value)) : value}</div>
      {foot && <div className="foot">{foot}</div>}
      {spark && <div className="spark">{spark}</div>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

const TONES = {
  ACTIVE: ['green', 'Active'],
  SUSPENDED: ['red', 'Suspended'],
  DEACTIVATED: ['gray', 'Deactivated'],
  PENDING_DELETION: ['amber', 'Deleting'],
  ADMIN: ['violet', 'Admin'],
  REVIEWER: ['blue', 'Reviewer'],
  USER: ['gray', 'Member'],
  APPROVED: ['green', 'Live'],
  UNDER_REVIEW: ['amber', 'Waiting for review'],
  REJECTED: ['red', 'Rejected'],
  OPEN: ['amber', 'Open'],
  RESOLVED: ['green', 'Resolved'],
  DISMISSED: ['gray', 'Dismissed'],
  PENDING: ['amber', 'Pending'],
  VERIFIED: ['green', 'Verified'],
  CONFIRMED: ['green', 'Confirmed'],
  DECLINED: ['red', 'Declined'],
  SCHEDULED: ['amber', 'Scheduled'],
  SENDING: ['blue', 'Sending…'],
  SENT: ['green', 'Sent'],
  CANCELLED: ['gray', 'Cancelled'],
  WITHDRAWN: ['red', 'Withdrawn'],
};

export function StatusBadge({ value, label }) {
  const key = String(value ?? '').toUpperCase();
  const [tone, text] = TONES[key] ?? ['gray', value ?? '—'];
  return (
    <span className={`badge tone-${tone}`}>
      <span className="dot" />
      {label ?? text}
    </span>
  );
}

export function Badge({ tone = 'gray', children, icon: Icon }) {
  return (
    <span className={`badge tone-${tone}`}>
      {Icon && <Icon size={12} />}
      {children}
    </span>
  );
}

export function Avatar({ user, size = 34 }) {
  const [broken, setBroken] = useState(false);
  const initials = (user?.name || user?.username || '?')
    .split(/\s+/)
    .map((s) => s[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  if (user?.avatarUrl && !broken) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="avatar" src={user.avatarUrl} alt="" width={size} height={size} style={{ width: size, height: size }} onError={() => setBroken(true)} />;
  }
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {initials}
    </span>
  );
}

export function Person({ user, size = 34, link = true, sub, isAdmin = true }) {
  if (!user) return <span className="faint">Deleted account</span>;
  const inner = (
    <>
      <Avatar user={user} size={size} />
      <span className="who">
        <strong>{user.name || user.username}</strong>
        <span>{sub ?? `@${user.username}`}</span>
      </span>
    </>
  );
  return link && isAdmin ? (
    <Link href={`/users/${user.id}`} className="person" onClick={(e) => e.stopPropagation()}>
      {inner}
    </Link>
  ) : (
    <span className="person">{inner}</span>
  );
}

export function Thumb({ url, video, text, size = 52 }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className="thumb" style={{ width: size, height: size }}>
      {url && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={() => setBroken(true)} />
      ) : text ? (
        <Type size={18} />
      ) : (
        <ImageIcon size={18} />
      )}
      {video && (
        <span className="play">
          <Play size={16} fill="#fff" />
        </span>
      )}
    </span>
  );
}

export const MediaIcon = ({ post }) =>
  post.isReel ? <Badge tone="violet" icon={Film}>Reel</Badge> : post.hasVideo ? <Badge tone="blue" icon={Film}>Video</Badge> : post.mediaCount ? <Badge tone="teal" icon={ImageIcon}>{post.mediaCount} photo{post.mediaCount > 1 ? 's' : ''}</Badge> : <Badge icon={Type}>Text</Badge>;

export function SearchBox({ value, onChange, placeholder = 'Search…', autoFocus }) {
  return (
    <div className="search">
      <Search size={16} />
      <input className="input" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoFocus={autoFocus} />
    </div>
  );
}

export function Select({ value, onChange, options, label }) {
  return (
    <select className="select" value={value ?? ''} onChange={(e) => onChange(e.target.value)} aria-label={label}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Seg({ value, onChange, options }) {
  return (
    <div className="seg" role="tablist">
      {options.map((o) => (
        <button key={o.value} type="button" className={String(value) === String(o.value) ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.icon && <o.icon size={14} />}
          {o.label}
          {o.count > 0 && <span className="pill">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Tabs({ value, onChange, options }) {
  return (
    <div className="tabs">
      {options.map((o) => (
        <button key={o.value} type="button" className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
          {o.count !== undefined && <span className="faint"> ({num(o.count)})</span>}
        </button>
      ))}
    </div>
  );
}

export function Empty({ icon: Icon = Inbox, title = 'Nothing here', text, tone = 'violet', children }) {
  return (
    <div className="empty">
      <div className={`ico tone-${tone}`}>
        <Icon size={26} />
      </div>
      <h4>{title}</h4>
      {text && <div>{text}</div>}
      {children && <div className="mt">{children}</div>}
    </div>
  );
}

export function ErrorBox({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="callout tone-red" style={{ marginBottom: 16 }}>
      <AlertTriangle size={18} />
      <div style={{ flex: 1 }}>
        <strong>Couldn&apos;t load this.</strong> {error.message}
        {error.status === 403 && <div className="small">Your role doesn&apos;t allow this page. Ask an admin if you need it.</div>}
      </div>
      {onRetry && (
        <button className="btn sm" type="button" onClick={onRetry}>
          <RefreshCw size={14} /> Try again
        </button>
      )}
    </div>
  );
}

export function Callout({ tone = 'blue', icon: Icon = Info, children }) {
  return (
    <div className={`callout tone-${tone}`}>
      <Icon size={18} />
      <div>{children}</div>
    </div>
  );
}

export function Skeleton({ h = 16, w = '100%', style }) {
  return <div className="skeleton" style={{ height: h, width: w, ...style }} />;
}

export function LoadingRows({ rows = 6 }) {
  return (
    <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} h={38} />
      ))}
    </div>
  );
}

export function LoadingPage() {
  return (
    <div className="stack">
      <div className="grid g-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} h={118} style={{ borderRadius: 14 }} />
        ))}
      </div>
      <Skeleton h={320} style={{ borderRadius: 14 }} />
    </div>
  );
}

// columns: [{ key, label, render(row), className, width }]
export function Table({ columns, rows, onRowClick, empty }) {
  if (!rows?.length) return empty ?? <Empty title="No results" text="Try a different search or filter." />;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={c.className} style={c.width ? { width: c.width } : undefined}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id ?? i} className={onRowClick ? 'click' : ''} onClick={onRowClick ? () => onRowClick(r) : undefined}>
              {columns.map((c) => (
                <td key={c.key} className={c.className}>
                  {c.render ? c.render(r) : r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pager({ data, onPage, onPageSize, onExport }) {
  if (!data) return null;
  const { page, pageSize, total, pages } = data;
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="pager">
      <span>
        Showing <strong>{num(from)}</strong>–<strong>{num(to)}</strong> of <strong>{num(total)}</strong>
      </span>
      {onExport && (
        <button className="btn sm ghost" type="button" onClick={onExport} title="Download this page as a spreadsheet (CSV)">
          <Download size={14} /> Export page
        </button>
      )}
      <div className="right">
        {onPageSize && (
          <select className="select" style={{ height: 30 }} value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))} aria-label="Rows per page">
            {[10, 25, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n} per page
              </option>
            ))}
          </select>
        )}
        <button className="btn sm icon" type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <ChevronLeft size={16} />
        </button>
        <span>
          Page {page} of {pages}
        </span>
        <button className="btn sm icon" type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

export function BarList({ items, color = 'var(--primary)', format = num, labelWidth }) {
  if (!items?.length) return <div className="faint small">No data yet.</div>;
  const max = Math.max(...items.map((i) => i.n), 1);
  return (
    <div>
      {items.map((i) => (
        <div className="bar-row" key={i.label} style={labelWidth ? { gridTemplateColumns: `${labelWidth}px 1fr 56px` } : undefined}>
          <span className="ellipsis" title={i.label}>
            {i.label}
          </span>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${(i.n / max) * 100}%`, background: i.color ?? color }} />
          </div>
          <span className="num" style={{ textAlign: 'right', fontWeight: 600 }}>
            {format(i.n)}
          </span>
        </div>
      ))}
    </div>
  );
}

export function KV({ items }) {
  return (
    <dl className="kv">
      {items.filter(Boolean).map(([k, v]) => (
        <div key={k} style={{ display: 'contents' }}>
          <dt>{k}</dt>
          <dd>{v ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Spinner() {
  return <span className="spinner" aria-label="Loading" />;
}
