import { useMemo } from 'react';
import { Marker } from 'react-leaflet';
import L from 'leaflet';
import {
  MAP_REFERENCE_LABELS,
  labelMatchesHidden,
  type ReferenceLabelKind,
} from '../mapReferenceLabels';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function referenceLabelIcon(name: string, kind: ReferenceLabelKind): L.DivIcon {
  const safe = escapeHtml(name);
  return L.divIcon({
    className: 'map-country-label-marker',
    html:
      '<span class="map-reference-label map-reference-label--' +
      kind +
      '">' +
      safe +
      '</span>',
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export function MapReferenceLabels({ hiddenNames = [] }: { hiddenNames?: ReadonlyArray<string> }) {
  const visible = useMemo(
    () => MAP_REFERENCE_LABELS.filter((l) => !labelMatchesHidden(l.name, hiddenNames)),
    [hiddenNames]
  );

  return (
    <>
      {visible.map((place) => (
        <Marker
          key={`${place.kind}-${place.name}`}
          position={[place.lat, place.lng]}
          icon={referenceLabelIcon(place.name, place.kind)}
          interactive={false}
          zIndexOffset={-200}
        />
      ))}
    </>
  );
}

/** @deprecated Use MapReferenceLabels */
export const MapCountryLabels = MapReferenceLabels;
