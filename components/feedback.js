'use client';

import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert, X } from 'lucide-react';

// Toasts ("Post approved") and the confirm dialog every risky action goes through.
// The dialog can ask for a reason (moderation actions are logged with it) and offers
// ready-made reasons as chips so staff don't have to type.

const FeedbackContext = createContext(null);

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const resolver = useRef(null);

  const toast = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), type === 'error' ? 6000 : 3500);
  }, []);

  // confirm({ title, message, confirmLabel, tone, reason: { label, placeholder, presets, required }, action })
  // `action(reason)` runs inside the dialog (spinner, errors shown in place). Resolves
  // to the action's result, or null when cancelled.
  const confirm = useCallback((opts) => {
    setReason(opts.reason?.initial ?? '');
    setError('');
    setBusy(false);
    setDialog(opts);
    return new Promise((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const close = (value) => {
    setDialog(null);
    resolver.current?.(value);
    resolver.current = null;
  };

  const submit = async (e) => {
    e?.preventDefault();
    const text = reason.trim();
    if (dialog.reason?.required !== false && dialog.reason && text.length < 3) {
      setError('Please write a short reason (at least 3 letters). It is saved in the audit log.');
      return;
    }
    if (!dialog.action) return close({ reason: text });
    setBusy(true);
    setError('');
    try {
      const result = await dialog.action(text);
      if (dialog.success) toast(dialog.success);
      close(result ?? { reason: text });
    } catch (err) {
      setError(err.message || 'Something went wrong');
      setBusy(false);
    }
  };

  const tone = dialog?.tone ?? 'primary';
  const Icon = tone === 'danger' ? ShieldAlert : tone === 'success' ? CheckCircle2 : AlertTriangle;

  return (
    <FeedbackContext.Provider value={{ toast, confirm }}>
      {children}
      {dialog && (
        <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && !busy && close(null)}>
          <form className="modal" onSubmit={submit}>
            <div className="modal-head">
              <span className={`stat`} style={{ padding: 0 }}>
                <span className={`icon tone-${tone === 'danger' ? 'red' : tone === 'success' ? 'green' : 'violet'}`} style={{ width: 42, height: 42, borderRadius: 12, display: 'grid', placeItems: 'center' }}>
                  <Icon size={20} />
                </span>
              </span>
              <div style={{ flex: 1 }}>
                <h3>{dialog.title}</h3>
                {dialog.message && <p>{dialog.message}</p>}
              </div>
              <button type="button" className="btn ghost icon sm" onClick={() => !busy && close(null)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              {dialog.body}
              {dialog.reason && (
                <div className="field">
                  <label htmlFor="reason">{dialog.reason.label ?? 'Reason'}</label>
                  {dialog.reason.presets?.length > 0 && (
                    <div className="chips" style={{ marginBottom: 4 }}>
                      {dialog.reason.presets.map((p) => (
                        <button type="button" key={p} className="chip" onClick={() => setReason(p)}>
                          {p}
                        </button>
                      ))}
                    </div>
                  )}
                  <textarea
                    id="reason"
                    className="textarea"
                    rows={3}
                    autoFocus
                    value={reason}
                    maxLength={300}
                    placeholder={dialog.reason.placeholder ?? 'Write why. The person may see this.'}
                    onChange={(e) => setReason(e.target.value)}
                  />
                  {dialog.reason.hint && <span className="hint">{dialog.reason.hint}</span>}
                </div>
              )}
              {error && (
                <div className="callout tone-red mt">
                  <AlertTriangle size={16} />
                  <div>{error}</div>
                </div>
              )}
            </div>
            <div className="modal-foot">
              <button type="button" className="btn" onClick={() => close(null)} disabled={busy}>
                Cancel
              </button>
              <button type="submit" className={`btn ${tone === 'danger' ? 'danger' : tone === 'success' ? 'success' : 'primary'}`} disabled={busy}>
                {busy && <span className="spinner" style={{ width: 14, height: 14 }} />}
                {dialog.confirmLabel ?? 'Confirm'}
              </button>
            </div>
          </form>
        </div>
      )}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
            {t.message}
          </div>
        ))}
      </div>
    </FeedbackContext.Provider>
  );
}

export const useFeedback = () => useContext(FeedbackContext);
