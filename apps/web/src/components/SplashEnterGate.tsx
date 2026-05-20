import { PageBackground } from './PageBackground';
import { useHomeMissionArtUrl } from '../useMissionArtUrl';

type SplashEnterGateProps = {
  onEnter: () => void;
};

/** One-time welcome before the missions home screen (entire game). */
export function SplashEnterGate({ onEnter }: SplashEnterGateProps) {
  const homeArt = useHomeMissionArtUrl();

  return (
    <>
      <PageBackground imageUrl={homeArt} />
      <div className="app-splash-minimal">
        <button type="button" className="btn btn-primary app-splash-enter-btn ftp-enter-cta-throb" onClick={onEnter}>
          Enter
        </button>
      </div>
    </>
  );
}
