import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PasswordInput } from '../components/PasswordInput';
import { PageShell } from '../components/PageShell';
import { useAuth } from '../auth/AuthContext';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const err = await register({
      email,
      username,
      password,
      displayName: displayName.trim() || undefined,
    });
    setBusy(false);
    if (err) {
      setError(err);
      return;
    }
    navigate('/profile');
  }

  return (
    <PageShell>
      <section className="home-intro-panel page-panel--narrow">
        <h1 className="page-title">Create account</h1>
        <p className="lead">Join the trail and compete on the leaderboard.</p>
        {error ? <div className="error-banner">{error}</div> : null}
        <form className="auth-form" onSubmit={onSubmit}>
          <label>
            Email
            <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>
            Username
            <input
              type="text"
              autoComplete="username"
              required
              pattern="[a-zA-Z0-9_]{3,24}"
              title="3–24 letters, numbers, or underscore"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
          <label>
            Display name <span className="auth-optional">(optional)</span>
            <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </label>
          <label>
            Password
            <PasswordInput
              autoComplete="new-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Creating…' : 'Create account'}
          </button>
        </form>
        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </PageShell>
  );
}
