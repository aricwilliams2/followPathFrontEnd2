import { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { SessionState } from '../api';
import { getActiveBasemap } from '../mapBasemap';
import { spreadMapPoints } from '../mapSpread';
import { MapReferenceLabels } from './MapReferenceLabels';

import 'leaflet/dist/leaflet.css';

const MAP_LEGEND_OPEN_KEY = 'ftp-map-legend-open';
const PIN_SIZE = 46;
const basemap = getActiveBasemap();

const SHARED_MAP_DEFAULT_CENTER: [number, number] = [32.06, 38.85];

/** Lower = more map visible around the current question pin. */
const ZOOM_QUESTION_FOCUS = 6;
const ZOOM_MAX_TRAIL = 9;
const FIT_PADDING_PX = 72;
const FLY_MS = 0.85;

export type MapChoice = {
  id: number;
  text: string;
  lat: number;
  lng: number;
  /** Answer letter (A–D) for popups; not shown on the map pin. */
  displayLabel: string;
};

type FitPoint = { key: string; displayLat: number; displayLng: number };

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sameMapPosition(a: { lat: number; lng: number }, b: { lat: number; lng: number }): boolean {
  return a.lat.toFixed(5) === b.lat.toFixed(5) && a.lng.toFixed(5) === b.lng.toFixed(5);
}

function choiceOverlapsStop(
  choice: MapChoice,
  stop: SessionState['revealedStops'][0]
): boolean {
  if (sameMapPosition(choice, stop.location)) return true;
  const a = choice.text.trim().toLowerCase();
  const b = stop.location.name.trim().toLowerCase();
  return a === b || b.startsWith(`${a} `) || a.startsWith(`${b} `) || b.startsWith(a);
}

type PinVariant = 'choice' | 'current';

function pastStopLabelIcon(name: string): L.DivIcon {
  const safe = escapeHtml(name);
  return L.divIcon({
    className: 'map-choice-marker',
    html: '<span class="map-choice-label map-stop-label map-stop-label--past">' + safe + '</span>',
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function choicePinIcon(variant: PinVariant): L.DivIcon {
  const variantClass = 'trail-pin--' + variant;
  const spark =
    variant === 'current'
      ? '<span class="trail-pin__spark" aria-hidden="true">✦</span>'
      : '';
  return L.divIcon({
    className: 'trail-marker-leaflet-reset',
    html:
      '<div class="trail-pin ' +
      variantClass +
      '" role="img" aria-label="Map marker">' +
      spark +
      '</div>',
    iconSize: [PIN_SIZE, PIN_SIZE],
    iconAnchor: [PIN_SIZE / 2, PIN_SIZE],
    popupAnchor: [0, -PIN_SIZE],
  });
}

function withDisplayPositions(
  stops: SessionState['revealedStops']
): Array<SessionState['revealedStops'][0] & { displayLat: number; displayLng: number }> {
  return spreadMapPoints(
    stops.map((s) => ({ ...s, lat: s.location.lat, lng: s.location.lng }))
  );
}


function fitPointsKey(points: FitPoint[]): string {
  return points.map((p) => `${p.key}:${p.displayLat.toFixed(5)},${p.displayLng.toFixed(5)}`).join('|');
}

function MapResizeOnLayout({ layoutKey }: { layoutKey: string }) {
  const map = useMap();
  useEffect(() => {
    const t = window.setTimeout(() => map.invalidateSize(), 320);
    return () => window.clearTimeout(t);
  }, [map, layoutKey]);
  return null;
}

function AutoZoomToPoints({ points }: { points: FitPoint[] }) {
  const map = useMap();
  const key = useMemo(() => fitPointsKey(points), [points]);
  const pointsRef = useRef(points);
  pointsRef.current = points;

  useEffect(() => {
    const list = pointsRef.current;

    const apply = () => {
      if (!list.length) {
        map.flyTo(SHARED_MAP_DEFAULT_CENTER, 6, { duration: FLY_MS });
        return;
      }

      const pts = list.map((p) => [p.displayLat, p.displayLng] as [number, number]);

      if (pts.length === 1) {
        map.flyTo(pts[0], ZOOM_QUESTION_FOCUS, { duration: FLY_MS });
        return;
      }

      const bounds = L.latLngBounds(pts);
      const ne = bounds.getNorthEast();
      const sw = bounds.getSouthWest();
      const latSpan = Math.abs(ne.lat - sw.lat);
      const lngSpan = Math.abs(ne.lng - sw.lng);
      if (latSpan < 0.02 && lngSpan < 0.02) {
        map.flyTo(bounds.getCenter(), Math.min(ZOOM_MAX_TRAIL, ZOOM_QUESTION_FOCUS + 1), { duration: FLY_MS });
        return;
      }

      map.flyToBounds(bounds, {
        padding: [FIT_PADDING_PX, FIT_PADDING_PX],
        maxZoom: ZOOM_MAX_TRAIL,
        duration: FLY_MS,
      });
    };

    map.invalidateSize();
    map.whenReady(apply);
  }, [map, key]);

  return null;
}

export function MissionMap({
  revealedStops,
  totalStops,
  currentStep,
  currentClueId,
  done = false,
  mapChoices = [],
}: {
  revealedStops: SessionState['revealedStops'];
  totalStops: number;
  currentStep: number;
  currentClueId?: number;
  done?: boolean;
  mapChoices?: MapChoice[];
}) {
  const sorted = useMemo(
    () => [...revealedStops].sort((a, b) => a.stepOrder - b.stepOrder),
    [revealedStops]
  );

  const activeStepIndex = Number.isFinite(Number(currentStep))
    ? Number(currentStep)
    : sorted.length > 0
      ? sorted[sorted.length - 1].stepOrder
      : 0;

  const stopCount = Math.max(1, Number(totalStops) || 1);
  const questionNum =
    sorted.length > 0
      ? Math.min(Number(sorted[sorted.length - 1].stepOrder) + 1, stopCount)
      : 1;

  const displayStops = useMemo(() => withDisplayPositions(sorted), [sorted]);

  const lastIndex = displayStops.length - 1;

  const displayChoices = useMemo(() => {
    const ordered = [...mapChoices].sort((a, b) => a.displayLabel.localeCompare(b.displayLabel));
    return spreadMapPoints(ordered.map((c) => ({ ...c, lat: c.lat, lng: c.lng })));
  }, [mapChoices]);

  const pastDisplayStops = useMemo(
    () => (done ? displayStops : displayStops.slice(0, Math.max(0, displayStops.length - 1))),
    [displayStops, done]
  );

  const currentTrailStop = !done && displayStops.length > 0 ? sorted[sorted.length - 1] : null;

  const linePositions = useMemo(
    () => displayStops.map((s) => [s.displayLat, s.displayLng] as [number, number]),
    [displayStops]
  );

  const zoomTarget = useMemo<FitPoint[]>(() => {
    if (done && displayStops.length > 0) {
      return displayStops.map((s) => ({
        key: `stop-${s.stepOrder}`,
        displayLat: s.displayLat,
        displayLng: s.displayLng,
      }));
    }
    const current = displayStops[lastIndex];
    if (!current) return [];
    return [
      {
        key: `clue-${currentClueId ?? questionNum}-q${questionNum}`,
        displayLat: current.displayLat,
        displayLng: current.displayLng,
      },
    ];
  }, [displayStops, lastIndex, questionNum, currentClueId, done]);

  const showChoicePins = displayChoices.length > 0;

  const hiddenReferenceNames = useMemo(() => {
    const names: string[] = mapChoices.map((c) => c.text);
    if (!done) {
      for (const stop of sorted.slice(0, Math.max(0, sorted.length - 1))) {
        names.push(stop.location.name);
      }
    }
    return names;
  }, [mapChoices, sorted, done]);

  const [legendOpen, setLegendOpen] = useState(() => {
    try {
      return localStorage.getItem(MAP_LEGEND_OPEN_KEY) !== '0';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(MAP_LEGEND_OPEN_KEY, legendOpen ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [legendOpen]);

  const progressSummary = done
    ? 'Trail complete'
    : `Question ${questionNum} of ${stopCount}`;

  return (
    <div className="map-wrap">
      <div className={`map-legend${legendOpen ? '' : ' map-legend--collapsed'}`} role="note">
        <button
          type="button"
          className="map-legend__toggle"
          onClick={() => setLegendOpen((open) => !open)}
          aria-expanded={legendOpen}
          aria-controls="map-legend-body"
        >
          <span className="map-legend__toggle-text">
            {legendOpen ? 'Hide map guide' : `${progressSummary} · Show guide`}
          </span>
          <span className="map-legend__chevron" aria-hidden="true" />
        </button>
        <div id="map-legend-body" className="map-legend__body">
        <div
          className="map-legend__progress"
          aria-label={done ? 'Mission complete' : `Question ${questionNum} of ${stopCount}`}
        >
          <p className="map-legend__progress-label">
            {done ? (
              'Trail complete'
            ) : (
              <>
                Now on <strong>Question {questionNum}</strong> of {stopCount}
              </>
            )}
          </p>
          <ol className="map-legend__steps">
            {Array.from({ length: stopCount }, (_, i) => {
              const n = i + 1;
              const isDone = done || i < activeStepIndex;
              const isActive = !done && i === activeStepIndex;
              return (
                <li
                  key={n}
                  className={[
                    'map-legend__step',
                    isDone ? 'map-legend__step--done' : '',
                    isActive ? 'map-legend__step--active' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-current={isActive ? 'step' : undefined}
                  title={
                    isActive
                      ? `Question ${n} (current)`
                      : isDone
                        ? `Question ${n} (done)`
                        : `Question ${n}`
                  }
                >
                  {n}
                </li>
              );
            })}
          </ol>
        </div>
        <p className="map-legend__title">How to read this map</p>
        <ul className="map-legend__list">
          <li>
            <span className="map-legend__swatch map-legend__swatch--current" aria-hidden="true" />{' '}
            The <strong>gold pin</strong> marks the question you are on now.
          </li>
          {showChoicePins ? (
            <li>
              <span className="map-legend__swatch map-legend__swatch--choice-pin" aria-hidden="true" />{' '}
              <strong>Green pins</strong> mark possible answers — choose using the buttons beside the clue.
            </li>
          ) : null}
          <li>
            <span className="map-legend__swatch map-legend__swatch--choice" aria-hidden="true" />{' '}
            <strong>City names</strong> appear after you answer correctly.
          </li>
          <li>
            <span className="map-legend__line" aria-hidden="true" /> The <strong>golden path</strong> connects the
            stops you&apos;ve unlocked so far.
          </li>
        </ul>
        </div>
      </div>
      <div className="map-leaflet-host">
        {!done ? (
          <div className="map-question-badge" aria-live="polite">
            <span className="map-question-badge__eyebrow">Your question</span>
            <span className="map-question-badge__num">
              {questionNum} <span className="map-question-badge__of">of</span> {stopCount}
            </span>
          </div>
        ) : null}
        <MapContainer center={SHARED_MAP_DEFAULT_CENTER} zoom={6} scrollWheelZoom style={{ height: '100%', width: '100%' }}>
          <MapResizeOnLayout layoutKey={legendOpen ? 'open' : 'closed'} />
          <TileLayer attribution={basemap.attribution} url={basemap.url} maxZoom={basemap.maxZoom} />
          <MapReferenceLabels hiddenNames={hiddenReferenceNames} />
          {linePositions.length >= 2 && (
            <Polyline
              positions={linePositions}
              pathOptions={{
                color: '#c9a227',
                weight: 4,
                opacity: 0.88,
                dashArray: '10 14',
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
          )}
          <AutoZoomToPoints points={zoomTarget} />
          {pastDisplayStops.map((s) => {
            const stop = sorted.find((x) => x.stepOrder === s.stepOrder);
            if (!stop) return null;
            if (mapChoices.some((c) => choiceOverlapsStop(c, stop))) return null;
            const displayNum = s.stepOrder + 1;
            return (
              <Marker
                key={`past-${s.stepOrder}`}
                position={[s.displayLat, s.displayLng]}
                icon={pastStopLabelIcon(s.location.name)}
                zIndexOffset={200}
              >
                <Popup>
                  <div className="map-popup">
                    <p className="map-popup__kicker">
                      Stop {displayNum} of {totalStops}
                    </p>
                    <p className="map-popup__place">{s.location.name}</p>
                    {(s.location.region ?? '').length > 0 && (
                      <p className="map-popup__region">{s.location.region}</p>
                    )}
                    <p className="map-popup__hint">You found this place — follow the golden path onward.</p>
                  </div>
                </Popup>
              </Marker>
            );
          })}
          {showChoicePins &&
            displayChoices.map((c) => {
              const isCurrent =
                currentTrailStop != null && choiceOverlapsStop(c, currentTrailStop);
              return (
                <Marker
                  key={`choice-${c.id}`}
                  position={[c.displayLat, c.displayLng]}
                  icon={choicePinIcon(isCurrent ? 'current' : 'choice')}
                  zIndexOffset={isCurrent ? 500 : 600}
                >
                  <Popup>
                    <div className="map-popup">
                      <p className="map-popup__kicker">
                        {isCurrent ? (
                          <>
                            Question {questionNum} of {totalStops}
                            <span className="map-popup__tag"> Your turn</span>
                          </>
                        ) : (
                          <>Possible answer {c.displayLabel}</>
                        )}
                      </p>
                      <p className="map-popup__place">{c.text}</p>
                      <p className="map-popup__hint">
                        Pick your answer using the buttons beside the clue.
                      </p>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
        </MapContainer>
      </div>
    </div>
  );
}
