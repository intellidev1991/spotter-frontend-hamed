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

import type {
	Checkpoint,
	HeatmapResponse,
	RiskLevel,
	RouteOption,
} from "@/lib/api/types";
import {
	formatLocalDateTime,
	formatMeasurement,
	formatMiles,
	weatherCodeLabel,
} from "@/lib/format";
import { RISK_COLORS, RISK_LABELS, riskLevelFromScore } from "@/lib/risk";

import CorridorHeatLayer from "./corridor-heat-layer";
import {
	DEFAULT_MAP_CENTER,
	DEFAULT_MAP_ZOOM,
	OSM_ATTRIBUTION,
	OSM_TILE_URL,
} from "./map-config";

interface RouteMapProps {
	routes: RouteOption[];
	selectedRouteId: string | null;
	onSelectRoute: (routeId: string) => void;
	heatmap: HeatmapResponse | null;
	heatmapHour: number;
}

/**
 * Risk level of every checkpoint **at the selected forecast hour**.
 *
 * Checkpoints carry the risk at their own ETA, which makes the whole corridor
 * look uniformly green even when the heatmap timeline shows severe hours. When a
 * corridor heatmap is available each checkpoint borrows the level of its nearest
 * heat cell for the hour currently shown, so scrubbing the slider visibly moves
 * the yellow/red spots along the route.
 */
function checkpointRiskLevels(
	checkpoints: Checkpoint[],
	heatmap: HeatmapResponse | null,
	hour: number,
): RiskLevel[] {
	if (!heatmap || heatmap.cells.length === 0) {
		return checkpoints.map((checkpoint) => checkpoint.risk);
	}
	return checkpoints.map((checkpoint) => {
		const latScale = Math.cos((checkpoint.lat * Math.PI) / 180);
		let nearest = heatmap.cells[0];
		let nearestDistance = Number.POSITIVE_INFINITY;
		for (const cell of heatmap.cells) {
			const dLat = cell.lat - checkpoint.lat;
			const dLon = (cell.lon - checkpoint.lon) * latScale;
			const distance = dLat * dLat + dLon * dLon;
			if (distance < nearestDistance) {
				nearestDistance = distance;
				nearest = cell;
			}
		}
		return riskLevelFromScore(nearest.risk[hour] ?? 0);
	});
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
	const checkpointLevels = useMemo(
		() =>
			selectedRoute
				? checkpointRiskLevels(selectedRoute.checkpoints, heatmap, heatmapHour)
				: [],
		[selectedRoute, heatmap, heatmapHour],
	);

	return (
		<MapContainer
			center={DEFAULT_MAP_CENTER}
			zoom={DEFAULT_MAP_ZOOM}
			preferCanvas
			scrollWheelZoom
			className="h-full w-full"
		>
			<TileLayer
				key={isDark ? "osm-dark" : "osm-light"}
				url={OSM_TILE_URL}
				attribution={OSM_ATTRIBUTION}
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
				? selectedRoute.checkpoints.map((checkpoint, index) => {
						const level = checkpointLevels[index] ?? checkpoint.risk;
						return (
							<CircleMarker
								key={`${checkpoint.mile}`}
								center={[checkpoint.lat, checkpoint.lon]}
								radius={level === "none" || level === "low" ? 4 : 5}
								pathOptions={{
									color: "#ffffff",
									weight: 1,
									fillColor: RISK_COLORS[level],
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
											{RISK_LABELS[level]}
											{heatmap ? ` at +${heatmapHour}h` : ""} ·{" "}
											{weatherCodeLabel(checkpoint.weather_code)}
										</div>
										{heatmap ? (
											<div>ETA risk: {RISK_LABELS[checkpoint.risk]}</div>
										) : null}
										<div>
											Wind {formatMeasurement(checkpoint.wind_mph, 0, " mph")} ·
											Rain{" "}
											{formatMeasurement(checkpoint.rain_in_hr, 2, " in/hr")} ·
											Snow{" "}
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
						);
					})
				: null}

			<CorridorHeatLayer heatmap={heatmap} hour={heatmapHour} />
		</MapContainer>
	);
}
