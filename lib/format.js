// Display helpers. Indian number grouping and dates, since the team and users are in India.

const nf = new Intl.NumberFormat('en-IN');
export const num = (n) => (n === null || n === undefined ? '—' : nf.format(n));

export const compact = (n) => {
  if (n === null || n === undefined) return '—';
  if (Math.abs(n) >= 10_000_000) return `${(n / 10_000_000).toFixed(1).replace(/\.0$/, '')} Cr`;
  if (Math.abs(n) >= 100_000) return `${(n / 100_000).toFixed(1).replace(/\.0$/, '')} L`;
  if (Math.abs(n) >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return nf.format(n);
};

export const bytes = (b) => {
  if (!b && b !== 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  let v = b;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${v.toFixed(v < 10 && i > 0 ? 1 : 0)} ${units[i]}`;
};

export const date = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const dateTime = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—';
export const shortDay = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export const ago = (d) => {
  if (!d) return 'never';
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 0) {
    const f = -s;
    if (f < 3600) return `in ${Math.round(f / 60)} min`;
    if (f < 86400) return `in ${Math.round(f / 3600)} h`;
    return `in ${Math.round(f / 86400)} days`;
  }
  if (s < 45) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  if (s < 86400 * 30) return `${Math.round(s / 86400)} days ago`;
  return date(d);
};

export const duration = (seconds) => {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  return `${m}m`;
};

export const title = (s) => (s ? String(s).toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '—');

// Plain-language names for the codes the API stores.
export const ACTION_LABELS = {
  APPROVE_POST: 'Approved a post',
  REJECT_POST: 'Rejected a post',
  AUTO_HIDE_POST: 'Post hidden automatically (many reports)',
  DELETE_COMMENT: 'Deleted a comment',
  DELETE_STORY: 'Removed a story',
  SUSPEND_USER: 'Suspended an account',
  UNSUSPEND_USER: 'Restored an account',
  SET_ROLE: 'Changed a role',
  DISMISS_REPORT: 'Dismissed a report',
  RESOLVE_REPORT: 'Resolved a report',
  FEATURE_POST: 'Featured a post',
  UNFEATURE_POST: 'Unfeatured a post',
  VERIFY_RIPPLE: 'Verified a ripple link',
  REJECT_RIPPLE: 'Rejected a ripple link',
  FORCE_LOGOUT: 'Signed someone out everywhere',
  VERIFY_EMAIL: 'Verified an email by hand',
  CLEAR_PROFILE: 'Cleared a profile photo/bio',
  SEND_ANNOUNCEMENT: 'Sent an announcement',
  SCHEDULE_ANNOUNCEMENT: 'Scheduled an announcement',
  CANCEL_ANNOUNCEMENT: 'Cancelled an announcement',
  WITHDRAW_ANNOUNCEMENT: 'Withdrew an announcement',
};

export const EVENT_LABELS = {
  signup: 'Signed up',
  login: 'Logged in',
  login_failed: 'Failed login',
  login_blocked: 'Login blocked',
  account_locked: 'Account locked',
  logout: 'Logged out',
  logout_all: 'Logged out of all devices',
  session_revoked: 'Device signed out',
  refresh_token_reuse: 'Stolen token detected',
  password_changed: 'Changed password',
  password_reset_requested: 'Asked to reset password',
  password_reset: 'Reset password',
  email_verified: 'Verified email',
  email_change_requested: 'Asked to change email',
  email_changed: 'Changed email',
  phone_code_sent: 'SMS code sent',
  phone_changed: 'Changed phone',
  username_changed: 'Changed username',
  google_linked: 'Linked Google',
  account_reactivated: 'Came back (reactivated)',
  account_deactivated: 'Deactivated account',
  deletion_scheduled: 'Asked to delete account',
  data_exported: 'Downloaded their data',
  new_device_login: 'Logged in on a new device',
};

export const DANGER_EVENTS = new Set(['login_failed', 'login_blocked', 'account_locked', 'refresh_token_reuse']);

export const REPORT_REASONS = {
  spam: 'Spam',
  nudity: 'Nudity',
  hate_speech: 'Hate speech',
  harassment: 'Harassment / bullying',
  violence: 'Violence',
  self_harm: 'Self-harm',
  false_information: 'False information',
  scam: 'Scam / fraud',
  intellectual_property: 'Copyright',
  fake_account: 'Fake account',
  other: 'Something else',
  bug: 'Bug',
  content: 'Content problem',
  account: 'Account problem',
  idea: 'Idea / suggestion',
};

export const toCsv = (rows, columns) => {
  const esc = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [columns.map((c) => esc(c.label)).join(','), ...rows.map((r) => columns.map((c) => esc(c.value(r))).join(','))].join('\n');
};

export const downloadCsv = (filename, rows, columns) => {
  const blob = new Blob([`﻿${toCsv(rows, columns)}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
