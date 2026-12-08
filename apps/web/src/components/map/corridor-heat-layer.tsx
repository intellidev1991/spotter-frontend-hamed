"use client";

import type { Map as LeafletMap } from "leaflet";
import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";

import type { HeatmapResponse } from "@/lib/api/types";
import { RISK_COLORS, riskLevelFromScore } from "@/lib/risk";

import { HEAT_CELL_MILES_FACTOR } from "./map-config";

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
	return Math.min(Math.max(radius, 4), 90);
}

interface CorridorHeatLayerProps {
	heatmap: HeatmapResponse | null;
	hour: number;
}

/**
 * Canvas overlay that paints one radial gradient per corridor cell.
 *
 * A single `<canvas>` is appended to the map container and redrawn once per
 * forecast hour (and on pan/zoom), so moving the slider never re-renders React
 * markers and stays smooth with hundreds of cells.
 */
export default function CorridorHeatLayer({
	heatmap,
	hour,
}: CorridorHeatLayerProps) {
	const map = useMap();
	const canvasRef = useRef<HTMLCanvasElement | null>(null);

	useEffect(() => {
		const canvas = document.createElement("canvas");
		canvas.setAttribute("aria-hidden", "true");
		canvas.style.position = "absolute";
		canvas.style.inset = "0";
		canvas.style.pointerEvents = "none";
		canvas.style.zIndex = "350";
		map.getContainer().appendChild(canvas);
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
			if (!heatmap) {
				return;
			}

			const cellMiles = Math.max(
				heatmap.step_miles * HEAT_CELL_MILES_FACTOR,
				10,
			);
			for (const cell of heatmap.cells) {
				const score = cell.risk[hour] ?? 0;
				if (score <= 0) {
					continue;
				}
				const level = riskLevelFromScore(score);
				const point = map.latLngToContainerPoint([cell.lat, cell.lon]);
				const radius = cellRadiusPx(map, cell.lat, cellMiles);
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
				gradient.addColorStop(0, `${color}cc`);
				gradient.addColorStop(0.55, `${color}66`);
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
