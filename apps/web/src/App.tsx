import { useCallback, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { SplashEnterGate } from './components/SplashEnterGate';
import { useAuth } from './auth/AuthContext';
import { HomePage } from './pages/HomePage';
import { BriefingPage } from './pages/BriefingPage';
import { MissionPage } from './pages/MissionPage';
import { LoginPage } from './pages/LoginPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfilePage } from './pages/ProfilePage';
import { LeaderboardPage } from './pages/LeaderboardPage';

const APP_SPLASH_KEY = 'ftp-app-splash-dismissed';

function splashAlreadyDismissed(): boolean {
  try {
    return localStorage.getItem(APP_SPLASH_KEY) === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const { pathname } = useLocation();
  const { user, loading: authLoading } = useAuth();
  const [splashDone, setSplashDone] = useState(splashAlreadyDismissed);

  const onSplashEnter = useCallback(() => {
    try {
      localStorage.setItem(APP_SPLASH_KEY, '1');
    } catch {
      //
    }
    setSplashDone(true);
  }, []);

  if (!splashDone) {
    return <SplashEnterGate onEnter={onSplashEnter} />;
  }

  const showHomeNav = pathname !== '/';

  return (
    <div className="app-shell">
      <header className="top-bar top-bar--spread">
        {showHomeNav ? (
          <Link className="brand brand--home-nav" to="/">
            ← Go home
          </Link>
        ) : (
          <span className="brand brand--spacer" aria-hidden />
        )}
        <nav className="top-nav" aria-label="Account">
          <Link className="top-nav__link" to="/leaderboard">
            Leaderboard
          </Link>
          {!authLoading && user ? (
            <Link className="top-nav__link" to="/profile">
              Profile
            </Link>
          ) : !authLoading ? (
            <Link className="top-nav__link" to="/login">
              Sign in
            </Link>
          ) : null}
        </nav>
      </header>
      <main className="main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/mission/:missionId/brief" element={<BriefingPage />} />
          <Route path="/play/:sessionId" element={<MissionPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
