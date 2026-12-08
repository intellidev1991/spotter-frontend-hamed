/** Static Leaflet configuration shared by the map components. */

export const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

export const OSM_ATTRIBUTION =
	'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/** Roughly the centre of the continental US, used before routes exist. */
export const DEFAULT_MAP_CENTER: [number, number] = [39.5, -98.35];

export const DEFAULT_MAP_ZOOM = 4;

/** Ground distance (miles) used to size a heatmap cell at each zoom level. */
export const HEAT_CELL_MILES_FACTOR = 0.75;
