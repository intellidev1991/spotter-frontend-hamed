"use client";

import { Button } from "@spotter-frontend-hamed/ui/components/button";
import { Card, CardContent } from "@spotter-frontend-hamed/ui/components/card";
import { Slider } from "@spotter-frontend-hamed/ui/components/slider";
import { cn } from "@spotter-frontend-hamed/ui/lib/utils";
import { Layers, Loader2, Pause, Play } from "lucide-react";
import { useEffect, useMemo } from "react";

import type { HeatmapResponse, RiskLevel } from "@/lib/api/types";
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

interface HourSummary {
	hour: number;
	/** Level covering most corridor cells: the colour of the shaded corridor. */
	dominant: RiskLevel;
	/** Worst level anywhere on the corridor at this hour. */
	peak: RiskLevel;
	counts: Record<string, number>;
}

/**
 * One summary per forecast hour.
 *
 * The timeline used to be coloured by the single worst cell, so a corridor that
 * was 98% low got a red bar while the map stayed green. Bars now use the
 * dominant level (same colour as the shaded corridor) and only carry a thin
 * peak cap when a hotspot exists, so bar and map tell the same story.
 */
function summarizeHours(heatmap: HeatmapResponse | null): HourSummary[] {
	if (!heatmap) {
		return [];
	}
	const summaries: HourSummary[] = [];
	for (let hourIndex = 0; hourIndex < heatmap.hours; hourIndex += 1) {
		const counts: Record<string, number> = {};
		for (const cell of heatmap.cells) {
			const level = riskLevelFromScore(cell.risk[hourIndex] ?? 0);
			counts[level] = (counts[level] ?? 0) + 1;
		}
		let dominant: RiskLevel = "none";
		let dominantCount = -1;
		let peak: RiskLevel = "none";
		for (const level of RISK_LEVELS) {
			const count = counts[level] ?? 0;
			if (count > dominantCount) {
				dominantCount = count;
				dominant = level;
			}
			if (count > 0) {
				peak = level;
			}
		}
		summaries.push({ hour: hourIndex, dominant, peak, counts });
	}
	return summaries;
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
 * and the risk mix of the selected hour.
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

	const hourSummaries = useMemo(() => summarizeHours(heatmap), [heatmap]);
	const selected = hourSummaries[clampedHour];
	const riskCounts = selected?.counts ?? {};
	const dominant = selected?.dominant ?? "none";
	const dominantCount = selected ? (selected.counts[dominant] ?? 0) : 0;
	const totalCells = heatmap?.cells.length ?? 0;

	const peakScore = useMemo(
		() =>
			hourSummaries.reduce(
				(max, summary) => Math.max(max, RISK_SCORES[summary.peak]),
				0,
			),
		[hourSummaries],
	);
	const peakHour = useMemo(
		() =>
			hourSummaries.findIndex(
				(summary) => RISK_SCORES[summary.peak] === peakScore,
			),
		[hourSummaries, peakScore],
	);
	const peakLevel = riskLevelFromScore(peakScore);
	const peakCount =
		peakHour >= 0 ? (hourSummaries[peakHour]?.counts[peakLevel] ?? 0) : 0;
	const peakNote = !heatmap
		? "Loading corridor…"
		: peakScore <= 0
			? "No corridor weather data for this window"
			: peakScore < ELEVATED_SCORE
				? "All hours low risk"
				: `Worst ${RISK_LABELS[peakLevel]} at +${peakHour}h · ${peakCount} cell${peakCount === 1 ? "" : "s"}`;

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

				{hourSummaries.length > 0 ? (
					<div className="space-y-1">
						<div className="flex items-stretch gap-px">
							{hourSummaries.map((summary) => {
								const active = summary.hour === clampedHour;
								const hasHotspot = summary.peak !== summary.dominant;
								return (
									<button
										key={`hour-${summary.hour}`}
										type="button"
										onClick={() => onHourChange(summary.hour)}
										aria-pressed={active}
										aria-label={`Forecast +${summary.hour} hours: mostly ${RISK_LABELS[summary.dominant]}, worst ${RISK_LABELS[summary.peak]}`}
										title={`+${summary.hour}h · mostly ${RISK_LABELS[summary.dominant]} · worst ${RISK_LABELS[summary.peak]} (${summary.counts[summary.peak] ?? 0})`}
										className={cn(
											"relative h-4 flex-1 overflow-hidden transition-opacity",
											active ? "opacity-100" : "opacity-60 hover:opacity-100",
										)}
										style={{
											backgroundColor: RISK_COLORS[summary.dominant],
										}}
									>
										{hasHotspot ? (
											<span
												className="absolute inset-x-0 top-0 h-[3px]"
												style={{
													backgroundColor: RISK_COLORS[summary.peak],
												}}
											/>
										) : null}
										{active ? (
											<span className="bg-foreground absolute inset-x-0 bottom-0 h-[2px]" />
										) : null}
									</button>
								);
							})}
						</div>
						<div className="text-muted-foreground flex justify-between gap-2 text-[10px]">
							<span>+0 h</span>
							<span className="truncate">{peakNote}</span>
							<span>+{maxHour} h</span>
						</div>
					</div>
				) : null}

				<div className="flex flex-wrap items-center gap-x-2 gap-y-1">
					{RISK_LEVELS.filter((level) => (riskCounts[level] ?? 0) > 0).map(
						(level) => (
							<span
								key={level}
								className={cn(
									"flex items-center gap-1 text-[10px]",
									level === dominant && "font-medium",
								)}
							>
								<span
									className="size-2 rounded-full"
									style={{ backgroundColor: RISK_COLORS[level] }}
								/>
								<span className="text-muted-foreground">
									{RISK_LABELS[level]}
								</span>
								<span className="tabular-nums">{riskCounts[level]}</span>
							</span>
						),
					)}
					{heatmap ? (
						<span className="text-muted-foreground ml-auto text-[10px]">
							mostly {RISK_LABELS[dominant]} · {dominantCount}/{totalCells}{" "}
							cells · 0–48 h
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
