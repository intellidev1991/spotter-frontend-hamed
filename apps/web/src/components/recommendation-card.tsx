"use client";

import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@spotter-frontend-hamed/ui/components/card";
import { AlertTriangle, Sparkles } from "lucide-react";

import type { Recommendation, RouteOption } from "@/lib/api/types";
import { formatDuration, formatMiles } from "@/lib/format";

interface RecommendationCardProps {
	recommendation: Recommendation;
	recommendedRoute: RouteOption | null;
	warnings: string[];
}

export default function RecommendationCard({
	recommendation,
	recommendedRoute,
	warnings,
}: RecommendationCardProps) {
	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center gap-2 text-sm">
					<Sparkles className="size-4" />
					Recommendation
				</CardTitle>
			</CardHeader>
			<CardContent className="space-y-2 text-xs">
				<p className="leading-relaxed">{recommendation.reasoning}</p>

				{recommendedRoute ? (
					<dl className="grid grid-cols-2 gap-1 border-t pt-2">
						<div>
							<dt className="text-muted-foreground">Distance</dt>
							<dd className="font-medium">
								{formatMiles(recommendedRoute.distance_miles)}
							</dd>
						</div>
						<div>
							<dt className="text-muted-foreground">Drive time</dt>
							<dd className="font-medium">
								{formatDuration(recommendedRoute.duration_hours)}
							</dd>
						</div>
						<div>
							<dt className="text-muted-foreground">Severe / no-travel</dt>
							<dd className="font-medium">
								{recommendedRoute.summary.severe_miles.toFixed(0)} /{" "}
								{recommendedRoute.summary.no_travel_miles.toFixed(0)} mi
							</dd>
						</div>
						<div>
							<dt className="text-muted-foreground">High risk</dt>
							<dd className="font-medium">
								{recommendedRoute.summary.high_miles.toFixed(0)} mi
							</dd>
						</div>
					</dl>
				) : null}

				<div className="border-t pt-2">
					<h3 className="text-muted-foreground mb-1 font-medium">
						Ranking criteria
					</h3>
					<ol className="text-muted-foreground list-decimal space-y-0.5 pl-4">
						{recommendation.criteria.map((criterion) => (
							<li key={criterion}>{criterion}</li>
						))}
					</ol>
				</div>

				{warnings.length > 0 ? (
					<div className="space-y-1 border-t pt-2">
						{warnings.map((warning) => (
							<p
								key={warning}
								className="flex items-start gap-1.5 text-amber-700 dark:text-amber-300"
							>
								<AlertTriangle className="mt-0.5 size-3 shrink-0" />
								<span>{warning}</span>
							</p>
						))}
					</div>
				) : null}
			</CardContent>
		</Card>
	);
}
