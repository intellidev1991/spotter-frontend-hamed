"use client";

import { Skeleton } from "@spotter-frontend-hamed/ui/components/skeleton";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";

import CheckpointTable from "@/components/checkpoint-table";
import HeatmapPanel from "@/components/heatmap-panel";
import LoadRulesCard from "@/components/load-rules-card";
import RecommendationCard from "@/components/recommendation-card";
import RouteList from "@/components/route-list";
import ScrollIndicator from "@/components/scroll-indicator";
import TripForm from "@/components/trip-form";
import {
	useCorridorHeatmapQuery,
	usePlanRoutesMutation,
} from "@/lib/api/queries";
import type { HeatmapInput, PlanInput } from "@/lib/api/types";
import { formatLoad, localValueToIso, nextHourValue } from "@/lib/format";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import {
	setActiveRequest,
	setDeparture,
	setDestination,
	setOrigin,
} from "@/lib/store/trip-slice";
import {
	selectRoute,
	setHeatmapHour,
	setIsPlaying,
} from "@/lib/store/ui-slice";

const RouteMap = dynamic(() => import("@/components/map/route-map"), {
	ssr: false,
	loading: () => (
		<div className="text-muted-foreground flex h-full items-center justify-center text-xs">
			Loading map…
		</div>
	),
});

const DEMO_ORIGIN = {
	lat: 41.85003,
	lon: -87.65005,
	label: "Chicago, Illinois, United States",
};
const DEMO_DESTINATION = {
	lat: 29.7604,
	lon: -95.3698,
	label: "Houston, Texas, United States",
};

