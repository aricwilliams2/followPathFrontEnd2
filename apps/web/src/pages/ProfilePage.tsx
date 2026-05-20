import { FormEvent, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { PasswordInput } from '../components/PasswordInput';
import { PageShell } from '../components/PageShell';
import { useAuth } from '../auth/AuthContext';
import { changePassword, updateProfile } from '../api';
import { formatMissionTime } from '../formatMissionTime';

export function ProfilePage() {
  const { user, profile, loading, logout, refreshProfile, token } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saveErr, setSaveErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [pwBusy, setPwBusy] = useState(false);

  if (!token && !loading) {
    return <Navigate to="/login" replace />;
  }

  if (loading || !profile) {
    return (
      <PageShell>
        <p className="loading">Loading profile…</p>
      </PageShell>
    );
  }

  const stats = profile.stats;

  async function onChangePassword(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    if (newPassword !== confirmPassword) {
      setPwErr('New passwords do not match.');
      return;
    }
    setPwBusy(true);
    setPwMsg(null);
    setPwErr(null);
    try {
      const res = await changePassword(token, currentPassword, newPassword);
      setPwMsg(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setPwBusy(false);
    }
  }

  async function onSave(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    setSaveMsg(null);
    setSaveErr(null);
    try {
      await updateProfile(token, {
        displayName: (displayName || profile.user.displayName).trim(),
        username: (username || profile.user.username).trim(),
      });
      await refreshProfile();
      setSaveMsg('Profile updated.');
    } catch (err) {
      setSaveErr(err instanceof Error ? err.message : 'Could not save');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell>
      <section className="home-intro-panel page-panel--narrow">
        <h1 className="page-title">Your profile</h1>
        <p className="lead">
          Signed in as <strong>{user?.displayName || user?.username}</strong> (@{user?.username})
        </p>

        <div className="profile-stats">
          <div className="profile-stat">
            <span className="profile-stat__value">{stats.bestMissionScore}</span>
            <span className="profile-stat__label">Best mission score</span>
          </div>
          <div className="profile-stat">
            <span className="profile-stat__value">{stats.missionsCompleted}</span>
            <span className="profile-stat__label">Runs completed</span>
          </div>
          <div className="profile-stat">
            <span className="profile-stat__value">{stats.totalPoints}</span>
            <span className="profile-stat__label">Total points earned</span>
          </div>
        </div>

        <form className="auth-form profile-form" onSubmit={onSave}>
          <h2 className="profile-section-title">Edit profile</h2>
          <label>
            Display name
            <input
              type="text"
              defaultValue={profile.user.displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </label>
          <label>
            Username
            <input
              type="text"
              defaultValue={profile.user.username}
              pattern="[a-zA-Z0-9_]{3,24}"
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
          {saveErr ? <div className="error-banner">{saveErr}</div> : null}
          {saveMsg ? <p className="mission-meta">{saveMsg}</p> : null}
          <div className="btn-row">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save changes'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={logout}>
              Sign out
            </button>
          </div>
        </form>

        <form className="auth-form profile-form" onSubmit={onChangePassword}>
          <h2 className="profile-section-title">Change password</h2>
          <label>
            Current password
            <PasswordInput
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </label>
          <label>
            New password
            <PasswordInput
              autoComplete="new-password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </label>
          <label>
            Confirm new password
            <PasswordInput
              autoComplete="new-password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </label>
          {pwErr ? <div className="error-banner">{pwErr}</div> : null}
          {pwMsg ? <p className="mission-meta auth-success-msg">{pwMsg}</p> : null}
          <button type="submit" className="btn btn-primary" disabled={pwBusy}>
            {pwBusy ? 'Updating…' : 'Update password'}
          </button>
        </form>

        {profile.recentRuns.length > 0 ? (
          <div className="profile-recent">
            <h2 className="profile-section-title">Recent missions</h2>
            <ul className="profile-run-list">
              {profile.recentRuns.map((run) => (
                <li key={`${run.missionSlug}-${run.completedAt}`}>
                  <strong>{run.missionTitle}</strong>
                  <span>
                    {run.score} pts
                    {run.elapsedSec != null ? ` · ${formatMissionTime(run.elapsedSec)}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <p className="auth-switch">
          <Link to="/leaderboard">View leaderboard</Link> · <Link to="/">Back to missions</Link>
        </p>
      </section>
    </PageShell>
  );
}
