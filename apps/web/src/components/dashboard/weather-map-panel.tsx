"use client";

import dynamic from "next/dynamic";
import HeatmapPanel from "@/components/map/heatmap-panel";
import type { HeatmapResponse, RouteOption } from "@/lib/api/types";

const RouteMap = dynamic(() => import("@/components/map/route-map"), {
	ssr: false,
	loading: () => (
		<div className="text-muted-foreground flex h-full items-center justify-center text-xs">
			Loading map…
		</div>
	),
});

interface WeatherMapPanelProps {
	routes: RouteOption[];
	selectedRouteId: string | null;
	onSelectRoute: (routeId: string) => void;
	heatmap: HeatmapResponse | null;
	heatmapHour: number;
	heatmapLoading: boolean;
	heatmapError: string | null;
	onHourChange: (hour: number) => void;
	isPlaying: boolean;
	onTogglePlay: () => void;
}

/**
 * Map with the corridor heatmap control overlaid at the bottom. Kept separate
 * from the page so the Leaflet dynamic import and its loading state live here.
 */
export default function WeatherMapPanel({
	routes,
	selectedRouteId,
	onSelectRoute,
	heatmap,
	heatmapHour,
	heatmapLoading,
	heatmapError,
	onHourChange,
	isPlaying,
	onTogglePlay,
}: WeatherMapPanelProps) {
	return (
		<div className="relative h-[65vh] min-h-[320px] shrink-0 lg:h-auto lg:min-h-0 lg:shrink">
			<RouteMap
				routes={routes}
				selectedRouteId={selectedRouteId}
				onSelectRoute={onSelectRoute}
				heatmap={heatmap}
				heatmapHour={heatmapHour}
			/>

			<div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1000] p-2">
				<div className="mx-auto w-full max-w-3xl">
					<HeatmapPanel
						heatmap={heatmap}
						isLoading={heatmapLoading}
						errorMessage={heatmapError}
						hour={heatmapHour}
						onHourChange={onHourChange}
						isPlaying={isPlaying}
						onTogglePlay={onTogglePlay}
					/>
				</div>
			</div>
		</div>
	);
}
