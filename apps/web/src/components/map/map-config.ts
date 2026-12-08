/** Static Leaflet configuration shared by the map components. */

export const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

export const OSM_ATTRIBUTION =
	'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/** Roughly the centre of the continental US, used before routes exist. */
export const DEFAULT_MAP_CENTER: [number, number] = [39.5, -98.35];

export const DEFAULT_MAP_ZOOM = 4;

/** Ground distance (miles) used to size a heatmap cell at each zoom level. */
export const HEAT_CELL_MILES_FACTOR = 1.5;

/** Smallest on-screen radius (px) so cells stay visible when zoomed out. */
export const HEAT_CELL_MIN_RADIUS_PX = 7;

/** Largest on-screen radius (px) so blobs never swallow the whole map. */
export const HEAT_CELL_MAX_RADIUS_PX = 90;

/**
 * Leaflet pane that hosts the heat canvas: above the tile pane (200) but below
 * the overlay pane (400) so the route line and checkpoint markers stay on top.
 */
export const HEAT_PANE = "corridorHeatPane";

export const HEAT_PANE_Z_INDEX = 350;
