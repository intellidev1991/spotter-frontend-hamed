"use client";

import { Button } from "@spotter-frontend-hamed/ui/components/button";
import { Card, CardContent } from "@spotter-frontend-hamed/ui/components/card";
import { Slider } from "@spotter-frontend-hamed/ui/components/slider";
import { cn } from "@spotter-frontend-hamed/ui/lib/utils";
import { Layers, Loader2, Pause, Play } from "lucide-react";
import { useEffect, useMemo } from "react";

import type { HeatmapResponse } from "@/lib/api/types";
import { formatForecastHour } from "@/lib/format";
import {
	RISK_COLORS,
	RISK_LABELS,
	RISK_LEVELS,
	RISK_SCORES,
	riskLevelFromScore,
} from "@/lib/risk";

const PLAYBACK_INTERVAL_MS = 700;
const ELEVATED_SCORE = RISK_SCORES.moderate;

/** Number of corridor cells per risk level for the selected hour. */
function countByRisk(
	heatmap: HeatmapResponse | null,
	hour: number,
): Record<string, number> {
	const counts: Record<string, number> = {};
	if (!heatmap) {
		return counts;
	}
	for (const cell of heatmap.cells) {
		const level = riskLevelFromScore(cell.risk[hour] ?? 0);
		counts[level] = (counts[level] ?? 0) + 1;
	}
	return counts;
}

/** Worst risk score across the corridor for every forecast hour. */
function peakByHour(heatmap: HeatmapResponse | null): number[] {
	if (!heatmap) {
		return [];
	}
	return Array.from({ length: heatmap.hours }, (_, index) => {
		let peak = 0;
		for (const cell of heatmap.cells) {
			const score = cell.risk[index] ?? 0;
			if (score > peak) {
				peak = score;
			}
		}
		return peak;
	});
}

interface HeatmapPanelProps {
	heatmap: HeatmapResponse | null;
	isLoading: boolean;
	errorMessage: string | null;
	hour: number;
	onHourChange: (hour: number) => void;
	isPlaying: boolean;
	onTogglePlay: () => void;
}

/**
 * Corridor heatmap controls: 0-48 h slider, playback, a per-hour risk timeline
 * and the risk mix of the selected hour. The extra feedback is deliberate:
 * with an all-low forecast two frames look identical on the map, so the counts
 * and timeline make it obvious that scrubbing is working.
 */
