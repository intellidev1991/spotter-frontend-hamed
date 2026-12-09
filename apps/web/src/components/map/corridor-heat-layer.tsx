"use client";

import type { Map as LeafletMap } from "leaflet";
import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";

import type { HeatmapResponse } from "@/lib/api/types";
import { RISK_COLORS, RISK_SCORES, riskLevelFromScore } from "@/lib/risk";

import {
	HEAT_CELL_MAX_RADIUS_PX,
	HEAT_CELL_MILES_FACTOR,
	HEAT_CELL_MIN_RADIUS_PX,
	HEAT_PANE,
	HEAT_PANE_Z_INDEX,
} from "./map-config";

const METERS_PER_MILE = 1609.34;
const EARTH_CIRCUMFERENCE_METERS = 40_075_016.686;

/**
 * Radius of a corridor cell in screen pixels for the current zoom level.
 * Keeps the heat blobs tied to ground distance instead of a fixed pixel size.
 */
function cellRadiusPx(
	map: LeafletMap,
	latitude: number,
	miles: number,
): number {
	const metersPerPixel =
		(EARTH_CIRCUMFERENCE_METERS * Math.cos((latitude * Math.PI) / 180)) /
		2 ** (map.getZoom() + 8);
	const radius = (miles * METERS_PER_MILE) / metersPerPixel;
	return Math.min(
		Math.max(radius, HEAT_CELL_MIN_RADIUS_PX),
		HEAT_CELL_MAX_RADIUS_PX,
	);
}

interface CorridorHeatLayerProps {
	heatmap: HeatmapResponse | null;
	hour: number;
}

/**
 * Canvas overlay that paints one radial gradient per corridor cell.
 *
 * The canvas lives in a custom Leaflet pane stacked above the tiles (200) and
 * below the route overlay (400). Drawing it onto the map container instead
 * would put it *below* `.leaflet-map-pane` (z-index 400) and hide the whole
 * heat layer behind the tiles. It is redrawn once per forecast hour (and on
 * pan/zoom), so moving the slider never re-renders React markers.
 */
export default function CorridorHeatLayer({
	heatmap,
	hour,
}: CorridorHeatLayerProps) {
	const map = useMap();
	const canvasRef = useRef<HTMLCanvasElement | null>(null);

	useEffect(() => {
		const pane = map.getPane(HEAT_PANE) ?? map.createPane(HEAT_PANE);
		pane.style.zIndex = String(HEAT_PANE_Z_INDEX);
		pane.style.pointerEvents = "none";

		const canvas = document.createElement("canvas");
		canvas.setAttribute("aria-hidden", "true");
		canvas.style.position = "absolute";
		canvas.style.left = "0";
		canvas.style.top = "0";
		canvas.style.pointerEvents = "none";
		pane.appendChild(canvas);
		canvasRef.current = canvas;

		return () => {
			canvas.remove();
			canvasRef.current = null;
		};
	}, [map]);

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) {
			return;
		}

		const ratio = window.devicePixelRatio || 1;
		let frame = 0;

		const draw = () => {
			frame = 0;
			const context = canvas.getContext("2d");
			if (!context) {
				return;
			}

			// Resize on every frame: the panel below the map can change the
			// container height after the first paint.
			const size = map.getSize();
			const pixelWidth = Math.max(1, Math.floor(size.x * ratio));
			const pixelHeight = Math.max(1, Math.floor(size.y * ratio));
			if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
				canvas.width = pixelWidth;
				canvas.height = pixelHeight;
				canvas.style.width = `${size.x}px`;
				canvas.style.height = `${size.y}px`;
			}

			context.setTransform(ratio, 0, 0, ratio, 0, 0);
			context.clearRect(0, 0, size.x, size.y);

			// The canvas lives inside a Leaflet pane, which the map translates
			// while panning; keep it pinned to the visible viewport and draw in
			// layer coordinates so the blobs stay glued to the ground.
			const topLeft = map.containerPointToLayerPoint([0, 0]);
			canvas.style.transform = `translate3d(${topLeft.x}px, ${topLeft.y}px, 0)`;

			if (!heatmap) {
				return;
			}

			const cellMiles = Math.max(
				heatmap.step_miles * HEAT_CELL_MILES_FACTOR,
				10,
			);
			// Draw low risks first: with `source-over` a green blob painted after
			// a red one would hide the red hotspot entirely, which made the map
			// look uniformly green while the legend reported severe cells.
			const ordered = heatmap.cells
				.map((cell) => ({ cell, score: cell.risk[hour] ?? 0 }))
				.filter((entry) => entry.score > 0)
				.sort((a, b) => a.score - b.score);

			for (const { cell, score } of ordered) {
				const level = riskLevelFromScore(score);
				const elevated = score >= RISK_SCORES.high;
				const layerPoint = map.latLngToLayerPoint([cell.lat, cell.lon]);
				const point = {
					x: layerPoint.x - topLeft.x,
					y: layerPoint.y - topLeft.y,
				};
				const baseRadius = cellRadiusPx(map, cell.lat, cellMiles);
				// Hotspots get a wider, more opaque halo so a single severe cell
				// still reads as a red spot on a mostly-green corridor.
				const radius = elevated ? baseRadius * 1.4 : baseRadius;
				if (
					point.x + radius < 0 ||
					point.y + radius < 0 ||
					point.x - radius > size.x ||
					point.y - radius > size.y
				) {
					continue;
				}
				const color = RISK_COLORS[level];
				const gradient = context.createRadialGradient(
					point.x,
					point.y,
					0,
					point.x,
					point.y,
					radius,
				);
				gradient.addColorStop(0, `${color}${elevated ? "e6" : "b3"}`);
				gradient.addColorStop(0.55, `${color}${elevated ? "80" : "55"}`);
				gradient.addColorStop(1, `${color}00`);
				context.fillStyle = gradient;
				context.beginPath();
				context.arc(point.x, point.y, radius, 0, Math.PI * 2);
				context.fill();
			}
		};

		const schedule = () => {
			if (!frame) {
				frame = window.requestAnimationFrame(draw);
			}
		};

		draw();
		map.on("move zoom resize", schedule);

		const observer = new ResizeObserver(schedule);
		observer.observe(map.getContainer());

		return () => {
			map.off("move zoom resize", schedule);
			observer.disconnect();
			if (frame) {
				window.cancelAnimationFrame(frame);
			}
		};
	}, [map, heatmap, hour]);

	return null;
}