export default function Home() {
	const dispatch = useAppDispatch();
	const {
		origin,
		destination,
		departure,
		loadLbs,
		sampleInterval,
		activeRequest,
	} = useAppSelector((state) => state.trip);
	const { selectedRouteId, heatmapHour, isPlaying } = useAppSelector(
		(state) => state.ui,
	);
	const planMutation = usePlanRoutesMutation();
	const seededRef = useRef(false);
	const autoPlannedRef = useRef(false);
	const asideRef = useRef<HTMLElement | null>(null);

	const plan = planMutation.data ?? null;

	const handlePlan = useCallback(() => {
		if (!origin || !destination || !departure) {
			toast.error(
				"Choose an origin, a destination and a departure time first.",
			);
			return;
		}
		const input: PlanInput = {
			origin,
			destination,
			departure: localValueToIso(departure),
			load_lbs: loadLbs,
			sample_interval_miles: sampleInterval,
		};
		dispatch(setActiveRequest(input));
		planMutation.mutate(input, {
			onSuccess: (data) => {
				const preferred =
					data.recommended_route_id ?? data.routes[0]?.id ?? null;
				dispatch(selectRoute(preferred));
				const firstWarning = data.warnings[0];
				if (firstWarning) {
					toast.warning(firstWarning);
				} else {
					toast.success(`Planned ${data.routes.length} route options.`);
				}
			},
			onError: (error) => {
				toast.error(error.message);
			},
		});
	}, [
		departure,
		destination,
		dispatch,
		loadLbs,
		origin,
		planMutation,
		sampleInterval,
	]);

	// Seed the demo trip and departure time after mount so SSR markup and the
	// client render never disagree about the current time.
	useEffect(() => {
		if (!departure) {
			dispatch(setDeparture(nextHourValue()));
		}
	}, [departure, dispatch]);

	useEffect(() => {
		if (seededRef.current) {
			return;
		}
		seededRef.current = true;
		if (!origin && !destination) {
			dispatch(setOrigin(DEMO_ORIGIN));
			dispatch(setDestination(DEMO_DESTINATION));
		}
	}, [origin, destination, dispatch]);

	// Plan automatically once the demo trip is ready so the dashboard opens with data.
	useEffect(() => {
		if (autoPlannedRef.current) {
			return;
		}
		if (!origin || !destination || !departure || planMutation.isPending) {
			return;
		}
		autoPlannedRef.current = true;
		handlePlan();
	}, [origin, destination, departure, planMutation.isPending, handlePlan]);

	const selectedRoute = useMemo(() => {
		if (!plan) {
			return null;
		}
		return (
			plan.routes.find((route) => route.id === selectedRouteId) ??
			plan.routes[0] ??
			null
		);
	}, [plan, selectedRouteId]);

	const recommendedRoute = useMemo(() => {
		if (!plan) {
			return null;
		}
		return (
			plan.routes.find((route) => route.id === plan.recommended_route_id) ??
			null
		);
	}, [plan]);

	const heatmapInput = useMemo<HeatmapInput | null>(() => {
		if (!selectedRoute || !activeRequest) {
			return null;
		}
		return {
			route_id: selectedRoute.id,
			geometry: selectedRoute.geometry,
			departure: activeRequest.departure,
			load_lbs: activeRequest.load_lbs,
			hours: 48,
			corridor_step_miles: 50,
			lateral_offsets_miles: [-12, 0, 12],
		};
	}, [selectedRoute, activeRequest]);

	const heatmapQuery = useCorridorHeatmapQuery(
		heatmapInput,
		Boolean(heatmapInput),
	);
	const heatmap = heatmapQuery.data ?? null;

	useEffect(() => {
		const maxHour = Math.max((heatmap?.hours ?? 1) - 1, 0);
		if (heatmapHour > maxHour) {
			dispatch(setHeatmapHour(maxHour));
		}
	}, [heatmap, heatmapHour, dispatch]);

	const handleSelectRoute = useCallback(
		(routeId: string) => {
			dispatch(selectRoute(routeId));
		},
		[dispatch],
	);

	const handleHourChange = useCallback(
		(hour: number) => {
			dispatch(setHeatmapHour(hour));
		},
		[dispatch],
	);

	const handleTogglePlay = useCallback(() => {
		dispatch(setIsPlaying(!isPlaying));
	}, [dispatch, isPlaying]);

	return (
		<div className="flex min-h-0 flex-col overflow-y-auto lg:grid lg:h-full lg:grid-cols-[400px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
			<div className="relative flex min-h-0 flex-col max-lg:shrink-0">
				<aside
					ref={asideRef}
					className="sidebar-scroll flex min-h-0 flex-col border-b p-3 max-lg:shrink-0 lg:overflow-y-auto lg:overscroll-contain lg:border-r lg:border-b-0"
				>
					<div className="flex flex-col gap-3 [&>*]:shrink-0">
						<TripForm onPlan={handlePlan} isPlanning={planMutation.isPending} />

						{plan ? (
							<>
								<p className="text-muted-foreground text-xs">
									{plan.request.origin.label ?? "Origin"} →{" "}
									{plan.request.destination.label ?? "Destination"} ·{" "}
									{formatLoad(plan.request.load_lbs)} · sampled every{" "}
									{plan.request.sample_interval_miles} mi
								</p>
								<RouteList
									routes={plan.routes}
									selectedRouteId={selectedRoute?.id ?? null}
									onSelect={handleSelectRoute}
								/>
								<RecommendationCard
									recommendation={plan.recommendation}
									recommendedRoute={recommendedRoute}
									warnings={plan.warnings}
								/>
								<LoadRulesCard
									loadRules={plan.load_rules}
									route={selectedRoute}
								/>
								<p className="text-muted-foreground text-[10px] leading-relaxed">
									{plan.attribution.routing} · {plan.attribution.weather}
								</p>
							</>
						) : planMutation.isPending ? (
							<div className="space-y-2">
								<Skeleton className="h-24 w-full" />
								<Skeleton className="h-24 w-full" />
								<Skeleton className="h-16 w-full" />
							</div>
						) : (
							<div className="text-muted-foreground space-y-1 border border-dashed p-3 text-xs">
								<p className="text-foreground font-medium">No plan yet</p>
								<p>
									Enter a trip and press “Plan safest route” to compare three
									options with checkpoint level weather risk.
								</p>
							</div>
						)}

						{planMutation.isError ? (
							<p className="text-destructive text-xs">
								{planMutation.error.message}
							</p>
						) : null}
					</div>
				</aside>
				<ScrollIndicator targetRef={asideRef} className="max-lg:hidden" />
			</div>

			<section className="flex min-h-0 flex-col max-lg:shrink-0 lg:grid lg:grid-rows-[minmax(0,1fr)_16rem] lg:overflow-hidden">
				<div className="relative h-[65vh] min-h-[320px] shrink-0 lg:h-auto lg:min-h-0 lg:shrink">
					<RouteMap
						routes={plan?.routes ?? []}
						selectedRouteId={selectedRoute?.id ?? null}
						onSelectRoute={handleSelectRoute}
						heatmap={heatmap}
						heatmapHour={heatmapHour}
					/>

					<div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1000] p-2">
						<div className="mx-auto w-full max-w-3xl">
							<HeatmapPanel
								heatmap={heatmap}
								isLoading={heatmapQuery.isFetching}
								errorMessage={heatmapQuery.error?.message ?? null}
								hour={heatmapHour}
								onHourChange={handleHourChange}
								isPlaying={isPlaying}
								onTogglePlay={handleTogglePlay}
							/>
						</div>
					</div>
				</div>

				<div className="h-72 shrink-0 border-t lg:h-auto lg:min-h-0">
					<CheckpointTable route={selectedRoute} />
				</div>
			</section>
		</div>
	);
}
