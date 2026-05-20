/** Geographic reference labels on the mission map (not game answers). */
export type ReferenceLabelKind = 'country' | 'city' | 'water' | 'region';

export type ReferenceLabel = {
  name: string;
  lat: number;
  lng: number;
  kind: ReferenceLabelKind;
};

/** Normalize for comparing to answer option / stop names. */
export function normalizePlaceName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function labelMatchesHidden(labelName: string, hiddenNames: ReadonlyArray<string>): boolean {
  const label = normalizePlaceName(labelName);
  if (!label) return false;
  for (const raw of hiddenNames) {
    const hidden = normalizePlaceName(raw);
    if (!hidden) continue;
    if (
      label === hidden ||
      label.startsWith(`${hidden} `) ||
      hidden.startsWith(`${label} `) ||
      label.startsWith(hidden) ||
      hidden.startsWith(label)
    ) {
      return true;
    }
  }
  return false;
}

export const MAP_REFERENCE_LABELS: ReferenceLabel[] = [
  // Countries
  { name: 'Italy', lat: 42.8, lng: 12.5, kind: 'country' },
  { name: 'Greece', lat: 39.2, lng: 22.4, kind: 'country' },
  { name: 'Turkey', lat: 39.5, lng: 35.8, kind: 'country' },
  { name: 'Cyprus', lat: 35.1, lng: 33.3, kind: 'country' },
  { name: 'Syria', lat: 35.2, lng: 38.5, kind: 'country' },
  { name: 'Lebanon', lat: 33.9, lng: 35.7, kind: 'country' },
  { name: 'Israel', lat: 31.4, lng: 35.1, kind: 'country' },
  { name: 'Jordan', lat: 31.2, lng: 36.5, kind: 'country' },
  { name: 'Egypt', lat: 26.5, lng: 30.5, kind: 'country' },
  { name: 'Iraq', lat: 33.2, lng: 43.8, kind: 'country' },
  { name: 'Saudi Arabia', lat: 24.0, lng: 42.5, kind: 'country' },
  { name: 'Libya', lat: 27.0, lng: 18.0, kind: 'country' },
  // Cities & towns (hidden while they are answer choices)
  { name: 'Alexandria', lat: 31.2, lng: 29.92, kind: 'city' },
  { name: 'Gaza', lat: 31.5, lng: 34.47, kind: 'city' },
  { name: 'Ashkelon', lat: 31.67, lng: 34.57, kind: 'city' },
  { name: 'Hebron', lat: 31.53, lng: 35.1, kind: 'city' },
  { name: 'Beersheba', lat: 31.25, lng: 34.8, kind: 'city' },
  { name: 'Jerusalem', lat: 31.77, lng: 35.21, kind: 'city' },
  { name: 'Bethlehem', lat: 31.71, lng: 35.2, kind: 'city' },
  { name: 'Jericho', lat: 31.86, lng: 35.46, kind: 'city' },
  { name: 'Nazareth', lat: 32.7, lng: 35.3, kind: 'city' },
  { name: 'Haifa', lat: 32.82, lng: 35.0, kind: 'city' },
  { name: 'Joppa', lat: 32.05, lng: 34.75, kind: 'city' },
  { name: 'Damascus', lat: 33.51, lng: 36.28, kind: 'city' },
  { name: 'Beirut', lat: 33.89, lng: 35.5, kind: 'city' },
  { name: 'Sidon', lat: 33.56, lng: 35.37, kind: 'city' },
  { name: 'Tyre', lat: 33.27, lng: 35.2, kind: 'city' },
  { name: 'Antioch', lat: 36.2, lng: 36.16, kind: 'city' },
  { name: 'Tarsus', lat: 36.92, lng: 34.89, kind: 'city' },
  { name: 'Ephesus', lat: 37.94, lng: 27.34, kind: 'city' },
  { name: 'Corinth', lat: 37.94, lng: 22.93, kind: 'city' },
  { name: 'Athens', lat: 37.98, lng: 23.73, kind: 'city' },
  { name: 'Thessalonica', lat: 40.64, lng: 22.94, kind: 'city' },
  { name: 'Philippi', lat: 41.01, lng: 24.29, kind: 'city' },
  { name: 'Rome', lat: 41.9, lng: 12.5, kind: 'city' },
  { name: 'Caesarea', lat: 32.5, lng: 34.89, kind: 'city' },
  { name: 'Amman', lat: 31.95, lng: 35.93, kind: 'city' },
  { name: 'Petra', lat: 30.33, lng: 35.44, kind: 'city' },
  { name: 'Palmyra', lat: 34.55, lng: 38.27, kind: 'city' },
  { name: 'Aleppo', lat: 36.2, lng: 37.16, kind: 'city' },
  { name: 'Baghdad', lat: 33.31, lng: 44.36, kind: 'city' },
  { name: 'Nineveh', lat: 36.36, lng: 43.15, kind: 'city' },
  { name: 'Babylon', lat: 32.54, lng: 44.43, kind: 'city' },
  { name: 'Rhodes', lat: 36.44, lng: 28.22, kind: 'city' },
  { name: 'Paphos', lat: 34.76, lng: 32.41, kind: 'city' },
  { name: 'Malta', lat: 35.9, lng: 14.5, kind: 'city' },
  { name: 'Carthage', lat: 36.85, lng: 10.32, kind: 'city' },
  // Waters & regions
  { name: 'Mediterranean Sea', lat: 34.5, lng: 20.0, kind: 'water' },
  { name: 'Red Sea', lat: 22.0, lng: 38.0, kind: 'water' },
  { name: 'Dead Sea', lat: 31.5, lng: 35.5, kind: 'water' },
  { name: 'Sea of Galilee', lat: 32.83, lng: 35.59, kind: 'water' },
  { name: 'Jordan River', lat: 31.84, lng: 35.55, kind: 'water' },
  { name: 'Sinai', lat: 29.5, lng: 33.8, kind: 'region' },
  { name: 'Negev', lat: 30.8, lng: 34.8, kind: 'region' },
  { name: 'Galilee', lat: 32.9, lng: 35.45, kind: 'region' },
  { name: 'Samaria', lat: 32.21, lng: 35.16, kind: 'region' },
  { name: 'Judea', lat: 31.65, lng: 35.15, kind: 'region' },
  { name: 'Crete', lat: 35.2, lng: 24.9, kind: 'region' },
];

/** @deprecated Use MAP_REFERENCE_LABELS */
export const MAP_COUNTRY_LABELS = MAP_REFERENCE_LABELS.filter((l) => l.kind === 'country');