export default function HeatmapPanel({
	heatmap,
	isLoading,
	errorMessage,
	hour,
	onHourChange,
	isPlaying,
	onTogglePlay,
}: HeatmapPanelProps) {
	const maxHour = Math.max((heatmap?.hours ?? 49) - 1, 0);
	const clampedHour = Math.min(hour, maxHour);
	const timestamp = heatmap
		? formatForecastHour(heatmap.start, clampedHour)
		: null;

	const riskCounts = useMemo(
		() => countByRisk(heatmap, clampedHour),
		[heatmap, clampedHour],
	);
	const hourlyPeak = useMemo(() => peakByHour(heatmap), [heatmap]);
	const hourlyBars = useMemo(
		() => hourlyPeak.map((score, hourIndex) => ({ hour: hourIndex, score })),
		[hourlyPeak],
	);
	const peakScore = useMemo(
		() => hourlyPeak.reduce((max, score) => Math.max(max, score), 0),
		[hourlyPeak],
	);
	const peakHour = useMemo(
		() => hourlyPeak.indexOf(peakScore),
		[hourlyPeak, peakScore],
	);
	const peakNote = !heatmap
		? "Loading corridor…"
		: peakScore <= 0
			? "No corridor weather data for this window"
			: peakScore < ELEVATED_SCORE
				? "All hours low risk"
				: `Peak ${RISK_LABELS[riskLevelFromScore(peakScore)]} at +${peakHour}h`;

	useEffect(() => {
		if (!isPlaying) {
			return;
		}
		const timer = window.setInterval(() => {
			onHourChange(clampedHour >= maxHour ? 0 : clampedHour + 1);
		}, PLAYBACK_INTERVAL_MS);
		return () => window.clearInterval(timer);
	}, [isPlaying, clampedHour, maxHour, onHourChange]);

	return (
		<Card className="pointer-events-auto border shadow-lg">
			<CardContent className="space-y-2 p-3">
				<div className="flex items-center justify-between gap-2">
					<div className="flex items-center gap-1.5 text-xs font-medium">
						<Layers className="size-3.5" />
						Corridor weather heatmap
					</div>
					<div className="flex items-center gap-2">
						{isLoading ? (
							<Loader2 className="text-muted-foreground size-3.5 animate-spin" />
						) : null}
						<span className="bg-foreground text-background px-1.5 py-0.5 text-[11px] font-semibold tabular-nums">
							+{clampedHour}h
						</span>
						<span className="text-muted-foreground text-xs tabular-nums">
							{timestamp ?? "—"}
						</span>
						<Button
							type="button"
							size="icon-xs"
							variant="ghost"
							onClick={onTogglePlay}
							disabled={!heatmap}
							aria-label={
								isPlaying
									? "Pause forecast animation"
									: "Play forecast animation"
							}
						>
							{isPlaying ? <Pause /> : <Play />}
						</Button>
					</div>
				</div>

				<Slider
					min={0}
					max={maxHour}
					step={1}
					value={[clampedHour]}
					disabled={!heatmap}
					onValueChange={(value) => {
						const next = Array.isArray(value) ? value[0] : value;
						if (typeof next === "number") {
							onHourChange(next);
						}
					}}
				/>

				{hourlyPeak.length > 0 ? (
					<div className="space-y-1">
						<div className="flex items-end gap-px">
							{hourlyBars.map(({ hour: hourIndex, score }) => {
								const level = riskLevelFromScore(score);
								const active = hourIndex === clampedHour;
								return (
									<button
										key={`hour-${hourIndex}`}
										type="button"
										onClick={() => onHourChange(hourIndex)}
										aria-label={`Forecast +${hourIndex} hours`}
										aria-pressed={active}
										title={`+${hourIndex}h · ${RISK_LABELS[level]}`}
										className={cn(
											"h-4 flex-1 border-b-2 transition-opacity",
											score <= 0 && "bg-muted",
											active ? "opacity-100" : "opacity-60 hover:opacity-100",
										)}
										style={{
											backgroundColor:
												score > 0 ? RISK_COLORS[level] : undefined,
											borderBottomColor: active
												? "var(--foreground)"
												: "transparent",
										}}
									/>
								);
							})}
						</div>
						<div className="text-muted-foreground flex justify-between text-[10px]">
							<span>+0 h</span>
							<span>{peakNote}</span>
							<span>+{maxHour} h</span>
						</div>
					</div>
				) : null}

				<div className="flex flex-wrap items-center gap-x-2 gap-y-1">
					{RISK_LEVELS.filter((level) => (riskCounts[level] ?? 0) > 0).map(
						(level) => (
							<span key={level} className="flex items-center gap-1 text-[10px]">
								<span
									className="size-2 rounded-full"
									style={{ backgroundColor: RISK_COLORS[level] }}
								/>
								<span className="text-muted-foreground">
									{RISK_LABELS[level]}
								</span>
								<span className="font-medium tabular-nums">
									{riskCounts[level]}
								</span>
							</span>
						),
					)}
					{heatmap ? (
						<span className="text-muted-foreground ml-auto text-[10px]">
							corridor cells at this hour · 0–48 h forecast
						</span>
					) : null}
				</div>

				{errorMessage ? (
					<p className="text-destructive text-xs">{errorMessage}</p>
				) : null}
				{heatmap?.warnings.map((warning) => (
					<p
						key={warning}
						className="text-xs text-amber-600 dark:text-amber-400"
					>
						{warning}
					</p>
				))}
			</CardContent>
		</Card>
	);
}
