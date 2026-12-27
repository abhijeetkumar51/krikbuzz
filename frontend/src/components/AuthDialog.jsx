import React, { useState } from 'react';

export default function AuthDialog({ onClose, onAuthenticate }) {
  const dialog=React.useRef(null);
  React.useEffect(()=>{
    const node=dialog.current;
    node.showModal();
    node.querySelector('input')?.focus();
    return ()=>node.close();
  },[]);
  const [mode, setMode] = useState('login');
  const [fields, setFields] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(''); const [submitting, setSubmitting] = useState(false);
  async function submit(event) {
    event.preventDefault(); setError(''); setSubmitting(true);
    try { await onAuthenticate(mode, fields); onClose(); } catch (reason) { setError(reason.message); } finally { setSubmitting(false); }
  }
  return <dialog ref={dialog} onCancel={onClose} className="auth-dialog" aria-modal="true" aria-labelledby="auth-title">
    <button className="auth-close" onClick={onClose} aria-label="Close sign in">×</button>
    <p className="live">KRIKBUZZ ACCOUNT</p><h2 id="auth-title">{mode === 'login' ? 'Welcome back' : 'Join the match'}</h2>
    <form onSubmit={submit}>
      {mode === 'register' && <label>Name<input autoComplete="name" autoFocus required minLength="2" maxLength="80" value={fields.name} onChange={(e) => setFields({ ...fields, name: e.target.value })} /></label>}
      <label>Email<input autoFocus={mode === 'login'} required type="email" autoComplete="email" value={fields.email} onChange={(e) => setFields({ ...fields, email: e.target.value })} /></label>
      <label>Password<input required type="password" autoComplete={mode==="login"?"current-password":"new-password"} minLength="8" value={fields.password} onChange={(e) => setFields({ ...fields, password: e.target.value })} /></label>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <button className="auth-submit" disabled={submitting}>{submitting ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
    </form>
    <button className="auth-switch" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>{mode === 'login' ? 'New here? Create an account' : 'Already have an account? Sign in'}</button>
  </dialog>;
}
