'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FileText,
  Flag,
  Hash,
  History,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  MessageSquareWarning,
  Moon,
  Search,
  Server,
  ShieldCheck,
  Sun,
  UserCog,
  Users,
  Waves,
  CircleDashed,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { Avatar, StatusBadge } from './ui';

const NAV = [
  {
    label: 'Dashboard',
    items: [
      { href: '/', label: 'Overview', icon: LayoutDashboard },
      { href: '/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'Moderation',
    items: [
      { href: '/moderation/review', label: 'Review queue', icon: ClipboardCheck, count: 'pendingPosts' },
      { href: '/moderation/reports', label: 'Reports', icon: Flag, count: 'openReports' },
      { href: '/moderation/ripple', label: 'Ripple checks', icon: Waves, count: 'rippleQueue' },
      { href: '/moderation/feedback', label: 'User feedback', icon: MessageSquareWarning, count: 'openProblems', soft: true },
    ],
  },
  {
    label: 'Content',
    items: [
      { href: '/content/posts', label: 'Posts & reels', icon: FileText },
      { href: '/content/comments', label: 'Comments', icon: MessageSquare },
      { href: '/content/stories', label: 'Stories', icon: CircleDashed },
      { href: '/content/hashtags', label: 'Hashtags', icon: Hash },
    ],
  },
  {
    label: 'Engage',
    admin: true,
    items: [{ href: '/announcements', label: 'Announcements', icon: Megaphone }],
  },
  {
    label: 'People',
    admin: true,
    items: [
      { href: '/users', label: 'Members', icon: Users },
      { href: '/staff', label: 'Staff & roles', icon: UserCog },
    ],
  },
  {
    label: 'System',
    admin: true,
    items: [
      { href: '/security', label: 'Security log', icon: ShieldCheck },
      { href: '/audit', label: 'Audit log', icon: History },
      { href: '/system', label: 'System health', icon: Server },
    ],
  },
  {
    label: 'Support',
    items: [{ href: '/help', label: 'How to use', icon: BookOpen }],
  },
];

export const isActive = (pathname, href) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));

function useTheme() {
  const [theme, setTheme] = useState('light');
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme || 'light');
  }, []);
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('myvol-admin-theme', next);
    } catch {
      /* private mode */
    }
    setTheme(next);
  };
  return [theme, toggle];
}

export default function Shell({ children }) {
  const { user, loading, signOut, isAdmin } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [queues, setQueues] = useState({});
  const [theme, toggleTheme] = useTheme();
  const [q, setQ] = useState('');

  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, user, router, pathname]);

  // Sidebar counters: refreshed every minute and on every page change.
  useEffect(() => {
    if (!user) return undefined;
    let alive = true;
    const load = () => api.get('/admin/queues').then((d) => alive && setQueues(d)).catch(() => {});
    load();
    const t = setInterval(load, 60_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [user, pathname]);

  useEffect(() => setOpen(false), [pathname]);

  if (loading || !user) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <div className="row muted">
          <span className="spinner" /> Checking your sign-in…
        </div>
      </div>
    );
  }

  const search = (e) => {
    e.preventDefault();
    const text = q.trim();
    if (!text) return;
    const path = isAdmin ? '/users' : '/content/posts';
    // Already there: hand the text to the page's filters (useQueryState) instead.
    if (window.location.pathname === path) window.dispatchEvent(new CustomEvent('myvol:query', { detail: { path, params: { q: text } } }));
    else router.push(`${path}?q=${encodeURIComponent(text)}`);
    setQ('');
  };

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <Link href="/" className="brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" />
          <div>
            <strong>MyVol Admin</strong>
            <span>Control centre</span>
          </div>
        </Link>
        {NAV.filter((g) => !g.admin || isAdmin).map((g) => (
          <div className="nav-group" key={g.label}>
            <div className="nav-label">{g.label}</div>
            {g.items.map((it) => {
              const n = it.count ? queues[it.count] : 0;
              return (
                <Link key={it.href} href={it.href} className={`nav-link ${isActive(pathname, it.href) ? 'active' : ''}`}>
                  <it.icon size={17} />
                  {it.label}
                  {n > 0 && <span className={`count ${it.soft ? 'soft' : ''}`}>{n > 99 ? '99+' : n}</span>}
                </Link>
              );
            })}
          </div>
        ))}
        <div className="sidebar-foot">
          <div className="row" style={{ gap: 6 }}>
            <Activity size={13} /> Signed in as {user.role === 'ADMIN' ? 'Admin' : 'Reviewer'}
          </div>
        </div>
      </aside>
      {open && <div className="overlay" style={{ zIndex: 65, background: 'rgba(0,0,0,.35)' }} onClick={() => setOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <button className="btn icon ghost menu-btn" type="button" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <form onSubmit={search} className="search" style={{ maxWidth: 380, flex: 1 }}>
            <Search size={16} />
            <input
              className="input"
              style={{ width: '100%' }}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={isAdmin ? 'Find a member by name, @username, email or phone…' : 'Find a post…'}
            />
          </form>
          <div className="spacer" />
          <button className="btn icon ghost" type="button" onClick={toggleTheme} aria-label="Switch light/dark mode" title="Switch light/dark mode">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <div className="row" style={{ gap: 10 }}>
            <Avatar user={user} size={32} />
            <div style={{ lineHeight: 1.2 }} className="hide-sm">
              <div style={{ fontWeight: 600, fontSize: 13.5 }}>{user.name}</div>
              <StatusBadge value={user.role} />
            </div>
          </div>
          <button
            className="btn sm"
            type="button"
            onClick={async () => {
              await signOut();
              router.replace('/login');
            }}
          >
            <LogOut size={14} /> <span className="hide-xs">Sign out</span>
          </button>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}

// Wrap admin-only pages: reviewers get a friendly message instead of an error.
export function AdminOnly({ children }) {
  const { isAdmin } = useAuth();
  if (isAdmin) return children;
  return (
    <div className="card card-pad" style={{ maxWidth: 560 }}>
      <h3>Admins only</h3>
      <p className="muted">This page is for accounts with the Admin role. Reviewers can use the Moderation and Content pages. Ask an admin if you need access.</p>
    </div>
  );
}
