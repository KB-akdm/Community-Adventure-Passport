/**
 * AccountPage.jsx - sign in / sign up / reset password, and (when signed in) profile settings,
 * leaderboard opt-in, sign out and account deletion. Without Supabase it explains guest mode.
 */
import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { usePendingCount } from '../../hooks/useData';
import { displayNameSchema } from '../../lib/schemas';
import { updateProfile, sendPasswordReset, deleteAccount, syncNow } from '../../lib/cloud';
import { Field } from '../../components/UI';
import PageHeader from '../../components/PageHeader';

function GuestInfo() {
  return (
    <>
      <PageHeader icon="community" title="Guest mode" tone="teal">
        Everything is saved on this device only, and it works offline.
      </PageHeader>
      <section className="card">
        <p>Cloud accounts are not set up in this copy of the app. When they are, you can sign in to back up your passport, sync across devices, add private photos and join the leaderboard.</p>
      </section>
    </>
  );
}

function SignedIn() {
  const { user, profile, signOut } = useAuth();
  const pending = usePendingCount();
  const [name, setName] = useState(profile?.displayName ?? user.user_metadata?.display_name ?? '');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function saveName(e) {
    e.preventDefault();
    const parsed = displayNameSchema.safeParse(name);
    if (!parsed.success) return setErr(parsed.error.issues[0].message);
    const m = await updateProfile(user.id, { displayName: parsed.data });
    setErr(m ?? '');
    setMsg(m ? '' : 'Saved!');
  }

  async function toggleBoard(on) {
    const m = await updateProfile(user.id, { showOnLeaderboard: on });
    setErr(m ?? '');
  }

  async function leave() {
    if (pending > 0 && !window.confirm(`${pending} change${pending === 1 ? '' : 's'} have not synced yet and will be lost. Sign out anyway?`)) return;
    await signOut();
  }

  async function remove() {
    if (!window.confirm('Delete your account and ALL your check-ins and photos? This cannot be undone.')) return;
    const m = await deleteAccount();
    if (m) setErr(m);
  }

  return (
    <>
      <PageHeader icon="community" title="My account" tone="violet">
        Signed in as {profile?.displayName ?? user.user_metadata?.display_name ?? 'explorer'}. Your passport syncs automatically.
      </PageHeader>
      <form className="card" onSubmit={saveName} noValidate>
        <h2>Profile</h2>
        <Field id="p-name" label="Display name (not your real name)" error={err}>
          <input id="p-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} />
        </Field>
        <button className="btn" type="submit">Save name</button>
        {msg && <span role="status"> {msg}</span>}
      </form>
      <section className="card">
        <h2>Privacy</h2>
        <label className="check">
          <input type="checkbox" checked={profile?.showOnLeaderboard ?? false} onChange={(e) => toggleBoard(e.target.checked)} /> Show my display name and stamp count on the leaderboard
        </label>
        <p className="muted">Off by default. Only your display name and stamp count are ever shown, never your email or photos.</p>
      </section>
      <section className="card">
        <h2>Sync</h2>
        <p>{pending ? `${pending} change${pending === 1 ? '' : 's'} waiting to upload.` : 'Everything is backed up.'}</p>
        <button className="btn ghost" onClick={() => syncNow()}>Sync now</button>
      </section>
      <section className="card">
        <button className="btn" onClick={leave}>Sign out</button>{' '}
        <button className="btn danger" onClick={remove}>Delete my account</button>
      </section>
    </>
  );
}

function SignIn() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState('signin');
  const [f, setF] = useState({ email: '', password: '', name: '' });
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setInfo('');
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Enter a valid email address');
    if (mode === 'signup') {
      const n = displayNameSchema.safeParse(f.name);
      if (!n.success) return setErr(n.error.issues[0].message);
    }
    if (f.password.length < 8) return setErr('Password needs at least 8 characters');
    if (mode === 'signin') return setErr((await signIn(f.email, f.password)) ?? '');
    const r = await signUp(f.email, f.password, f.name.trim());
    setErr(r.error ?? '');
    if (r.needsConfirm) setInfo('Check your email to confirm your account, then sign in.');
  }

  async function reset() {
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Type your email above first');
    const m = await sendPasswordReset(f.email);
    setErr(m ?? '');
    if (!m) setInfo('Password reset email sent.');
  }

  return (
    <>
      <PageHeader icon="community" title={mode === 'signin' ? 'Sign in' : 'Create account'} tone="violet">
        An account backs up your passport and lets you use it on more than one device. You can always keep using guest mode.
      </PageHeader>
      <form className="card" onSubmit={submit} noValidate>
        {mode === 'signup' && (
          <Field id="a-name" label="Display name (not your real name)">
            <input id="a-name" value={f.name} onChange={set('name')} maxLength={30} autoComplete="nickname" />
          </Field>
        )}
        <Field id="a-email" label="Email"><input id="a-email" type="email" value={f.email} onChange={set('email')} autoComplete="email" /></Field>
        <Field id="a-pw" label="Password (8+ characters)"><input id="a-pw" type="password" value={f.password} onChange={set('password')} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} /></Field>
        {err && <p className="error" role="alert">{err}</p>}
        {info && <p role="status">{info}</p>}
        <div className="row">
          <button className="btn" type="submit">{mode === 'signin' ? 'Sign in' : 'Sign up'}</button>
          <button type="button" className="btn ghost" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setErr(''); setInfo(''); }}>
            {mode === 'signin' ? 'Need an account?' : 'Have an account?'}
          </button>
          {mode === 'signin' && <button type="button" className="btn ghost" onClick={reset}>Forgot password</button>}
        </div>
        <p className="muted">Your check-ins made as a guest on this device are uploaded to your account when you sign in.</p>
      </form>
    </>
  );
}

export default function AccountPage() {
  const { cloudEnabled, user, ready } = useAuth();
  if (!cloudEnabled) return <GuestInfo />;
  if (!ready) return <div className="skeleton" aria-busy="true" />;
  return user ? <SignedIn /> : <SignIn />;
}
