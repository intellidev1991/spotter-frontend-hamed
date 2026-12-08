"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";

import TripSidebar from "@/components/dashboard/trip-sidebar";
import WeatherMapPanel from "@/components/dashboard/weather-map-panel";
import CheckpointTable from "@/components/routes/checkpoint-table";
import {
	useCorridorHeatmapQuery,
	usePlanRoutesMutation,
} from "@/lib/api/queries";
import type { HeatmapInput, PlanInput } from "@/lib/api/types";
import { DEMO_DESTINATION, DEMO_ORIGIN } from "@/lib/demo-trip";
import { localValueToIso, nextHourValue } from "@/lib/format";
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

/**
 * Dashboard controller: owns the Redux/React Query wiring and composes the
 * presentational pieces (sidebar, map + heatmap, checkpoint table).
 */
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
			<TripSidebar
				onPlan={handlePlan}
				isPlanning={planMutation.isPending}
				plan={plan}
				selectedRoute={selectedRoute}
				recommendedRoute={recommendedRoute}
				onSelectRoute={handleSelectRoute}
				errorMessage={planMutation.isError ? planMutation.error.message : null}
			/>

			<section className="flex min-h-0 flex-col max-lg:shrink-0 lg:grid lg:grid-rows-[minmax(0,1fr)_16rem] lg:overflow-hidden">
				<WeatherMapPanel
					routes={plan?.routes ?? []}
					selectedRouteId={selectedRoute?.id ?? null}
					onSelectRoute={handleSelectRoute}
					heatmap={heatmap}
					heatmapHour={heatmapHour}
					heatmapLoading={heatmapQuery.isFetching}
					heatmapError={heatmapQuery.error?.message ?? null}
					onHourChange={handleHourChange}
					isPlaying={isPlaying}
					onTogglePlay={handleTogglePlay}
				/>

				<div className="h-72 shrink-0 border-t lg:h-auto lg:min-h-0">
					<CheckpointTable route={selectedRoute} />
				</div>
			</section>
		</div>
	);
}
