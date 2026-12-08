"use client";

import { ScrollArea } from "@spotter-frontend-hamed/ui/components/scroll-area";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@spotter-frontend-hamed/ui/components/table";

import type { RouteOption } from "@/lib/api/types";
import {
	formatLocalDateTime,
	formatMeasurement,
	weatherCodeLabel,
} from "@/lib/format";

import RiskBadge from "./risk-badge";

const MAX_ROWS = 200;

interface CheckpointTableProps {
	route: RouteOption | null;
}

export default function CheckpointTable({ route }: CheckpointTableProps) {
	if (!route) {
		return (
			<div className="text-muted-foreground flex h-full items-center justify-center p-4 text-xs">
				Plan a trip to inspect checkpoints, ETAs and risk levels.
			</div>
		);
	}

	const rows = route.checkpoints.slice(0, MAX_ROWS);

	return (
		<div className="flex h-full min-h-0 flex-col">
			<div className="flex items-center justify-between gap-2 border-b px-3 py-1.5">
				<h2 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
					Checkpoints · {route.label}
				</h2>
				<span className="text-muted-foreground text-xs">
					{route.checkpoints.length} sampled
					{route.checkpoints.length > MAX_ROWS
						? ` · showing first ${MAX_ROWS}`
						: ""}
				</span>
			</div>

			<ScrollArea className="min-h-0 flex-1">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead className="w-14">Mile</TableHead>
							<TableHead className="w-32">ETA</TableHead>
							<TableHead className="w-20">Wind</TableHead>
							<TableHead className="w-24">Wind risk</TableHead>
							<TableHead className="w-24">Rain</TableHead>
							<TableHead className="w-24">Snow</TableHead>
							<TableHead className="w-24">Risk</TableHead>
							<TableHead>Conditions</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{rows.map((checkpoint) => (
							<TableRow key={`${checkpoint.mile}`}>
								<TableCell className="tabular-nums">
									{Math.round(checkpoint.mile)}
								</TableCell>
								<TableCell>{formatLocalDateTime(checkpoint.eta)}</TableCell>
								<TableCell className="tabular-nums">
									{formatMeasurement(checkpoint.wind_mph, 0, " mph")}
								</TableCell>
								<TableCell>
									<RiskBadge level={checkpoint.wind_risk} />
								</TableCell>
								<TableCell className="tabular-nums">
									{formatMeasurement(checkpoint.rain_in_hr, 2, " in/hr")}
								</TableCell>
								<TableCell className="tabular-nums">
									{formatMeasurement(checkpoint.snow_in_hr, 2, " in/hr")}
								</TableCell>
								<TableCell>
									<RiskBadge level={checkpoint.risk} />
								</TableCell>
								<TableCell className="text-muted-foreground max-w-[320px] truncate">
									{checkpoint.hazards.length > 0
										? checkpoint.hazards.join(" · ")
										: weatherCodeLabel(checkpoint.weather_code)}
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</ScrollArea>
		</div>
	);
}
