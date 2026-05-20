/** Nudge overlapping map points so labels/pins remain visible. */
export function spreadMapPoints<T extends { lat: number; lng: number }>(
  points: T[],
  spread = 0.00045
): Array<T & { displayLat: number; displayLng: number }> {
  const key = (lat: number, lng: number) => `${lat.toFixed(5)},${lng.toFixed(5)}`;
  const groupIndex = new Map<string, number>();

  const list = [...points].sort((a, b) => {
    const aId = 'id' in a && typeof a.id === 'number' ? a.id : 0;
    const bId = 'id' in b && typeof b.id === 'number' ? b.id : 0;
    return aId - bId;
  });

  return list.map((p) => {
    const k = key(p.lat, p.lng);
    const idx = groupIndex.get(k) ?? 0;
    groupIndex.set(k, idx + 1);
    const angle = (idx * 2 * Math.PI) / 6;
    return {
      ...p,
      displayLat: p.lat + Math.cos(angle) * spread * idx,
      displayLng: p.lng + Math.sin(angle) * spread * idx,
    };
  });
}
