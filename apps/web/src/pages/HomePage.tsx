import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { fetchMissions, type MissionListItem } from '../api';
import { useAuth } from '../auth/AuthContext';
import { PageShell } from '../components/PageShell';
import { useMissionArtUrl } from '../useMissionArtUrl';

function MissionPromoCard({ mission }: { mission: MissionListItem }) {
  const cardArt = useMissionArtUrl(mission.slug);
  return (
    <article
      className={`mission-card${cardArt ? ' mission-card--art' : ''}`}
      style={
        cardArt ? ({ ['--mission-card-art' as string]: `url(${cardArt})` } as CSSProperties) : undefined
      }
    >
      <span className="mode-pill">{mission.mode_name}</span>
      <h3>{mission.title}</h3>
      <p className="mission-meta">Difficulty · {mission.difficulty}</p>
      <div className="btn-row">
        <Link className="btn btn-primary" to={`/mission/${mission.id}/brief`}>
          Begin briefing
        </Link>
      </div>
    </article>
  );
}

export function HomePage() {
  const { user, profile, loading: authLoading } = useAuth();
  const [missions, setMissions] = useState<MissionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modeFilter, setModeFilter] = useState<string | 'all'>('all');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchMissions();
        if (!cancelled) setMissions(data);
      } catch {
        if (!cancelled) setError('Could not reach the server. Is the API running and MySQL configured?');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const modes = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of missions) map.set(m.mode_slug, m.mode_name);
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [missions]);

  const filtered = useMemo(() => {
    if (modeFilter === 'all') return missions;
    return missions.filter((m) => m.mode_slug === modeFilter);
  }, [missions, modeFilter]);

  return (
    <PageShell>
      <section className="home-intro-panel">
        <h1 className="page-title ftp-heading-wobble">Choose a trail</h1>
        <p className="lead">
          Scripture-shaped clues unlock each stop across the lands of the biblical story — follow markers on the map, advance the
          path, and restore the mission entrusted to you.
        </p>
        <p className="home-account-line">
          <Link to="/leaderboard">Leaderboard</Link>
          {!authLoading && user && profile ? (
            <>
              {' '}
              · Signed in as <strong>{profile.user.displayName}</strong> (best {profile.stats.bestMissionScore} pts) ·{' '}
              <Link to="/profile">Profile</Link>
            </>
          ) : !authLoading ? (
            <>
              {' '}
              · <Link to="/login">Sign in</Link> to track your score
            </>
          ) : null}
        </p>
        {error && <div className="error-banner">{error}</div>}
        {loading ? (
          <p className="loading">Loading missions…</p>
        ) : (
          <div className="filters" role="group" aria-label="Filter by game mode">
            <button
              type="button"
              className="chip ftp-chip-hop"
              data-active={modeFilter === 'all'}
              onClick={() => setModeFilter('all')}
            >
              All modes
            </button>
            {modes.map(([slug, label]) => (
              <button
                key={slug}
                type="button"
                className="chip ftp-chip-hop"
                data-active={modeFilter === slug}
                onClick={() => setModeFilter(slug)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </section>
      {!loading && !error && filtered.length === 0 ? (
        <section className="home-intro-panel home-empty-missions">
          <p className="lead">No missions are loaded yet.</p>
          <p className="mission-meta">
            Run <code>apps/api/db/seed.sql</code> against your <code>carma</code> database, then refresh this page.
          </p>
        </section>
      ) : null}
      {!loading && filtered.length > 0 ? (
        <div className="mission-grid">
          {filtered.map((mission) => (
            <MissionPromoCard key={mission.id} mission={mission} />
          ))}
        </div>
      ) : null}
    </PageShell>
  );
}
