'use client';

import { useActionState } from 'react';
import { login } from './actions';

export default function LoginForm() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="form card" style={{ padding: 20, maxWidth: 380 }}>
      <label className="field">
        <span>অ্যাডমিন পাসওয়ার্ড</span>
        <input className="input" type="password" name="password" required autoFocus autoComplete="current-password" />
      </label>
      {error && <div className="msg msg-err" role="alert">{error}</div>}
      <button className="btn btn-navy" disabled={pending}>{pending ? '…' : 'ঢুকতে দাও'}</button>
    </form>
  );
}
