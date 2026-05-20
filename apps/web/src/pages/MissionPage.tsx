import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchSession, submitAnswer, type SessionState } from '../api';
import { useAuth } from '../auth/AuthContext';
import { mapAnswerLetter } from '../mapChoiceNumbers';
import { seededShuffle } from '../shuffleStable';
import { AnswerAlertToast } from '../components/AnswerAlertToast';
import { MissionMap, type MapChoice } from '../components/MissionMap';
import { PageBackground } from '../components/PageBackground';
import { useMissionArtUrl } from '../useMissionArtUrl';
import { formatMissionTime, useMissionElapsed } from '../formatMissionTime';
import { runPassConfetti, stopPassConfetti } from '../runPassConfetti';

type AnswerToast = {
  variant: 'ok' | 'bad';
  title: string;
  detail?: string;
} | null;

export function MissionPage() {
  const { sessionId } = useParams();
  const { user, refreshProfile } = useAuth();
  const [state, setState] = useState<SessionState | null>(null);
  const [scoreSaved, setScoreSaved] = useState<boolean | null>(null);
  const [toast, setToast] = useState<AnswerToast>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [showEndScreen, setShowEndScreen] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof window.setTimeout> | null>(null);

  const clue = state?.currentClue;
  const playBg = useMissionArtUrl(state?.mission.slug);
  const missionElapsed = useMissionElapsed(state?.startedAt, Boolean(state?.done), state?.elapsedSec);

  const quizOptions = useMemo(() => {
    if (!clue?.options.length || !sessionId) return [];
    const optionIds = [...clue.options].map((o) => o.id).sort((a, b) => a - b).join(',');
    const seed = `${sessionId}-${clue.id}-${optionIds}`;
    const withLabels = clue.options.map((o) => ({
      ...o,
      displayLabel: mapAnswerLetter(o.sortOrder),
    }));
    return seededShuffle(withLabels, seed);
  }, [clue?.id, clue?.options, sessionId]);

  const mapChoices = useMemo((): MapChoice[] => {
    if (!clue) return [];
    return clue.options
      .filter((o): o is typeof o & { lat: number; lng: number } => o.lat != null && o.lng != null)
      .map((o) => ({
        id: o.id,
        text: o.text,
        lat: o.lat,
        lng: o.lng,
        displayLabel: mapAnswerLetter(o.sortOrder),
      }));
  }, [clue?.id, clue?.options]);

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    setShowEndScreen(false);
    setScoreSaved(null);
    (async () => {
      try {
        const s = await fetchSession(sessionId);
        if (!cancelled) setState(s);
      } catch {
        if (!cancelled) setLoadError('Session unavailable. Start again from home.');
      }
    })();
    return () => {
      cancelled = true;
      stopPassConfetti();
    };
  }, [sessionId]);

  useEffect(() => {
    if (!showEndScreen) return;
    return () => stopPassConfetti();
  }, [showEndScreen]);

  useEffect(() => () => stopPassConfetti(), []);

  useEffect(() => {
    if (!clue?.timeLimitSec || !clue.isFinale) {
      setSecondsLeft(null);
      return;
    }
    setSecondsLeft(clue.timeLimitSec);
    const t = window.setInterval(() => {
      setSecondsLeft((n) => (n === null ? n : Math.max(0, n - 1)));
    }, 1000);
    return () => window.clearInterval(t);
  }, [clue?.id, clue?.timeLimitSec, clue?.isFinale]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  function dismissToast() {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = null;
    setToast(null);
  }

  function showAnswerToast(payload: NonNullable<AnswerToast>) {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(payload);
    const ms = payload.variant === 'ok' ? 2900 : 4800;
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToast(null);
    }, ms);
  }

  async function onPick(optionId: number) {
    if (!sessionId || !clue || submitting) return;
    setSubmitting(true);
    dismissToast();
    try {
      const res = await submitAnswer(sessionId, clue.id, optionId);
      setState(res);
      if (res.correct && res.done) {
        if (res.scoreSaved) {
          setScoreSaved(true);
          void refreshProfile();
        }
        runPassConfetti();
        const timeLabel = res.elapsedSec != null ? ` Finished in ${formatMissionTime(res.elapsedSec)}.` : '';
        const saveHint = res.scoreSaved
          ? ' Score saved to the leaderboard — faster times rank higher on ties.'
          : user
            ? ''
            : ' Sign in to save your score on the leaderboard.';
        showAnswerToast({
          variant: 'ok',
          title: 'You passed!',
          detail: `+${res.pointsAwarded} points.${timeLabel} Explore the map, then tap Finish when ready.${saveHint}`,
        });
      }
      else if (res.correct)
        showAnswerToast({
          variant: 'ok',
          title: "That's right!",
          detail: `+${res.pointsAwarded} points added to your trail.`,
        });
      else
        showAnswerToast({
          variant: 'bad',
          title: 'Not quite',
          detail: 'Pray and read again — tap another answer when you’re ready.',
        });
    } catch {
      showAnswerToast({
        variant: 'bad',
        title: 'Could not submit',
        detail: 'Check your connection and try once more.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) {
    return (
      <>
        <PageBackground />
        <div className="error-banner">{loadError}</div>
        <Link to="/">Return home</Link>
      </>
    );
  }

  if (!state) {
    return (
      <>
        <PageBackground />
        <p className="loading">Gathering compass and parchment…</p>
      </>
    );
  }

  if (showEndScreen && state.done) {
    return (
      <>
        <PageBackground imageUrl={playBg} />
        <div className="mission-play-viewport mission-play-viewport--done">
          <div className="mission-play-spacer" aria-hidden />
          <div className="mission-play-stage">
            <div className="clue-panel complete-card mission-play-complete-inner ftp-complete-burst">
              <h2>The scroll is restored.</h2>
              <p className="mission-meta">
                Score <strong>{state.score}</strong>
                {missionElapsed != null ? (
                  <>
                    {' '}
                    · Time <strong>{formatMissionTime(missionElapsed)}</strong>
                  </>
                ) : null}{' '}
                · {state.totalStops} faithful stops traced.
              </p>
              <p className="lead" style={{ margin: '1.25rem auto 0', maxWidth: '42ch' }}>
                The path held {state.totalStops} locations across scripture and geography. Take a breath — the journey continues wherever
                the Word sends you next.
              </p>
              {scoreSaved ? (
                <p className="mission-meta mission-score-hint">
                  Your score is on the <Link to="/leaderboard">leaderboard</Link>.
                </p>
              ) : !user ? (
                <p className="mission-meta mission-score-hint">
                  <Link to="/login">Sign in</Link> to save this run on the leaderboard.
                </p>
              ) : null}
              <div className="btn-row" style={{ justifyContent: 'center', marginTop: '1.75rem' }}>
                <Link className="btn btn-primary" to="/" onClick={() => stopPassConfetti()}>
                  Play another mission
                </Link>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageBackground imageUrl={playBg} />
      {toast ? (
        <AnswerAlertToast
          variant={toast.variant}
          title={toast.title}
          detail={toast.detail}
          onDismiss={dismissToast}
        />
      ) : null}
      <div className="mission-play-viewport ftp-play-ui">
        <header className="mission-play-header">
          <div className="mission-play-banner ftp-banner-bob">
            <p className="mission-play-banner__label">Mission trail</p>
            <p className="mission-play-banner__title">{state.mission.title}</p>
            <div className="mission-play-banner__stats">
              <span>
                {state.done ? (
                  <>
                    Trail <strong>complete</strong>
                  </>
                ) : (
                  <>
                    Stop <strong>{state.currentStep + 1}</strong> / {state.totalStops}
                  </>
                )}
              </span>
              <span>
                Score · <strong>{state.score}</strong>
              </span>
              {missionElapsed != null ? (
                <span className="timer mission-trail-timer">
                  Trail time · <strong>{formatMissionTime(missionElapsed)}</strong>
                </span>
              ) : null}
              {!state.done && clue?.isFinale && clue.timeLimitSec != null && secondsLeft !== null && (
                <span className="timer">
                  The Calling · <strong>{secondsLeft}</strong>s
                </span>
              )}
            </div>
          </div>
        </header>
        <div className="mission-play-spacer" aria-hidden />
        <div className="mission-play-stage ftp-stage-land">
          <div className="mission-play-corner-bounce" aria-hidden>
            <span /> <span /> <span /> <span />
          </div>
          <div className="mission-layout">
            <MissionMap
              revealedStops={state.revealedStops}
              totalStops={state.totalStops}
              currentStep={state.currentStep}
              done={state.done}
              mapChoices={mapChoices}
              currentClueId={clue?.id}
            />
            <aside className="clue-panel ftp-clue-panel-bob">
              <h2>
                {state.done ? 'Mission complete' : 'Seek the Word'}
                {!state.done && clue?.isFinale ? <span className="finale-badge">Finale</span> : null}
              </h2>
              {state.done ? (
                <div className="mission-pass-notice">
                  <p className="mission-pass-notice__title">You passed!</p>
                  <p className="mission-pass-notice__detail">
                    Score <strong>{state.score}</strong>
                    {missionElapsed != null ? (
                      <>
                        {' '}
                        in <strong>{formatMissionTime(missionElapsed)}</strong>
                      </>
                    ) : null}{' '}
                    — pan the map and review the trail, then finish when you&apos;re ready.
                  </p>
                  {scoreSaved ? (
                    <p className="mission-score-hint">Saved to the leaderboard.</p>
                  ) : !user ? (
                    <p className="mission-score-hint">
                      <Link to="/login">Sign in</Link> to save this score on the leaderboard.
                    </p>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-primary mission-pass-notice__btn"
                    onClick={() => {
                      runPassConfetti();
                      setShowEndScreen(true);
                    }}
                  >
                    Finish mission
                  </button>
                </div>
              ) : clue?.scriptureRef ? (
                <div className="ref-line">{clue.scriptureRef}</div>
              ) : null}
              {!state.done && clue ? (
                <>
                  <p className="question">{clue.question}</p>
                  <div className="options" key={clue.id}>
                    {quizOptions.map((o, i) => (
                      <button
                        key={o.id}
                        type="button"
                        className="option-btn ftp-option-rise"
                        style={{ animationDelay: `${i * 0.072}s` }}
                        disabled={submitting}
                        onClick={() => onPick(o.id)}
                      >
                        <span className="option-btn__letter">{o.displayLabel}</span>
                        {o.text}
                      </button>
                    ))}
                  </div>
                  {state.currentStep === state.totalStops - 1 && !clue.isFinale && (
                    <p className="mission-meta" style={{ marginTop: '1rem' }}>
                      One chapter remains after this stop — compose yourself for the Calling.
                    </p>
                  )}
                </>
              ) : !state.done ? (
                <p className="loading">Receiving next clue…</p>
              ) : null}
            </aside>
          </div>
          <Link className="mission-play-exit" to="/" onClick={() => stopPassConfetti()}>
            Exit to home (progress is saved server-side until you finish)
          </Link>
        </div>
      </div>
    </>
  );
}
