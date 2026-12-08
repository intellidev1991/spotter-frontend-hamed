"use client";

import { cn } from "@spotter-frontend-hamed/ui/lib/utils";
import { CheckCircle2 } from "lucide-react";
import RiskBadge from "@/components/feedback/risk-badge";
import type { RouteOption, RouteSummary } from "@/lib/api/types";
import {
	formatDuration,
	formatLocalDateTime,
	formatMeasurement,
	formatMiles,
} from "@/lib/format";
import { RISK_BAR_ORDER, RISK_COLORS, RISK_LABELS } from "@/lib/risk";

interface RouteListProps {
	routes: RouteOption[];
	selectedRouteId: string | null;
	onSelect: (routeId: string) => void;
}

function RiskBar({ summary }: { summary: RouteSummary }) {
	const total =
		summary.distance_miles > 0
			? summary.distance_miles
			: Object.values(summary.miles_by_risk).reduce(
					(sum, value) => sum + value,
					0,
				);
	if (total <= 0) {
		return null;
	}

	return (
		<div
			className="bg-muted flex h-1.5 w-full overflow-hidden"
			role="presentation"
		>
			{RISK_BAR_ORDER.map((level) => {
				const miles = summary.miles_by_risk[level] ?? 0;
				if (miles <= 0) {
					return null;
				}
				return (
					<div
						key={level}
						style={{
							width: `${(miles / total) * 100}%`,
							backgroundColor: RISK_COLORS[level],
						}}
						title={`${RISK_LABELS[level]}: ${Math.round(miles)} mi`}
					/>
				);
			})}
		</div>
	);
}

export default function RouteList({
	routes,
	selectedRouteId,
	onSelect,
}: RouteListProps) {
	return (
		<div className="space-y-2">
			<div className="flex items-center justify-between">
				<h2 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
					Route options
				</h2>
				<span className="text-muted-foreground text-xs">
					{routes.length} options
				</span>
			</div>

			{routes.map((route) => {
				const isSelected = route.id === selectedRouteId;
				return (
					<button
						key={route.id}
						type="button"
						onClick={() => onSelect(route.id)}
						aria-pressed={isSelected}
						className={cn(
							"hover:bg-muted/60 w-full space-y-1.5 border p-2 text-left transition-colors",
							isSelected
								? "border-primary ring-primary/30 ring-1"
								: "border-border",
						)}
					>
						<div className="flex items-center justify-between gap-2">
							<span className="flex items-center gap-1.5 text-sm font-medium">
								{route.label}
								{isSelected ? (
									<CheckCircle2
										className="size-3.5 text-emerald-600"
										aria-label="Selected route"
									/>
								) : null}
							</span>
							<div className="flex flex-wrap items-center justify-end gap-1">
								{route.recommended ? (
									<span className="border px-1 text-[10px] text-emerald-600 uppercase">
										Recommended
									</span>
								) : null}
								{route.tags.map((tag) => (
									<span
										key={tag}
										className="text-muted-foreground border px-1 text-[10px] uppercase"
									>
										{tag}
									</span>
								))}
							</div>
						</div>

						<div className="grid grid-cols-3 gap-1 text-xs">
							<div>
								<div className="text-muted-foreground">Distance</div>
								<div className="font-medium">
									{formatMiles(route.distance_miles)}
								</div>
							</div>
							<div>
								<div className="text-muted-foreground">Drive time</div>
								<div className="font-medium">
									{formatDuration(route.duration_hours)}
								</div>
							</div>
							<div>
								<div className="text-muted-foreground">Arrival</div>
								<div className="font-medium">
									{formatLocalDateTime(route.eta)}
								</div>
							</div>
						</div>

						<RiskBar summary={route.summary} />

						<div className="flex flex-wrap items-center gap-1.5 text-xs">
							<span className="text-muted-foreground">worst risk:</span>
							<RiskBadge level={route.summary.worst_risk} />
							{route.summary.escalated_checkpoints > 0 ? (
								<span className="bg-red-900/25 px-1.5 py-0.5 text-[10px] font-medium text-red-800 dark:text-red-200">
									load rule ×{route.summary.escalated_checkpoints}
								</span>
							) : null}
						</div>

						<div className="text-muted-foreground flex flex-wrap gap-x-2 gap-y-0.5 text-[11px]">
							{RISK_BAR_ORDER.map((level) => {
								const miles = route.summary.miles_by_risk[level] ?? 0;
								if (miles <= 0) {
									return null;
								}
								return (
									<span key={level} className="inline-flex items-center gap-1">
										<span
											className="size-1.5 rounded-full"
											style={{ backgroundColor: RISK_COLORS[level] }}
										/>
										{Math.round(miles).toLocaleString("en-US")} mi{" "}
										{RISK_LABELS[level].toLowerCase()}
									</span>
								);
							})}
						</div>

						<div className="text-muted-foreground flex flex-wrap gap-x-2 gap-y-0.5 text-[11px]">
							<span>
								max wind{" "}
								{formatMeasurement(route.summary.max_wind_mph, 0, " mph")}
							</span>
							<span>
								· rain{" "}
								{formatMeasurement(route.summary.max_rain_in_hr, 2, " in/hr")}
							</span>
							<span>
								· snow{" "}
								{formatMeasurement(route.summary.max_snow_in_hr, 2, " in/hr")}
							</span>
							<span>
								· avg risk {route.summary.average_risk_score.toFixed(2)}
							</span>
						</div>
					</button>
				);
			})}
		</div>
	);
}
