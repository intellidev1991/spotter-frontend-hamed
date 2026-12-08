"use client";

import { useMutation, useQuery } from "@tanstack/react-query";

import { api } from "./client";
import type {
	GeocodeResponse,
	HeatmapInput,
	HeatmapResponse,
	PlanInput,
	PlanResponse,
} from "./types";

export const queryKeys = {
	geocode: (query: string) => ["geocode", query] as const,
	heatmap: (input: HeatmapInput | null) => ["heatmap", input] as const,
};

/** Debounced-location search powered by React Query's cache. */
export function useGeocodeQuery(query: string) {
	const term = query.trim();
	return useQuery<GeocodeResponse, Error>({
		queryKey: queryKeys.geocode(term),
		queryFn: ({ signal }) => api.geocode(term, signal),
		enabled: term.length >= 2,
		staleTime: 5 * 60 * 1000,
		retry: 1,
	});
}

/** `POST /api/routes` as a mutation so the plan only changes on demand. */
export function usePlanRoutesMutation() {
	return useMutation<PlanResponse, Error, PlanInput>({
		mutationFn: (input) => api.plan(input),
	});
}

/** `POST /api/heatmap` for the selected corridor. */
export function useCorridorHeatmapQuery(
	input: HeatmapInput | null,
	enabled: boolean,
) {
	return useQuery<HeatmapResponse, Error>({
		queryKey: queryKeys.heatmap(input),
		queryFn: () => api.heatmap(input as HeatmapInput),
		enabled: Boolean(input) && enabled,
		staleTime: 10 * 60 * 1000,
		retry: 1,
	});
}
