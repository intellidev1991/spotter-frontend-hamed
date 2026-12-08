"use client";

import { Button } from "@spotter-frontend-hamed/ui/components/button";
import { Card, CardContent } from "@spotter-frontend-hamed/ui/components/card";
import { Slider } from "@spotter-frontend-hamed/ui/components/slider";
import { Layers, Loader2, Pause, Play } from "lucide-react";
import { useEffect } from "react";

import type { HeatmapResponse } from "@/lib/api/types";
import { formatForecastHour } from "@/lib/format";
import { RISK_COLORS, RISK_LABELS } from "@/lib/risk";

interface HeatmapPanelProps {
	heatmap: HeatmapResponse | null;
	isLoading: boolean;
	errorMessage: string | null;
	hour: number;
	onHourChange: (hour: number) => void;
	isPlaying: boolean;
	onTogglePlay: () => void;
}

const PLAYBACK_INTERVAL_MS = 700;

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
					<div className="flex items-center gap-1.5">
						{isLoading ? (
							<Loader2 className="text-muted-foreground size-3.5 animate-spin" />
						) : null}
						<span className="text-muted-foreground text-xs tabular-nums">
							+{clampedHour}h · {timestamp ?? "—"}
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

				<div className="flex flex-wrap items-center justify-between gap-2">
					<div className="flex flex-wrap items-center gap-2">
						{(["low", "moderate", "high", "severe", "no_travel"] as const).map(
							(level) => (
								<span
									key={level}
									className="text-muted-foreground flex items-center gap-1 text-[10px]"
								>
									<span
										className="size-2 rounded-full"
										style={{ backgroundColor: RISK_COLORS[level] }}
									/>
									{RISK_LABELS[level]}
								</span>
							),
						)}
					</div>
					<span className="text-muted-foreground text-[10px]">
						Forecast offset from departure · 0–48 h
					</span>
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
