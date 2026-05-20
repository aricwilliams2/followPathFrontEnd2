import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchLeaderboard,
  fetchMissions,
  fetchMissionsWithScores,
  type LeaderboardResponse,
  type MissionListItem,
  type MissionWithScores,
} from '../api';
import { PageShell } from '../components/PageShell';
import { useAuth } from '../auth/AuthContext';
import { formatMissionTime } from '../formatMissionTime';

const ALL_MISSIONS = 'all';

function pickDefaultMissionFilter(
  missions: MissionListItem[],
  scoredMissions: MissionWithScores[],
  profileRecentSlug?: string
): string {
  if (!missions.length) return '';
  if (scoredMissions.length > 1) return ALL_MISSIONS;
  if (profileRecentSlug) {
    const fromProfile = missions.find((m) => m.slug === profileRecentSlug);
    if (fromProfile) return String(fromProfile.id);
  }
  if (scoredMissions.length === 1) return String(scoredMissions[0].missionId);
  return String(missions[0].id);
}

export function LeaderboardPage() {
  const { user, profile, loading: authLoading } = useAuth();
  const [missions, setMissions] = useState<MissionListItem[]>([]);
  const [scoredMissions, setScoredMissions] = useState<MissionWithScores[]>([]);
  const [missionsError, setMissionsError] = useState<string | null>(null);
  const [missionFilter, setMissionFilter] = useState<string>('');
  const [board, setBoard] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialFilterSet = useRef(false);

  const selectedMission = useMemo(
    () => missions.find((m) => String(m.id) === missionFilter),
    [missions, missionFilter]
  );

  const otherScoredMissions = useMemo(
    () => scoredMissions.filter((m) => String(m.missionId) !== missionFilter),
    [scoredMissions, missionFilter]
  );

  const currentMissionStats = useMemo(
    () => scoredMissions.find((m) => String(m.missionId) === missionFilter),
    [scoredMissions, missionFilter]
  );

  const isAllMissions = missionFilter === ALL_MISSIONS;

  const totalScoredRuns = useMemo(
    () => scoredMissions.reduce((sum, m) => sum + m.runCount, 0),
    [scoredMissions]
  );

  const yourRunsOnOtherMissions = useMemo(() => {
    if (!profile?.recentRuns.length || !missionFilter || isAllMissions) return [];
    const currentId = Number(missionFilter);
    const slugs = new Set(
      profile.recentRuns
        .map((r) => missions.find((m) => m.slug === r.missionSlug))
        .filter((m): m is MissionListItem => Boolean(m) && m.id !== currentId)
        .map((m) => m.id)
    );
    return missions.filter((m) => slugs.has(m.id));
  }, [profile, missions, missionFilter, isAllMissions]);

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    (async () => {
      try {
        const [m, scored] = await Promise.all([fetchMissions(), fetchMissionsWithScores()]);
        if (cancelled) return;
        setMissions(m);
        setScoredMissions(scored);
        setMissionsError(null);
        if (!initialFilterSet.current && m.length > 0) {
          const recentSlug = profile?.recentRuns[0]?.missionSlug;
          setMissionFilter(pickDefaultMissionFilter(m, scored, recentSlug));
          initialFilterSet.current = true;
        }
      } catch {
        if (!cancelled) {
          setMissions([]);
          setScoredMissions([]);
          setMissionsError('Could not load mission list. Is the API running?');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authLoading, profile?.recentRuns]);

  useEffect(() => {
    if (!missionFilter) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const data = await fetchLeaderboard(
          missionFilter === ALL_MISSIONS ? undefined : Number(missionFilter)
        );
        if (!cancelled) setBoard(data);
      } catch {
        if (!cancelled) setError('Could not load leaderboard.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [missionFilter]);

  function entryTimeLabel(entry: LeaderboardResponse['entries'][0]) {
    return formatMissionTime(entry.elapsedSec);
  }

  const missionTitle = board?.missionTitle || selectedMission?.title;

  return (
    <PageShell>
      <section className="home-intro-panel page-panel--wide leaderboard-panel">
        <h1 className="page-title">Leaderboard</h1>
        <p className="lead">
          Each mission has its <strong>own leaderboard</strong>. We show <strong>one rank per player</strong> (their best
          score on that mission) — not every row in the database. When scores tie, <strong>faster times</strong> rank
          higher. Sign in <strong>before</strong> you open the map so your run counts.
        </p>

        {!user ? (
          <p className="leaderboard-signin-hint">
            <Link to="/login">Sign in</Link> or <Link to="/register">Create an account</Link> to appear on the board.
          </p>
        ) : null}

        {missionsError ? <div className="error-banner">{missionsError}</div> : null}

        <div className="filters leaderboard-filters" role="group" aria-label="Leaderboard scope">
          <button
            type="button"
            className="chip"
            data-active={isAllMissions ? 'true' : undefined}
            onClick={() => setMissionFilter(ALL_MISSIONS)}
          >
            All missions
          </button>
          {missions.map((m) => {
            const stats = scoredMissions.find((s) => s.missionId === m.id);
            return (
              <button
                key={m.id}
                type="button"
                className="chip"
                data-active={missionFilter === String(m.id) ? 'true' : undefined}
                onClick={() => setMissionFilter(String(m.id))}
              >
                {m.title}
                {stats ? (
                  <span className="chip-count" title={`${stats.playerCount} players, ${stats.runCount} saved runs`}>
                    {stats.playerCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {error ? <div className="error-banner">{error}</div> : null}
        {loading ? (
          <p className="loading">Loading ranks…</p>
        ) : board && board.entries.length === 0 ? (
          <div className="mission-meta leaderboard-empty">
            <p>
              {isAllMissions ? (
                <>No signed-in scores yet. Complete a mission while signed in to appear here.</>
              ) : (
                <>
                  No signed-in scores for <strong>{missionTitle}</strong> yet. Only runs started while signed in are
                  saved to this mission&apos;s board.
                </>
              )}
            </p>
            {!isAllMissions && yourRunsOnOtherMissions.length > 0 ? (
              <p>
                You have saved scores on:{' '}
                {yourRunsOnOtherMissions.map((m, i) => (
                  <span key={m.id}>
                    {i > 0 ? ', ' : null}
                    <button type="button" className="link-button" onClick={() => setMissionFilter(String(m.id))}>
                      {m.title}
                    </button>
                  </span>
                ))}
                .
              </p>
            ) : !isAllMissions && otherScoredMissions.length > 0 ? (
              <p>
                Other missions already have scores — try{' '}
                <button type="button" className="link-button" onClick={() => setMissionFilter(ALL_MISSIONS)}>
                  All missions
                </button>{' '}
                or{' '}
                <button
                  type="button"
                  className="link-button"
                  onClick={() => setMissionFilter(String(otherScoredMissions[0].missionId))}
                >
                  {otherScoredMissions[0].missionTitle}
                </button>
                .
              </p>
            ) : null}
            {!user ? (
              <p>
                <Link to="/login">Sign in</Link>, then play this mission from the briefing screen.
              </p>
            ) : (
              <p>
                <Link to="/">Play this mission</Link> from the home screen while signed in.
              </p>
            )}
          </div>
        ) : board ? (
          <>
            {board.scope === 'global' ? (
              <p className="leaderboard-scope-label">
                All missions — best score per player per trail (scores are <strong>not</strong> added together)
                {totalScoredRuns > 0 ? (
                  <>
                    {' '}
                    · <strong>{board.entries.length}</strong> ranked entries from{' '}
                    <strong>{totalScoredRuns}</strong> saved runs
                  </>
                ) : null}
              </p>
            ) : board.scope === 'mission' && board.missionTitle ? (
              <p className="leaderboard-scope-label">
                Showing ranks for <strong>{board.missionTitle}</strong>
                {board.playerCount != null && board.runCount != null ? (
                  <>
                    {' '}
                    — <strong>{board.playerCount}</strong> player{board.playerCount === 1 ? '' : 's'} ranked
                    {board.runCount > board.playerCount ? (
                      <>
                        {' '}
                        (<strong>{board.runCount}</strong> saved runs in database; repeats count as one rank each)
                      </>
                    ) : null}
                  </>
                ) : currentMissionStats ? (
                  <>
                    {' '}
                    — <strong>{currentMissionStats.playerCount}</strong> player
                    {currentMissionStats.playerCount === 1 ? '' : 's'}
                  </>
                ) : null}
              </p>
            ) : null}
            <ol className={`leaderboard-list${isAllMissions ? ' leaderboard-list--all' : ''}`}>
              <li className="leaderboard-row leaderboard-row--head" aria-hidden>
                <span className="leaderboard-rank">#</span>
                <span className="leaderboard-name">Player</span>
                {isAllMissions ? <span className="leaderboard-mission">Mission</span> : null}
                <span className="leaderboard-time">Time</span>
                <span className="leaderboard-points">Points</span>
              </li>
              {board.entries.map((entry) => {
                const isYou = user && entry.userId === user.id;
                return (
                  <li
                    key={`${entry.userId}-${entry.missionId ?? missionFilter}-${entry.rank}`}
                    className={`leaderboard-row${isYou ? ' leaderboard-row--you' : ''}`}
                  >
                    <span className="leaderboard-rank">#{entry.rank}</span>
                    <span className="leaderboard-name">
                      {entry.displayName}
                      {isYou ? <span className="leaderboard-you-tag">You</span> : null}
                    </span>
                    {isAllMissions && entry.missionTitle ? (
                      <span className="leaderboard-mission" title={entry.missionTitle}>
                        {entry.missionTitle}
                      </span>
                    ) : null}
                    <span className="leaderboard-time" title="Best run time">
                      {entryTimeLabel(entry)}
                    </span>
                    <span className="leaderboard-points">{entry.points} pts</span>
                  </li>
                );
              })}
            </ol>
          </>
        ) : null}

        <p className="auth-switch">
          <Link to="/">Back to missions</Link>
          {user ? (
            <>
              {' '}
              · <Link to="/profile">Your profile</Link>
            </>
          ) : null}
        </p>
      </section>
    </PageShell>
  );
}
