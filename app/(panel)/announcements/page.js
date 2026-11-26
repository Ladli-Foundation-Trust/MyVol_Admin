'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  BellOff,
  CalendarClock,
  Copy,
  ExternalLink,
  Eye,
  FlaskConical,
  ImagePlus,
  Trash2,
  Link2,
  Megaphone,
  Send,
  Smartphone,
  Users,
  X,
  XCircle,
  Zap,
  Undo2,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useApi, useDebounced, useQueryState } from '@/lib/useApi';
import { ago, dateTime, num } from '@/lib/format';
import { Badge, Callout, Card, Empty, ErrorBox, LoadingRows, PageHead, Pager, Seg, Spinner, Stat, StatusBadge, Table } from '@/components/ui';
import { DailyBars } from '@/components/charts';
import { useFeedback } from '@/components/feedback';
import { AdminOnly } from '@/components/Shell';

const DRAFT_KEY = 'myvol-admin.announcementDraft';
const EMPTY = { title: '', body: '', linkUrl: '', image: null, audienceMode: 'everyone', roles: [], city: '', causes: [], activity: '', when: 'now', sendAt: '' };

const ACTIVITY = [
  { value: '', label: 'Anyone' },
  { value: 'active:7', label: 'Used the app in the last 7 days' },
  { value: 'active:30', label: 'Used the app in the last 30 days' },
  { value: 'inactive:14', label: 'Not seen for 14+ days (bring them back)' },
  { value: 'inactive:30', label: 'Not seen for 30+ days (bring them back)' },
  { value: 'joined:7', label: 'Joined in the last 7 days (welcome)' },
  { value: 'joined:30', label: 'Joined in the last 30 days' },
];

const LINKS = [
  { label: 'No link', value: '' },
  { label: 'myvol.org', value: 'https://myvol.org' },
];

const TEMPLATES = [
  { title: 'Welcome to MyVol 💜', body: 'Thank you for joining! Share your first volunteering activity and inspire someone today.', audience: { activity: 'joined:7' } },
  { title: 'We miss you!', body: 'Volunteers near you have been busy. Open MyVol to see what they did and share your next activity.', audience: { activity: 'inactive:30' } },
  { title: 'Volunteer Week starts Monday', body: 'Post what you do this week with #VolunteerWeek. The most inspiring activities will be featured on Explore.', audience: {} },
  { title: 'New feature: Ripples', body: 'See who your activities inspired. Open your profile and tap your Ripple card.', audience: {} },
];

// The form → the API's audience object.
const toAudience = (f) => {
  if (f.audienceMode === 'everyone') return {};
  const a = {};
  if (f.roles.length) a.roles = f.roles;
  if (f.city.trim().length >= 2) a.city = f.city.trim();
  if (f.causes.length) a.causes = f.causes;
  if (f.activity) {
    const [kind, d] = f.activity.split(':');
    a[{ active: 'activeWithinDays', inactive: 'inactiveForDays', joined: 'joinedWithinDays' }[kind]] = Number(d);
  }
  return a;
};

const fromAudience = (a = {}) => ({
  audienceMode: Object.keys(a).length && !a.userIds ? 'filter' : 'everyone',
  roles: a.roles?.map((r) => r.toLowerCase()) ?? [],
  city: a.city ?? '',
  causes: a.causes ?? [],
  activity: a.activeWithinDays ? `active:${a.activeWithinDays}` : a.inactiveForDays ? `inactive:${a.inactiveForDays}` : a.joinedWithinDays ? `joined:${a.joinedWithinDays}` : '',
});

