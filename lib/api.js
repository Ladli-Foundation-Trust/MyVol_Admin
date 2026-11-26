'use client';

// Tiny API client. The access token lives only in memory; the refresh token is the
// API's HTTP-only cookie (path /api/v1/auth), which reaches the API through this app's
// rewrites, so a page reload restores the session with POST /auth/refresh.
// Every response uses the API envelope { status, data | message, code }.

const BASE = '/api/v1';
let accessToken = null;
let refreshing = null;
let onSignedOut = () => {};

export const setSignedOutHandler = (fn) => {
  onSignedOut = fn;
};
export const setAccessToken = (token) => {
  accessToken = token;
};

export class ApiError extends Error {
  constructor(message, status, code, errors) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

const parse = async (res) => {
  let body = null;
  try {
    body = await res.json();
  } catch {
    /* empty or not JSON */
  }
  if (!res.ok) {
    const fieldErrors = body?.errors ? Object.entries(body.errors).map(([k, v]) => `${k} ${Array.isArray(v) ? v.join(', ') : v}`).join('; ') : '';
    // No JSON at all from a 5xx: the proxy couldn't reach the API.
    const fallback = res.status >= 500 && !body ? 'Can’t reach the MyVol server. Try again in a minute.' : `Request failed (${res.status})`;
    throw new ApiError(body?.message || fieldErrors || fallback, res.status, body?.code, body?.errors);
  }
  return body;
};

const qs = (params) => {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue;
    search.set(k, String(v));
  }
  const s = search.toString();
  return s ? `?${s}` : '';
};

const doRefresh = () =>
  fetch(`${BASE}/auth/refresh`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  })
    .then(parse)
    .then((body) => {
      accessToken = body.data.accessToken;
      return body.data;
    });

// One refresh at a time; every request that hit an expired token waits for it.
// Refresh tokens are single-use and a reused one ends the session (theft defence), so
// tabs must not refresh at the same moment with the same cookie: a Web Lock shared by
// every tab of this origin queues them, and each one then sends the newest cookie.
export const refreshSession = () => {
  if (!refreshing) {
    const run = typeof navigator !== 'undefined' && navigator.locks
      ? navigator.locks.request('myvol-admin-refresh', doRefresh)
      : doRefresh();
    refreshing = run.finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
};

const RETRY_CODES = new Set(['TOKEN_EXPIRED', 'NOT_AUTHENTICATED', 'TOKEN_INVALID']);

// `form` (FormData) sends a multipart upload; the browser sets its Content-Type.
export const request = async (method, path, { params, body, form, retry = true } = {}) => {
  const res = await fetch(`${BASE}${path}${qs(params)}`, {
    method,
    credentials: 'same-origin',
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
    },
    body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  if (res.status === 401 && retry) {
    let code;
    try {
      code = (await res.clone().json()).code;
    } catch {
      /* ignore */
    }
    if (!code || RETRY_CODES.has(code)) {
      try {
        await refreshSession();
      } catch {
        accessToken = null;
        onSignedOut();
        throw new ApiError('Your session has ended. Please sign in again.', 401, 'SESSION_ENDED');
      }
      return request(method, path, { params, body, form, retry: false });
    }
    accessToken = null;
    onSignedOut();
  }
  // Staff role taken away while signed in: every call is now 403 FORBIDDEN. Re-check the
  // account once and sign out if it is no longer staff, instead of a panel full of errors.
  if (res.status === 403 && retry && path !== '/auth/me') {
    let code;
    try {
      code = (await res.clone().json()).code;
    } catch {
      /* ignore */
    }
    if (code === 'FORBIDDEN') onForbidden();
  }
  return parse(res);
};

let checkingRole = null;
let onRoleLost = () => {};
export const setRoleLostHandler = (fn) => {
  onRoleLost = fn;
};
const onForbidden = () => {
  if (checkingRole) return;
  checkingRole = request('GET', '/auth/me', { retry: false })
    .then((body) => {
      const role = body?.data?.user?.role;
      if (role !== 'REVIEWER' && role !== 'ADMIN') accessToken = null;
      // null = no longer staff; a user = still staff (maybe ADMIN → REVIEWER).
      onRoleLost(role === 'REVIEWER' || role === 'ADMIN' ? body.data.user : null);
    })
    .catch(() => {})
    .finally(() => {
      checkingRole = null;
    });
};

export const api = {
  get: (path, params) => request('GET', path, { params }).then((b) => b.data),
  post: (path, body = {}) => request('POST', path, { body }),
  del: (path, body) => request('DELETE', path, { body }),
  // One file in form field `field`.
  upload: (path, file, field = 'file') => {
    const form = new FormData();
    form.append(field, file);
    return request('POST', path, { form }).then((b) => b.data);
  },
};

export const login = async (identifier, password) => {
  const body = await request('POST', '/auth/login', { body: { identifier, password, deviceName: 'MyVol Admin (web)' }, retry: false });
  accessToken = body.data.accessToken;
  return body.data;
};

export const logout = async () => {
  try {
    await request('POST', '/auth/logout', { body: {}, retry: false });
  } catch {
    /* already gone */
  }
  accessToken = null;
};
