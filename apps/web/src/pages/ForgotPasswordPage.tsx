import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { resetPasswordByEmail, verifyForgotPasswordEmail } from '../api';
import { PasswordInput } from '../components/PasswordInput';
import { PageShell } from '../components/PageShell';

type Step = 'email' | 'password' | 'done';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onVerifyEmail(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await verifyForgotPasswordEmail(email);
      setVerifiedEmail(res.email);
      setStep('password');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not verify email.');
    } finally {
      setBusy(false);
    }
  }

  async function onResetPassword(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await resetPasswordByEmail(verifiedEmail, password);
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setBusy(false);
    }
  }

  function onUseDifferentEmail() {
    setStep('email');
    setVerifiedEmail('');
    setPassword('');
    setConfirm('');
    setError(null);
  }

  return (
    <PageShell>
      <section className="home-intro-panel page-panel--narrow">
        {step === 'email' ? (
          <>
            <h1 className="page-title">Forgot password</h1>
            <p className="lead">Enter the email on your account. We&apos;ll verify it, then you can set a new password.</p>
            {error ? <div className="error-banner">{error}</div> : null}
            <form className="auth-form" onSubmit={onVerifyEmail}>
              <label>
                Account email
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? 'Checking…' : 'Continue'}
              </button>
            </form>
          </>
        ) : null}

        {step === 'password' ? (
          <>
            <h1 className="page-title">Set new password</h1>
            <p className="lead">
              Account found for <strong>{verifiedEmail}</strong>. Choose a new password below.
            </p>
            {error ? <div className="error-banner">{error}</div> : null}
            <form className="auth-form" onSubmit={onResetPassword}>
              <label>
                Email
                <input type="email" value={verifiedEmail} readOnly disabled />
              </label>
              <label>
                New password
                <PasswordInput
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <label>
                Confirm new password
                <PasswordInput
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </label>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? 'Saving…' : 'Update password'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={onUseDifferentEmail}>
                Use a different email
              </button>
            </form>
          </>
        ) : null}

        {step === 'done' ? (
          <>
            <h1 className="page-title">Password updated</h1>
            <p className="lead auth-success-msg">Your password was changed. Sign in with your new password.</p>
            <div className="btn-row">
              <button type="button" className="btn btn-primary" onClick={() => navigate('/login')}>
                Go to sign in
              </button>
            </div>
          </>
        ) : null}

        {step !== 'done' ? (
          <p className="auth-switch">
            <Link to="/login">Back to sign in</Link>
            {' · '}
            <Link to="/register">Create account</Link>
          </p>
        ) : null}
      </section>
    </PageShell>
  );
}
