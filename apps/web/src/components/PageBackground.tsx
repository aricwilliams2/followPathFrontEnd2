/** Full-viewport artwork (no scrim — use panels on top for readable text). */
export function PageBackground({ imageUrl }: { imageUrl?: string }) {
  if (!imageUrl) return null;

  return (
    <div className="page-bg-root" aria-hidden>
      <div className="page-bg-image" style={{ backgroundImage: `url(${imageUrl})` }} />
    </div>
  );
}
