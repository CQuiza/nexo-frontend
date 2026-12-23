export const OSM_STYLE = {
  version: 8,
  glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [
    { id: 'background', type: 'background', paint: { 'background-color': '#e0e0e0' } },
    { id: 'osm', type: 'raster', source: 'osm' },
  ],
} as never

export const SATELLITE_STYLE = {
  version: 8,
  glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
  sources: {
    satellite: {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      attribution: 'Esri World Imagery',
    },
  },
  layers: [
    { id: 'background', type: 'background', paint: { 'background-color': '#1f1e20' } },
    { id: 'satellite', type: 'raster', source: 'satellite' },
  ],
} as never

export const BASE_ATTRIBUTION: Record<'osm' | 'satellite', string> = {
  osm: '© OpenStreetMap contributors',
  satellite: 'Esri World Imagery',
}