function PhonePreview({ title, body, linkUrl, imageUrl }) {
  const t = title.trim() || 'Your headline';
  const b = body.trim() || 'Your message appears here. Keep it short and friendly.';
  return (
    <div className="stack" style={{ gap: 14 }}>
      <div>
        <div className="faint small" style={{ marginBottom: 6 }}>
          <Smartphone size={12} style={{ verticalAlign: -1 }} /> Phone notification
        </div>
        <div style={{ background: 'linear-gradient(160deg,#1c1840,#0b0b10)', borderRadius: 22, padding: 14 }}>
          <div style={{ background: 'rgba(255,255,255,.95)', color: '#12121a', borderRadius: 16, padding: '10px 12px', boxShadow: '0 4px 20px rgba(0,0,0,.3)' }}>
            <div className="row" style={{ gap: 6, fontSize: 11.5, color: '#666' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="" style={{ width: 14, height: 14, borderRadius: 4 }} />
              MyVol · now
            </div>
            <div style={{ fontWeight: 700, fontSize: 13.5, marginTop: 3 }}>{t}</div>
            <div style={{ fontSize: 13, color: '#333', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{b}</div>
            {imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageUrl} alt="" style={{ width: '100%', aspectRatio: '2 / 1', objectFit: 'cover', borderRadius: 10, marginTop: 8 }} />
            )}
          </div>
        </div>
      </div>
      <div>
        <div className="faint small" style={{ marginBottom: 6 }}>In the app’s Notifications list</div>
        <div className="card" style={{ padding: 12, display: 'flex', gap: 10, background: 'var(--primary-soft)', borderColor: 'transparent' }}>
          <span style={{ width: 40, height: 40, borderRadius: 20, background: 'var(--surface)', display: 'grid', placeItems: 'center', color: 'var(--primary)', flexShrink: 0 }}>
            <Megaphone size={18} />
          </span>
          <div style={{ fontSize: 13.5, minWidth: 0, flex: 1 }}>
            <strong>{t}:</strong> {b} <span className="faint">just now</span>
            {linkUrl && (
              <div className="small" style={{ color: 'var(--primary-text)', marginTop: 4 }}>
                <ExternalLink size={11} /> Tapping opens {linkUrl}
              </div>
            )}
          </div>
          {imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="" style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} />
          )}
        </div>
      </div>
    </div>
  );
}

// Uploaded first (the server turns it into a JPEG of at most 1200 px), so the
// preview shows exactly what members get.
const MAX_MB = 10;
const TYPES = /^image\/(jpeg|png|webp|heic|heif)$/;

function ImageField({ image, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);

  const pick = async (file) => {
    if (!file) return;
    setError('');
    if (!TYPES.test(file.type)) {
      setError('Choose a JPEG, PNG, WebP or HEIC picture.');
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError('The picture is larger than ' + MAX_MB + ' MB.');
      return;
    }
    setBusy(true);
    try {
      onChange(await api.upload('/admin/announcements/image', file, 'image'));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field">
      <label>
        <ImagePlus size={13} style={{ verticalAlign: -2 }} /> Picture (optional)
      </label>
      {image ? (
        <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image.imageUrl} alt="" style={{ width: 200, aspectRatio: '2 / 1', objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border)' }} />
          <div className="stack" style={{ gap: 6 }}>
            {image.width ? (
              <span className="faint small">
                {image.width} × {image.height} px{image.bytes ? ' · ' + Math.round(image.bytes / 1024) + ' KB' : ''}
              </span>
            ) : null}
            <button className="btn sm" type="button" onClick={() => onChange(null)}>
              <Trash2 size={14} /> Remove picture
            </button>
          </div>
        </div>
      ) : (
        <label
          className="dropzone"
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            pick(e.dataTransfer.files?.[0]);
          }}
          style={{
            border: '2px dashed ' + (over ? 'var(--primary)' : 'var(--border-strong)'),
            background: over ? 'var(--primary-soft)' : 'var(--surface-2)',
            borderRadius: 12,
            padding: '18px 14px',
            textAlign: 'center',
            cursor: 'pointer',
            fontWeight: 400,
          }}
        >
          <input type="file" accept="image/jpeg,image/png,image/webp,image/heic" style={{ display: 'none' }} onChange={(e) => pick(e.target.files?.[0])} />
          {busy ? (
            <span className="row" style={{ justifyContent: 'center' }}>
              <Spinner /> Uploading…
            </span>
          ) : (
            <>
              <ImagePlus size={22} className="faint" />
              <div>
                <strong>Drop a picture here</strong> or click to choose
              </div>
              <div className="faint small">Wide pictures (2:1, e.g. 1200 × 600) look best in phone notifications. Up to {MAX_MB} MB.</div>
            </>
          )}
        </label>
      )}
      {error && (
        <span className="small" style={{ color: 'var(--red)' }}>
          {error}
        </span>
      )}
    </div>
  );
}

