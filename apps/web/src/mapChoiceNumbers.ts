/** Letter on green answer pins (A–D) — separate from trail stop numbers 1–5. */
export function mapAnswerLetter(sortOrder: number): string {
  const idx = Number(sortOrder);
  if (!Number.isFinite(idx) || idx < 0 || idx > 25) return '?';
  return String.fromCharCode(65 + idx);
}
