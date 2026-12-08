"use client";

import { useRef } from "react";

import LoadRulesCard from "@/components/cards/load-rules-card";
import RecommendationCard from "@/components/cards/recommendation-card";
import TripForm from "@/components/cards/trip-form";
import ScrollIndicator from "@/components/feedback/scroll-indicator";
import RouteList from "@/components/routes/route-list";
import type { PlanResponse, RouteOption } from "@/lib/api/types";

import AttributionNote from "./attribution-note";
import PlanEmptyState from "./plan-empty-state";
import PlanLoadingState from "./plan-loading-state";
import PlanSummary from "./plan-summary";

interface TripSidebarProps {
	onPlan: () => void;
	isPlanning: boolean;
	plan: PlanResponse | null;
	selectedRoute: RouteOption | null;
	recommendedRoute: RouteOption | null;
	onSelectRoute: (routeId: string) => void;
	errorMessage: string | null;
}

/**
 * Scrollable left column: trip form plus everything derived from the current
 * plan (summary, route options, recommendation, load rules, attribution) and
 * the empty / loading placeholders before the first plan arrives.
 */
export default function TripSidebar({
	onPlan,
	isPlanning,
	plan,
	selectedRoute,
	recommendedRoute,
	onSelectRoute,
	errorMessage,
}: TripSidebarProps) {
	const asideRef = useRef<HTMLElement | null>(null);

	return (
		<div className="relative flex min-h-0 flex-col max-lg:shrink-0">
			<aside
				ref={asideRef}
				className="sidebar-scroll flex min-h-0 flex-col border-b p-3 max-lg:shrink-0 lg:overflow-y-auto lg:overscroll-contain lg:border-r lg:border-b-0"
			>
				<div className="flex flex-col gap-3 [&>*]:shrink-0">
					<TripForm onPlan={onPlan} isPlanning={isPlanning} />

					{plan ? (
						<>
							<PlanSummary
								originLabel={plan.request.origin.label ?? "Origin"}
								destinationLabel={
									plan.request.destination.label ?? "Destination"
								}
								loadLbs={plan.request.load_lbs}
								sampleInterval={plan.request.sample_interval_miles}
							/>
							<RouteList
								routes={plan.routes}
								selectedRouteId={selectedRoute?.id ?? null}
								onSelect={onSelectRoute}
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
							<AttributionNote
								routing={plan.attribution.routing}
								weather={plan.attribution.weather}
							/>
						</>
					) : isPlanning ? (
						<PlanLoadingState />
					) : (
						<PlanEmptyState />
					)}

					{errorMessage ? (
						<p className="text-destructive text-xs">{errorMessage}</p>
					) : null}
				</div>
			</aside>

			<ScrollIndicator targetRef={asideRef} className="max-lg:hidden" />
		</div>
	);
}