function Composer({ initial, onSent }) {
  const { confirm, toast } = useFeedback();
  const [f, setF] = useState(initial);
  const set = (patch) => setF((s) => ({ ...s, ...patch }));
  const { data: options } = useApi('/admin/announcements/options');
  const audience = useMemo(() => toAudience(f), [f]);
  const audienceKey = useDebounced(JSON.stringify(audience), 400);
  const [reach, setReach] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => setF(initial), [initial]);

  // Keep the draft for this tab, so a session that ends mid-way (sign-in page) or a
  // reload doesn't throw away a half-written message.
  useEffect(() => {
    if (initial !== EMPTY) return;
    try {
      const saved = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null');
      if (saved && (saved.title || saved.body)) setF({ ...EMPTY, ...saved });
    } catch {
      /* storage blocked or bad JSON: start empty */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    try {
      if (f.title.trim() || f.body.trim()) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(f));
      else sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      /* storage blocked */
    }
  }, [f]);

  useEffect(() => {
    let alive = true;
    setReach(null);
    api
      .post('/admin/announcements/audience', { audience: JSON.parse(audienceKey) })
      .then((r) => alive && setReach(r.data))
      .catch((e) => alive && setReach({ error: e.message }));
    return () => {
      alive = false;
    };
  }, [audienceKey]);

  const valid = f.title.trim().length >= 3 && f.body.trim().length >= 3 && (f.when === 'now' || f.sendAt);
  const payload = (test) => ({
    title: f.title.trim(),
    body: f.body.trim(),
    ...(f.linkUrl.trim() && { linkUrl: f.linkUrl.trim() }),
    ...(f.image && { imageKey: f.image.imageKey }),
    audience,
    ...(f.when === 'later' && !test && f.sendAt && { sendAt: new Date(f.sendAt).toISOString() }),
    test,
  });

  const sendTest = async () => {
    setBusy(true);
    setError('');
    try {
      await api.post('/admin/announcements', payload(true));
      toast('Test sent to you. Check the MyVol app on your phone.');
      onSent();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    const later = f.when === 'later';
    const done = await confirm({
      title: later ? 'Schedule this announcement?' : `Send to ${num(reach?.count ?? 0)} people now?`,
      message: later
        ? `It goes out on ${dateTime(f.sendAt)} to everyone who matches then (${reach?.description ?? ''}).`
        : `${reach?.description ?? 'Everyone'}. It appears in their Notifications list right away, and as a phone notification for those who allow it. You can withdraw it from the list later, but phone notifications already shown can’t be taken back.`,
      confirmLabel: later ? 'Schedule' : 'Send now',
      tone: later ? 'primary' : 'success',
      body: (
        <div className="card" style={{ padding: 12, background: 'var(--surface-2)', marginBottom: 4 }}>
          {f.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={f.image.imageUrl} alt="" style={{ width: '100%', aspectRatio: '2 / 1', objectFit: 'cover', borderRadius: 8, marginBottom: 8 }} />
          )}
          <strong>{f.title}</strong>
          <div className="muted small" style={{ whiteSpace: 'pre-wrap' }}>
            {f.body}
          </div>
        </div>
      ),
      action: () => api.post('/admin/announcements', payload(false)),
      success: later ? 'Announcement scheduled' : 'Announcement sent',
    });
    if (done) {
      setF(EMPTY);
      onSent();
    }
  };

  const toggle = (key, value) => set({ [key]: f[key].includes(value) ? f[key].filter((x) => x !== value) : [...f[key], value] });
  const minDate = new Date(Date.now() + 5 * 60_000 - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

  return (
    <div className="grid g-main">
      <Card title="Write the message" sub="Short and friendly works best. Members can turn announcements off, so don’t send too often.">
        <div className="stack" style={{ gap: 14 }}>
          <div>
            <div className="faint small" style={{ marginBottom: 6 }}>
              Start from an idea
            </div>
            <div className="chips">
              {TEMPLATES.map((tpl) => (
                <button key={tpl.title} type="button" className="chip" onClick={() => setF({ ...EMPTY, title: tpl.title, body: tpl.body, ...fromAudience({}), ...(tpl.audience.activity && { audienceMode: 'filter', activity: tpl.audience.activity }) })}>
                  {tpl.title}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label htmlFor="a-title">
              Headline <span className="faint small">({f.title.length}/80)</span>
            </label>
            <input id="a-title" className="input" maxLength={80} value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Volunteer Week starts Monday" />
          </div>
          <div className="field">
            <label htmlFor="a-body">
              Message <span className="faint small">({f.body.length}/500)</span>
            </label>
            <textarea id="a-body" className="textarea" rows={4} maxLength={500} value={f.body} onChange={(e) => set({ body: e.target.value })} placeholder="What do you want members to know or do?" />
          </div>
          <div className="field">
            <label htmlFor="a-link">
              <Link2 size={13} style={{ verticalAlign: -2 }} /> Where tapping goes (optional)
            </label>
            <div className="chips" style={{ marginBottom: 4 }}>
              {LINKS.map((l) => (
                <button key={l.label} type="button" className="chip" style={f.linkUrl === l.value ? { borderColor: 'var(--primary)', color: 'var(--primary-text)' } : undefined} onClick={() => set({ linkUrl: l.value })}>
                  {l.label}
                </button>
              ))}
            </div>
            <input id="a-link" className="input" value={f.linkUrl} onChange={(e) => set({ linkUrl: e.target.value })} placeholder="https://… or myvolapp://…" />
            <span className="hint">
              No link: tapping opens the message in the app. A myvol.org post or profile link (…/post/…, …/user/…) opens that screen in the app; other web pages open in the browser.
            </span>
          </div>

          <ImageField image={f.image} onChange={(image) => set({ image })} />

          <div className="field">
            <label>
              <Users size={13} style={{ verticalAlign: -2 }} /> Who gets it
            </label>
            <Seg
              value={f.audienceMode}
              onChange={(audienceMode) => set({ audienceMode })}
              options={[
                { value: 'everyone', label: 'Everyone' },
                { value: 'filter', label: 'Choose a group' },
              ]}
            />
          </div>
          {f.audienceMode === 'filter' && (
            <div className="card" style={{ padding: 14, background: 'var(--surface-2)', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="grid g-2" style={{ gap: 12 }}>
                <div className="field">
                  <label htmlFor="a-city">City</label>
                  <input id="a-city" className="input" value={f.city} onChange={(e) => set({ city: e.target.value })} placeholder="Any city, e.g. Pune" />
                </div>
                <div className="field">
                  <label htmlFor="a-act">Activity</label>
                  <select id="a-act" className="select" value={f.activity} onChange={(e) => set({ activity: e.target.value })}>
                    {ACTIVITY.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="field">
                <label>Causes they care about (any of)</label>
                <div className="chips">
                  {(options?.causes ?? []).map((c) => (
                    <button key={c} type="button" className="chip" style={f.causes.includes(c) ? { background: 'var(--primary)', color: '#fff', borderColor: 'var(--primary)' } : undefined} onClick={() => toggle('causes', c)}>
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label>Account type</label>
                <div className="chips">
                  {[
                    ['user', 'Members'],
                    ['reviewer', 'Reviewers'],
                    ['admin', 'Admins'],
                  ].map(([v, l]) => (
                    <button key={v} type="button" className="chip" style={f.roles.includes(v) ? { background: 'var(--primary)', color: '#fff', borderColor: 'var(--primary)' } : undefined} onClick={() => toggle('roles', v)}>
                      {l}
                    </button>
                  ))}
                </div>
                <span className="hint">Nothing selected = everyone. Pick only “Reviewers” and “Admins” to message the staff.</span>
              </div>
            </div>
          )}

          <div className="callout tone-violet" style={{ alignItems: 'center' }}>
            <Users size={18} />
            {!reach ? (
              <span className="row">
                <Spinner /> Counting…
              </span>
            ) : reach.error ? (
              <span>{reach.error}</span>
            ) : (
              <div>
                <strong>Reaches {num(reach.count)} {reach.count === 1 ? 'person' : 'people'}</strong> · {reach.description}
                <div className="small">
                  <Smartphone size={12} style={{ verticalAlign: -1 }} /> {num(Math.max(0, reach.withPush - reach.optedOut))} get a phone notification ·{' '}
                  <BellOff size={12} style={{ verticalAlign: -1 }} /> {num(reach.optedOut)} turned announcements off (they still see it in the app)
                </div>
              </div>
            )}
          </div>

          <div className="field">
            <label>When</label>
            <div className="row wrap">
              <Seg
                value={f.when}
                onChange={(when) => set({ when })}
                options={[
                  { value: 'now', label: 'Send now', icon: Zap },
                  { value: 'later', label: 'Schedule', icon: CalendarClock },
                ]}
              />
              {f.when === 'later' && <input type="datetime-local" className="input" min={minDate} value={f.sendAt} onChange={(e) => set({ sendAt: e.target.value })} />}
            </div>
            {f.when === 'later' && <span className="hint">Your local time. Up to 60 days ahead. It goes out within a minute of this time.</span>}
          </div>

          {error && <div className="callout tone-red">{error}</div>}

          <div className="row wrap" style={{ justifyContent: 'flex-end', gap: 8, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
            <button className="btn" type="button" disabled={!valid || busy} onClick={sendTest} title="Only you get it, so you can check how it looks on your phone">
              <FlaskConical size={15} /> Send a test to me
            </button>
            <button className="btn primary" type="button" disabled={!valid || busy || !reach || reach.error || reach.count === 0} onClick={submit}>
              {f.when === 'later' ? <CalendarClock size={15} /> : <Send size={15} />}
              {f.when === 'later' ? 'Schedule' : `Send to ${num(reach?.count ?? 0)}`}
            </button>
          </div>
        </div>
      </Card>
      <Card title="Preview" sub="Roughly how members will see it">
        <PhonePreview title={f.title} body={f.body} linkUrl={f.linkUrl} imageUrl={f.image?.imageUrl} />
        <div className="mt">
          <Callout>
            Members who turned off <strong>Announcements</strong> in their notification settings, or are in quiet hours (10 pm–7 am), get it silently in the app with no phone alert.
          </Callout>
        </div>
      </Card>
    </div>
  );
}

function Detail({ id, onClose, onChanged, onDuplicate }) {
  const { data, error, reload } = useApi(`/admin/announcements/${id}`);
  const { confirm } = useFeedback();
  const a = data?.announcement;
  const act = async (opts) => {
    if (await confirm(opts)) {
      reload();
      onChanged();
    }
  };
  return (
    <div className="overlay" style={{ placeItems: 'stretch end', padding: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer">
        <div className="row" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
          <h3 style={{ flex: 1 }}>Announcement</h3>
          <button className="btn icon ghost" type="button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div style={{ padding: 20 }} className="stack">
          <ErrorBox error={error} onRetry={reload} />
          {!a ? (
            <LoadingRows rows={4} />
          ) : (
            <>
              <div className="row wrap" style={{ gap: 8 }}>
                <StatusBadge value={a.status} />
                {a.isTest && <Badge tone="blue">Test</Badge>}
              </div>
              {a.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.imageUrl} alt="" style={{ width: '100%', borderRadius: 12, objectFit: 'cover', maxHeight: 260 }} />
              )}
              <div>
                <h2 style={{ fontSize: 19 }}>{a.title}</h2>
                <p className="muted" style={{ whiteSpace: 'pre-wrap', margin: '6px 0 0' }}>
                  {a.body}
                </p>
                {a.linkUrl && (
                  <div className="small mt" style={{ color: 'var(--primary-text)' }}>
                    <ExternalLink size={12} /> {a.linkUrl}
                  </div>
                )}
              </div>
              <div className="grid g-3" style={{ gap: 10 }}>
                <Stat label="Reached" value={a.recipientsCount} tone="violet" />
                <Stat label="Opened" value={a.readCount} tone="green" />
                <Stat label="Open rate" value={`${a.readRate}%`} tone="teal" />
              </div>
              <dl className="kv">
                <dt>Audience</dt>
                <dd>{a.audienceDescription}</dd>
                <dt>{a.sentAt ? 'Sent' : a.status === 'SCHEDULED' ? 'Goes out' : 'Was planned for'}</dt>
                <dd>{dateTime(a.sentAt ?? a.scheduledAt)}</dd>
                <dt>Written by</dt>
                <dd>{a.createdBy ? `@${a.createdBy.username}` : '—'}</dd>
                <dt>Created</dt>
                <dd>{dateTime(a.createdAt)}</dd>
                {a.withdrawnAt && (
                  <>
                    <dt>Withdrawn</dt>
                    <dd>{dateTime(a.withdrawnAt)}</dd>
                  </>
                )}
              </dl>
              {a.readsByDay?.length > 0 && (
                <Card title="Opens per day">
                  <DailyBars data={a.readsByDay.map((r) => ({ date: r.date, n: r.n }))} series={[{ key: 'n', label: 'Opened' }]} height={160} />
                </Card>
              )}
              <div className="row wrap" style={{ gap: 8 }}>
                <button className="btn" type="button" onClick={() => onDuplicate(a)}>
                  <Copy size={15} /> Use again
                </button>
                {a.status === 'SCHEDULED' && (
                  <>
                    <button
                      className="btn success"
                      type="button"
                      onClick={() =>
                        act({
                          title: 'Send it now?',
                          message: 'It goes out straight away instead of at the scheduled time.',
                          confirmLabel: 'Send now',
                          tone: 'success',
                          action: () => api.post(`/admin/announcements/${a.id}/send-now`),
                          success: 'Sent',
                        })
                      }
                    >
                      <Send size={15} /> Send now
                    </button>
                    <button
                      className="btn danger"
                      type="button"
                      onClick={() =>
                        act({
                          title: 'Cancel this announcement?',
                          message: 'It will not be sent. You can use it again later.',
                          confirmLabel: 'Cancel it',
                          tone: 'danger',
                          action: () => api.post(`/admin/announcements/${a.id}/cancel`),
                          success: 'Cancelled',
                        })
                      }
                    >
                      <XCircle size={15} /> Cancel
                    </button>
                  </>
                )}
                {a.status === 'SENT' && (
                  <button
                    className="btn danger"
                    type="button"
                    onClick={() =>
                      act({
                        title: 'Withdraw this announcement?',
                        message: 'It is removed from everyone’s Notifications list. Phone notifications already shown can’t be recalled.',
                        confirmLabel: 'Withdraw',
                        tone: 'danger',
                        reason: { label: 'Why?', presets: ['Wrong date or details.', 'Sent to the wrong people.', 'Sent by mistake.'] },
                        action: (reason) => api.post(`/admin/announcements/${a.id}/withdraw`, { reason }),
                        success: 'Withdrawn',
                      })
                    }
                  >
                    <Undo2 size={15} /> Withdraw
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

function Announcements() {
  const [f, setF] = useQueryState({ status: '', page: 1, pageSize: 10 });
  const { data, error, loading, reload } = useApi('/admin/announcements', f);
  const [open, setOpen] = useState(null);
  const [draft, setDraft] = useState(EMPTY);
  const by = data?.byStatus ?? {};

  const duplicate = (a) => {
    setOpen(null);
    setDraft({ ...EMPTY, title: a.title, body: a.body, linkUrl: a.linkUrl ?? '', image: a.imageKey ? { imageKey: a.imageKey, imageUrl: a.imageUrl, width: a.imageWidth, height: a.imageHeight } : null, ...fromAudience(a.isTest ? {} : a.audience) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <PageHead
        icon={Megaphone}
        title="Announcements"
        desc="Send a message from the MyVol team to everyone, or to a group (a city, a cause, new or inactive members). It lands in their Notifications list and as a phone notification. Send now or schedule it."
      />

      <div className="grid g-4" style={{ marginBottom: 16 }}>
        <Stat label="Sent" icon={Send} value={by.SENT ?? 0} tone="green" />
        <Stat label="Scheduled" icon={CalendarClock} value={by.SCHEDULED ?? 0} tone="amber" />
        <Stat label="People reached (this page)" icon={Users} value={(data?.items ?? []).reduce((n, a) => n + (a.isTest ? 0 : a.recipientsCount), 0)} tone="violet" />
        <Stat
          label="Average open rate"
          icon={Eye}
          tone="teal"
          help="Of the people who got it, how many opened it in the app. Only real (not test) sent announcements."
          value={(() => {
            const real = (data?.items ?? []).filter((a) => a.status === 'SENT' && !a.isTest && a.recipientsCount);
            return real.length ? `${Math.round(real.reduce((n, a) => n + a.readRate, 0) / real.length)}%` : '—';
          })()}
        />
      </div>

      <Composer initial={draft} onSent={reload} />

      <div className="mt">
        <ErrorBox error={error} onRetry={reload} />
        <Card
          pad={false}
          title="History"
          right={
            <Seg
              value={f.status}
              onChange={(status) => setF({ status })}
              options={[
                { value: '', label: 'All' },
                { value: 'sent', label: 'Sent' },
                { value: 'scheduled', label: 'Scheduled' },
                { value: 'cancelled', label: 'Cancelled' },
                { value: 'withdrawn', label: 'Withdrawn' },
              ]}
            />
          }
        >
          <div style={{ height: 12 }} />
          {loading && !data ? (
            <LoadingRows rows={3} />
          ) : (
            <Table
              rows={data?.items}
              onRowClick={(a) => setOpen(a.id)}
              empty={<Empty icon={Megaphone} title="No announcements yet" text="Write your first one above. Try “Send a test to me” first." />}
              columns={[
                {
                  key: 'msg',
                  label: 'Message',
                  render: (a) => (
                    <div className="row" style={{ gap: 10, maxWidth: 440 }}>
                      {a.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={a.imageUrl} alt="" style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} />
                      ) : null}
                      <div style={{ minWidth: 0 }}>
                        <div className="row" style={{ gap: 6 }}>
                          <strong className="ellipsis">{a.title}</strong>
                          {a.isTest && <Badge tone="blue">Test</Badge>}
                        </div>
                        <div className="faint small ellipsis">{a.body}</div>
                      </div>
                    </div>
                  ),
                },
                { key: 'aud', label: 'Audience', render: (a) => <span className="small">{a.audienceDescription}</span> },
                { key: 'status', label: 'Status', render: (a) => <StatusBadge value={a.status} /> },
                {
                  key: 'when',
                  label: 'When',
                  render: (a) => (
                    <span className="small muted" title={dateTime(a.sentAt ?? a.scheduledAt)}>
                      {a.status === 'SCHEDULED' ? `goes out ${ago(a.scheduledAt)}` : a.sentAt ? ago(a.sentAt) : `written ${ago(a.createdAt)}`}
                    </span>
                  ),
                },
                { key: 'reach', label: 'Reached', className: 'num', render: (a) => num(a.recipientsCount) },
                {
                  key: 'rate',
                  label: 'Opened',
                  render: (a) =>
                    a.status === 'SENT' ? (
                      <div className="row" style={{ gap: 8, minWidth: 130 }}>
                        <div className="bar-track" style={{ flex: 1 }}>
                          <div className="bar-fill" style={{ width: `${a.readRate}%`, background: 'var(--chart-2)' }} />
                        </div>
                        <span className="small">{a.readRate}%</span>
                      </div>
                    ) : (
                      <span className="faint">—</span>
                    ),
                },
              ]}
            />
          )}
          <Pager data={data} onPage={(page) => setF({ page })} />
        </Card>
      </div>

      {open && <Detail id={open} onClose={() => setOpen(null)} onChanged={reload} onDuplicate={duplicate} />}
    </>
  );
}

export default function AnnouncementsPage() {
  return (
    <AdminOnly>
      <Announcements />
    </AdminOnly>
  );
}
