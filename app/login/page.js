'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { BarChart3, Eye, EyeOff, Flag, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '@/lib/auth';

function LoginForm() {
  const { user, signIn, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next') || '/';
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && user) router.replace(next.startsWith('/') && !next.startsWith('//') ? next : '/');
  }, [loading, user, router, next]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await signIn(identifier, password);
    } catch (err) {
      setError(err.code === 'RATE_LIMITED' ? 'Too many tries. Wait 15 minutes and try again.' : err.message);
      setBusy(false);
    }
  };

  return (
    <div className="login-wrap">
      <div className="login-art">
        <div className="row" style={{ gap: 12 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" style={{ width: 44, height: 44, borderRadius: 12, background: '#fff', padding: 4 }} />
          <div>
            <div style={{ fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: 20 }}>MyVol Admin</div>
            <div style={{ opacity: 0.7, fontSize: 13 }}>Control centre for the MyVol app</div>
          </div>
        </div>
        <div>
          <h2 style={{ fontSize: 34, lineHeight: 1.15, maxWidth: 440 }}>Keep MyVol safe, kind and growing.</h2>
          <div className="stack" style={{ marginTop: 28, gap: 14, opacity: 0.9 }}>
            {[
              [BarChart3, 'See how many people join, post and volunteer every day'],
              [Flag, 'Review reported posts, comments and accounts in one place'],
              [Users, 'Find any member and help them with their account'],
              [ShieldCheck, 'Every action is saved in an audit log'],
            ].map(([Icon, text]) => (
              <div key={text} className="row" style={{ gap: 12 }}>
                <span style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(255,255,255,.12)', display: 'grid', placeItems: 'center' }}>
                  <Icon size={17} />
                </span>
                {text}
              </div>
            ))}
          </div>
        </div>
        <div style={{ opacity: 0.55, fontSize: 12.5 }}>Ladli Foundation · Staff only</div>
      </div>

      <div className="login-form">
        <form onSubmit={submit}>
          <div>
            <h1 style={{ fontSize: 26 }}>Sign in</h1>
            <p className="muted" style={{ margin: '6px 0 0' }}>
              Use your MyVol account. It needs the <strong>Reviewer</strong> or <strong>Admin</strong> role.
            </p>
          </div>
          <div className="field">
            <label htmlFor="id">Email or username</label>
            <input id="id" className="input" style={{ height: 44 }} value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" autoFocus required />
          </div>
          <div className="field">
            <label htmlFor="pw">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="pw"
                className="input"
                style={{ height: 44, width: '100%', paddingRight: 44 }}
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button type="button" className="btn ghost icon sm" style={{ position: 'absolute', right: 6, top: 7 }} onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          {error && <div className="callout tone-red">{error}</div>}
          <button className="btn primary" style={{ height: 44 }} disabled={busy || loading}>
            {busy && <span className="spinner" style={{ width: 14, height: 14 }} />}
            Sign in
          </button>
          <p className="faint small" style={{ margin: 0 }}>
            Forgot your password? Reset it in the MyVol app, then sign in here. To get staff access, an admin opens <em>Staff &amp; roles</em> and gives your account a role.
          </p>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
