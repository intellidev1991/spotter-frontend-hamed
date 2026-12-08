"use client";

import { useTheme } from "next-themes";
import { useEffect, useMemo } from "react";
import {
	CircleMarker,
	MapContainer,
	Polyline,
	TileLayer,
	Tooltip,
	useMap,
} from "react-leaflet";

import type { HeatmapResponse, RouteOption } from "@/lib/api/types";
import {
	formatLocalDateTime,
	formatMeasurement,
	formatMiles,
	weatherCodeLabel,
} from "@/lib/format";
import { RISK_COLORS, RISK_LABELS } from "@/lib/risk";

import CorridorHeatLayer from "./corridor-heat-layer";

const OSM_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

const ATTRIBUTION =
	'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const DEFAULT_CENTER: [number, number] = [39.5, -98.35];

interface RouteMapProps {
	routes: RouteOption[];
	selectedRouteId: string | null;
	onSelectRoute: (routeId: string) => void;
	heatmap: HeatmapResponse | null;
	heatmapHour: number;
}

function FitBounds({ points }: { points: [number, number][] }) {
	const map = useMap();

	useEffect(() => {
		if (points.length === 0) {
			return;
		}
		// The surrounding grid (sidebar, checkpoint table) can settle after the
		// map mounts, so re-measure before fitting the viewport.
		const timer = window.setTimeout(() => {
			map.invalidateSize({ pan: false });
			map.fitBounds(points, { padding: [28, 28] });
		}, 60);
		return () => window.clearTimeout(timer);
	}, [map, points]);

	return null;
}

/** Keep Leaflet in sync when the dashboard layout resizes the map container. */
function MapAutoResize() {
	const map = useMap();

	useEffect(() => {
		const observer = new ResizeObserver(() => {
			map.invalidateSize({ pan: false });
		});
		observer.observe(map.getContainer());
		return () => observer.disconnect();
	}, [map]);

	return null;
}

export default function RouteMap({
	routes,
	selectedRouteId,
	onSelectRoute,
	heatmap,
	heatmapHour,
}: RouteMapProps) {
	const { resolvedTheme } = useTheme();
	const isDark = resolvedTheme === "dark";

	const boundsPoints = useMemo(
		() => routes.flatMap((route) => route.geometry),
		[routes],
	);
	const selectedRoute =
		routes.find((route) => route.id === selectedRouteId) ?? null;

	return (
		<MapContainer
			center={DEFAULT_CENTER}
			zoom={4}
			preferCanvas
			scrollWheelZoom
			className="h-full w-full"
		>
			<TileLayer
				key={isDark ? "osm-dark" : "osm-light"}
				url={OSM_TILES}
				attribution={ATTRIBUTION}
				maxZoom={19}
				className={isDark ? "dark-tiles" : undefined}
			/>

			<FitBounds points={boundsPoints} />
			<MapAutoResize />

			{routes.map((route) => {
				const isSelected = route.id === selectedRouteId;
				return (
					<Polyline
						key={route.id}
						positions={route.geometry}
						pathOptions={{
							color: isSelected ? "#2563eb" : "#94a3b8",
							weight: isSelected ? 5 : 3,
							opacity: isSelected ? 0.95 : 0.55,
							dashArray: route.strategy === "via-point" ? "8 6" : undefined,
						}}
						eventHandlers={{ click: () => onSelectRoute(route.id) }}
					>
						<Tooltip sticky>
							{route.label} · {formatMiles(route.distance_miles)}
						</Tooltip>
					</Polyline>
				);
			})}

			{selectedRoute
				? selectedRoute.checkpoints.map((checkpoint) => (
						<CircleMarker
							key={`${checkpoint.mile}`}
							center={[checkpoint.lat, checkpoint.lon]}
							radius={4}
							pathOptions={{
								color: "#ffffff",
								weight: 1,
								fillColor: RISK_COLORS[checkpoint.risk],
								fillOpacity: 1,
							}}
						>
							<Tooltip direction="top" offset={[0, -4]}>
								<div className="space-y-0.5 text-xs">
									<div className="font-medium">
										Mile {Math.round(checkpoint.mile)} ·{" "}
										{formatLocalDateTime(checkpoint.eta)}
									</div>
									<div>
										{RISK_LABELS[checkpoint.risk]} ·{" "}
										{weatherCodeLabel(checkpoint.weather_code)}
									</div>
									<div>
										Wind {formatMeasurement(checkpoint.wind_mph, 0, " mph")} ·
										Rain {formatMeasurement(checkpoint.rain_in_hr, 2, " in/hr")}{" "}
										· Snow{" "}
										{formatMeasurement(checkpoint.snow_in_hr, 2, " in/hr")}
									</div>
									{checkpoint.hazards.length > 0 ? (
										<div className="text-red-600 dark:text-red-400">
											{checkpoint.hazards.join(" · ")}
										</div>
									) : null}
								</div>
							</Tooltip>
						</CircleMarker>
					))
				: null}

			<CorridorHeatLayer heatmap={heatmap} hour={heatmapHour} />
		</MapContainer>
	);
}
