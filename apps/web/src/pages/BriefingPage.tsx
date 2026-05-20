import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { fetchMission, startSession, type MissionDetail } from '../api';
import { useAuth } from '../auth/AuthContext';
import { PageBackground } from '../components/PageBackground';
import { useMissionArtUrl } from '../useMissionArtUrl';

export function BriefingPage() {
  const { missionId } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [mission, setMission] = useState<MissionDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const idNum = Number(missionId);
  const missionBg = useMissionArtUrl(mission?.slug);

  useEffect(() => {
    if (!missionId || Number.isNaN(idNum)) {
      setError('Invalid mission.');
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const m = await fetchMission(idNum);
        if (!cancelled) setMission(m);
      } catch {
        if (!cancelled) setError('Mission not found or API unreachable.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [missionId, idNum]);

  async function onBegin() {
    if (!idNum || Number.isNaN(idNum)) return;
    setBusy(true);
    setError(null);
    try {
      const session = await startSession(idNum);
      navigate(`/play/${session.sessionId}`);
    } catch {
      setError('Could not start mission. Check the database and API logs.');
      setBusy(false);
    }
  }

  return (
    <>
      <PageBackground imageUrl={missionBg} />
      <div className="briefing-page-viewport">
        <div className="briefing-page-top">
          <Link className="btn btn-ghost briefing-page-back" to="/">
            ← All missions
          </Link>
          {error ? <div className="error-banner">{error}</div> : null}
        </div>
        <div className="briefing-page-spacer" aria-hidden />
        <div className="briefing-page-dock">
          {mission ? (
            <div className="briefing-panel ftp-brief-pop-in">
              <span className="mode-pill">{mission.mode_name}</span>
              <h1 className="page-title" style={{ marginTop: '0.35rem' }}>
                {mission.title}
              </h1>
              <p>{mission.intro_text}</p>
              {!authLoading && !user ? (
                <p className="mission-meta" style={{ marginTop: '1rem' }}>
                  <Link to="/login">Sign in</Link> before opening the map so your score saves to the leaderboard.
                </p>
              ) : null}
              <div className="btn-row ftp-brief-cta-row" style={{ marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-primary ftp-btn-glow-bounce" disabled={busy} onClick={onBegin}>
                  {busy ? 'Opening map…' : 'Open the map'}
                </button>
              </div>
            </div>
          ) : !error ? (
            <p className="loading briefing-page-loading">Preparing briefing…</p>
          ) : null}
        </div>
      </div>
    </>
  );
}
