import type { GeoPoint } from "./api/types";

/** Trip pre-filled on first load so the dashboard opens with data. */
export const DEMO_ORIGIN: GeoPoint = {
	lat: 41.85003,
	lon: -87.65005,
	label: "Chicago, Illinois, United States",
};

export const DEMO_DESTINATION: GeoPoint = {
	lat: 29.7604,
	lon: -95.3698,
	label: "Houston, Texas, United States",
};
