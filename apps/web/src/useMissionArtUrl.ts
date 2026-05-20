import { useEffect, useMemo, useState } from 'react';
import { getHomeArtUrl, missionArtBySlug } from './missionArt';

/**
 * Images in apps/web/public/mission-art/ are served relative to `import.meta.env.BASE_URL`
 * (e.g. `/mission-art/...` or `/my-base/mission-art/...`).
 */
const TRY_EXT = ['webp', 'jpg', 'jpeg', 'png'];

function publicMissionArtUrl(slug: string, ext: string): string {
  const root = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${root}/mission-art/${encodeURIComponent(slug)}.${ext}`;
}

function probeImage(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

async function resolvePublicSlug(slug: string): Promise<string | undefined> {
  for (const ext of TRY_EXT) {
    const url = publicMissionArtUrl(slug, ext);
    if (await probeImage(url)) return url;
  }
  return undefined;
}

/** Prefer bundled src/assets/missions/*, otherwise probe public /mission-art. */
export function useMissionArtUrl(slug: string | undefined): string | undefined {
  const bundled = useMemo(() => (slug ? missionArtBySlug[slug] : undefined), [slug]);
  const [publicUrl, setPublicUrl] = useState<string | undefined>(undefined);

  useEffect(() => {
    setPublicUrl(undefined);
    if (!slug || bundled) return;

    let cancelled = false;
    resolvePublicSlug(slug).then((u) => {
      if (!cancelled && u) setPublicUrl(u);
    });
    return () => {
      cancelled = true;
    };
  }, [slug, bundled]);

  return bundled ?? publicUrl;
}

/** Bundled home/main, then public /mission-art/ for common entry filenames. */
export function useHomeMissionArtUrl(): string | undefined {
  const bundled = getHomeArtUrl();
  const [publicUrl, setPublicUrl] = useState<string | undefined>(undefined);

  useEffect(() => {
    setPublicUrl(undefined);
    if (bundled) return;

    let cancelled = false;
    (async () => {
      for (const slug of ['home', 'main-page-entry', 'main_page_entry', 'main']) {
        const u = await resolvePublicSlug(slug);
        if (u && !cancelled) {
          setPublicUrl(u);
          return;
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [bundled]);

  return bundled ?? publicUrl;
}
