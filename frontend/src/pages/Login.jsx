import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import { describe, Field } from '../components/ui.jsx';
import { browserZone, formatDateTime } from '../time.js';

export function Login() {
  const { login, notice, connectionError, retry } = useAuth();
  const [form, setForm] = useState({ username: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = ({ target: { name, value } }) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: null }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const missing = {
      ...(!form.username.trim() && { username: 'Enter your username.' }),
      ...(!form.password && { password: 'Enter your password.' }),
    };
    setErrors(missing);
    if (Object.keys(missing).length) return;
    setBusy(true);
    try {
      await login(form);
    } catch (err) {
      setErrors({ ...err.fields, form: Object.keys(err.fields).length ? null : err.message });
      setBusy(false);
    }
  };

  return (
    <main className="login">
      <section className="login-panel">
        <p className="brand"><img src="/icon.svg" alt="" width="34" height="34" />Eventboard</p>
        {notice?.code === 'SESSION_REPLACED' ? (
          <div className="message warning" role="alert">
            <strong>You have been logged out here</strong>
            You logged in from another browser: {notice.replacedBy.browser} on {notice.replacedBy.os},{' '}
            {formatDateTime(notice.replacedBy.at, browserZone)}. Only one login can be active at a time.
          </div>
        ) : notice && <div className="message warning" role="alert">{notice.message}</div>}
        {connectionError && (
          <div className="message error" role="alert">
            {connectionError}
            <button type="button" className="link" onClick={retry}>Try again</button>
          </div>
        )}
        <h1>{notice?.code === 'SESSION_REPLACED' ? 'Log in to continue here' : 'Log in'}</h1>
        <form onSubmit={submit} noValidate>
          <Field id="username" label="Username" error={errors.username}>
            <input {...describe('username', { error: errors.username })} name="username" value={form.username} onChange={set} autoComplete="username" autoCapitalize="none" autoFocus />
          </Field>
          <Field id="password" label="Password" error={errors.password}>
            <input {...describe('password', { error: errors.password })} name="password" type="password" value={form.password} onChange={set} autoComplete="current-password" />
          </Field>
          {errors.form && <p className="message error" role="alert">{errors.form}</p>}
          <button className="button wide" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        </form>
      </section>
      <aside className="login-art" aria-hidden="true">
        <ClockFace />
      </aside>
    </main>
  );
}

const TICKS = Array.from({ length: 60 }, (_, index) => index);

function ClockFace() {
  return (
    <svg viewBox="-200 -200 400 400">
      {TICKS.map((tick) => (
        <rect
          key={tick}
          x={tick % 5 ? -1.5 : -4}
          y="-185"
          width={tick % 5 ? 3 : 8}
          height={tick % 5 ? 16 : 34}
          rx="1.5"
          className={tick < 21 ? 'passed' : ''}
          transform={`rotate(${tick * 6})`}
        />
      ))}
      <path d="M0 0V-95" className="hand" transform="rotate(243)" />
      <path d="M0 0V-140" className="hand minute" transform="rotate(126)" />
      <circle r="11" />
    </svg>
  );
}
