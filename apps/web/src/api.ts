import { getStoredToken } from './auth/storage';

const base = () => import.meta.env.VITE_API_BASE ?? '';

function authHeaders(token?: string | null): HeadersInit {
  const t = token ?? getStoredToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (t) headers.Authorization = `Bearer ${t}`;
  return headers;
}

async function parseJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text();
    let message = text || res.statusText;
    try {
      const body = JSON.parse(text) as { message?: string; error?: string };
      if (body?.message) message = body.message;
      else if (body?.error) message = body.error;
    } catch {
      /* plain text */
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export type AuthUser = {
  id: number;
  email: string;
  username: string;
  displayName: string;
  createdAt: string;
};

export type UserProfile = {
  user: AuthUser;
  stats: {
    missionsCompleted: number;
    totalPoints: number;
    bestMissionScore: number;
  };
  recentRuns: Array<{
    score: number;
    elapsedSec: number | null;
    completedAt: string;
    missionTitle: string;
    missionSlug: string;
  }>;
};

export type LeaderboardEntry = {
  rank: number;
  userId: number;
  username: string;
  displayName: string;
  points: number;
  elapsedSec?: number | null;
  missionId?: number;
  missionTitle?: string | null;
  completedAt?: string;
};

export type LeaderboardResponse = {
  scope: 'global' | 'mission';
  missionId?: number;
  missionTitle?: string | null;
  runCount?: number;
  playerCount?: number;
  entries: LeaderboardEntry[];
};

export type MissionListItem = {
  id: number;
  slug: string;
  title: string;
  intro_text: string;
  difficulty: 'easy' | 'medium' | 'hard';
  mode_slug: string;
  mode_name: string;
};

export type MissionDetail = MissionListItem;

export type SessionState = {
  sessionId: string;
  mission: {
    id: number;
    title: string;
    introText: string;
    slug: string;
  };
  totalStops: number;
  currentStep: number;
  score: number;
  startedAt: string | null;
  elapsedSec: number | null;
  done: boolean;
  revealedStops: Array<{
    stepOrder: number;
    answerLabel: string;
    location: { id: number; name: string; slug: string; lat: number; lng: number; region: string | null };
  }>;
  currentClue: {
    id: number;
    question: string;
    scriptureRef: string | null;
    clueType: string;
    isFinale: boolean;
    timeLimitSec: number | null;
    options: Array<{ id: number; text: string; sortOrder: number; lat?: number; lng?: number }>;
  } | null;
};

export async function register(input: {
  email: string;
  username: string;
  password: string;
  displayName?: string;
}): Promise<{ token: string; user: AuthUser }> {
  const res = await fetch(`${base()}/api/auth/register`, {
    method: 'POST',
    headers: authHeaders(null),
    body: JSON.stringify(input),
  });
  return parseJson(res);
}

export async function login(email: string, password: string): Promise<{ token: string; user: AuthUser }> {
  const res = await fetch(`${base()}/api/auth/login`, {
    method: 'POST',
    headers: authHeaders(null),
    body: JSON.stringify({ email, password }),
  });
  return parseJson(res);
}

export async function fetchProfile(token: string): Promise<UserProfile> {
  const res = await fetch(`${base()}/api/auth/me`, { headers: authHeaders(token) });
  return parseJson(res);
}

export async function updateProfile(
  token: string,
  body: { displayName?: string; username?: string }
): Promise<UserProfile> {
  const res = await fetch(`${base()}/api/auth/profile`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(body),
  });
  return parseJson(res);
}

export async function verifyForgotPasswordEmail(
  email: string
): Promise<{ ok: true; email: string }> {
  const res = await fetch(`${base()}/api/auth/forgot-password/verify-email`, {
    method: 'POST',
    headers: authHeaders(null),
    body: JSON.stringify({ email }),
  });
  return parseJson(res);
}

export async function resetPasswordByEmail(
  email: string,
  password: string
): Promise<{ message: string }> {
  const res = await fetch(`${base()}/api/auth/forgot-password/reset`, {
    method: 'POST',
    headers: authHeaders(null),
    body: JSON.stringify({ email, password }),
  });
  return parseJson(res);
}

export async function changePassword(
  token: string,
  currentPassword: string,
  newPassword: string
): Promise<{ message: string }> {
  const res = await fetch(`${base()}/api/auth/change-password`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  return parseJson(res);
}

export type MissionWithScores = {
  missionId: number;
  missionSlug: string;
  missionTitle: string;
  runCount: number;
  playerCount: number;
};

export async function fetchMissionsWithScores(): Promise<MissionWithScores[]> {
  const res = await fetch(`${base()}/api/leaderboard/missions-with-scores`);
  return parseJson(res);
}

export async function fetchLeaderboard(missionId?: number): Promise<LeaderboardResponse> {
  const q = missionId ? `?missionId=${missionId}` : '';
  const res = await fetch(`${base()}/api/leaderboard${q}`);
  return parseJson(res);
}

export async function fetchMissions(modeSlug?: string): Promise<MissionListItem[]> {
  const q = modeSlug ? `?mode=${encodeURIComponent(modeSlug)}` : '';
  const res = await fetch(`${base()}/api/missions${q}`);
  return parseJson(res);
}

export async function fetchMission(missionId: number): Promise<MissionDetail> {
  const res = await fetch(`${base()}/api/missions/${missionId}`);
  return parseJson(res);
}

export async function startSession(missionId: number): Promise<SessionState> {
  const res = await fetch(`${base()}/api/sessions`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ missionId }),
  });
  return parseJson(res);
}

export async function fetchSession(sessionId: string): Promise<SessionState> {
  const res = await fetch(`${base()}/api/sessions/${sessionId}`);
  return parseJson(res);
}

export async function submitAnswer(
  sessionId: string,
  clueId: number,
  answerOptionId: number
): Promise<{ correct: boolean; pointsAwarded: number; scoreSaved?: boolean } & SessionState> {
  const res = await fetch(`${base()}/api/sessions/${sessionId}/answer`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ clueId, answerOptionId }),
  });
  return parseJson(res);
}
