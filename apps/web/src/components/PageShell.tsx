import type { ReactNode } from 'react';
import { PageBackground } from './PageBackground';
import { useHomeMissionArtUrl } from '../useMissionArtUrl';

type PageShellProps = {
  children: ReactNode;
  /** Override backdrop; defaults to the same entry / home artwork. */
  imageUrl?: string;
};

/** Full-page home backdrop + stacked content above the fixed image layer. */
export function PageShell({ children, imageUrl }: PageShellProps) {
  const homeArt = useHomeMissionArtUrl();
  return (
    <>
      <PageBackground imageUrl={imageUrl ?? homeArt} />
      <div className="page-content">{children}</div>
    </>
  );
}
