/**
 * Basemap = the background map image tiles. Roads, highway shields, and city labels
 * are baked into each tile set — Leaflet cannot hide them per layer without switching tiles.
 *
 * Change ACTIVE_BASEMAP below to try another style (all missions use the same one).
 */

export type BasemapId = 'physical' | 'topo' | 'imagery' | 'minimal' | 'street';

type BasemapConfig = {
  id: BasemapId;
  label: string;
  url: string;
  attribution: string;
  maxZoom?: number;
};

export const BASEMAPS: Record<BasemapId, BasemapConfig> = {
  /** Default for scripture / history: landforms + major places, no modern highway shields. */
  physical: {
    id: 'physical',
    label: 'Physical geography',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}',
    attribution:
      'Tiles &copy; <a href="https://www.esri.com/">Esri</a> — Esri, USGS, NOAA (<a href="https://livingatlas.arcgis.com/en/maps/arcgis-world-physical-map">World Physical Map</a>)',
    maxZoom: 13,
  },
  /** Contours and terrain; still cleaner than street map, some place names. */
  topo: {
    id: 'topo',
    label: 'Topographic',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution:
      'Tiles &copy; <a href="https://www.esri.com/">Esri</a> — Esri, USGS, NOAA (<a href="https://livingatlas.arcgis.com/en/maps/arcgis-world-topo-map">World Topo Map</a>)',
    maxZoom: 16,
  },
  /** Satellite-style; almost no road labels (modern landscape still visible). */
  imagery: {
    id: 'imagery',
    label: 'Satellite imagery',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution:
      'Tiles &copy; <a href="https://www.esri.com/">Esri</a> — Esri, Maxar, Earthstar Geographics (<a href="https://livingatlas.arcgis.com/en/maps/arcgis-world-imagery">World Imagery</a>)',
    maxZoom: 18,
  },
  /** Very plain: terrain tint, no city or road labels. */
  minimal: {
    id: 'minimal',
    label: 'Minimal (no labels)',
    url: 'https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    maxZoom: 19,
  },
  /** Modern roads + shields + dense labels (previous default). */
  street: {
    id: 'street',
    label: 'Street map',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution:
      'Tiles &copy; <a href="https://www.esri.com/">Esri</a> — Esri, Maxar, GeoEye, Earthstar Geographics, CNES/Airbus DS, USDA, USGS, AeroGRID, IGN, GIS user community (<a href="https://livingatlas.arcgis.com/en/maps/arcgis-world-street-map">World Street Map</a>)',
    maxZoom: 18,
  },
};

/** Pick the basemap all game maps use (minimal = no baked-in white place names on sand). */
export const ACTIVE_BASEMAP: BasemapId = 'minimal';

export function getActiveBasemap(): BasemapConfig {
  return BASEMAPS[ACTIVE_BASEMAP];
}
