/**
 * Bundled artwork (Vite). Filenames match API `missions.slug`:
 *
 * - `src/assets/<slug>.png` — main page extras + mission backdrops when placed at repo root assets
 * - `src/assets/mainPageEntry.png` (or `main-page-entry.png`) — home / “Choose a trail” only
 * - `src/assets/missions/<slug>.png` — same slugs here **override** root if both exist
 *
 * Mission slugs include: lost-scroll-jerusalem-corinth, prophet-joppa-intro, missing-messenger,
 * jonahs-escape-route, kingdom-chase, lightning-fast-bonus
 *
 * Fallback: `public/mission-art/<slug>.(webp|jpg|…)` via useMissionArtUrl
 */
function slugFromPath(path: string): string {
  const name = path.split('/').pop() ?? '';
  return name.replace(/\.(png|jpe?g|webp|svg)$/i, '');
}

/** One level deep: mainPageEntry.png, lost-scroll-jerusalem-corinth.webp, … */
const inRoot = import.meta.glob<string>('./assets/*.{png,jpg,jpeg,webp,svg}', {
  eager: true,
  import: 'default',
});

const inMissions = import.meta.glob<string>('./assets/missions/*.{png,jpg,jpeg,webp,svg}', {
  eager: true,
  import: 'default',
});

export const missionArtBySlug: Record<string, string> = {};

for (const [path, url] of Object.entries(inRoot)) {
  const slug = slugFromPath(path);
  if (slug === 'mainPageEntry') {
    missionArtBySlug.mainPageEntry = url;
  } else if (slug === 'main-page-entry') {
    missionArtBySlug['main-page-entry'] = url;
  } else {
    missionArtBySlug[slug] = url;
  }
}

for (const [path, url] of Object.entries(inMissions)) {
  missionArtBySlug[slugFromPath(path)] = url;
}

/** File stems that don't match DB `missions.slug` — maps filename → canonical slug */
const FILENAME_SLUG_ALIASES: Record<string, string> = {
  'prophet-jonas-intro': 'prophet-joppa-intro',
  kingdomchase: 'kingdom-chase',
};

for (const [fileStem, missionSlug] of Object.entries(FILENAME_SLUG_ALIASES)) {
  const u = missionArtBySlug[fileStem];
  if (u) missionArtBySlug[missionSlug] = u;
}

export function getMissionArtUrl(slug: string): string | undefined {
  return missionArtBySlug[slug];
}

/** Home backdrop — prefers entry art, then missions/home, generic main filenames. */
export function getHomeArtUrl(): string | undefined {
  return (
    missionArtBySlug.mainPageEntry ??
    missionArtBySlug['main-page-entry'] ??
    missionArtBySlug.home ??
    missionArtBySlug.main_page_entry ??
    missionArtBySlug.main
  );
}
