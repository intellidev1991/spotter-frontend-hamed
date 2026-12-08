"use client";

import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@spotter-frontend-hamed/ui/components/table";
import RiskBadge from "@/components/feedback/risk-badge";
import type { RouteOption } from "@/lib/api/types";
import {
	formatLocalDateTime,
	formatMeasurement,
	weatherCodeLabel,
} from "@/lib/format";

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

			{/*
			 * The table container is the scroll container so the sticky header
			 * (position: sticky) has a real vertical scroller to stick to. Using
			 * the ScrollArea wrapper here would leave the header scrolling away.
			 */}
			<div className="min-h-0 flex-1">
				<Table containerClassName="h-full w-full overflow-auto overscroll-contain">
					<TableHeader className="bg-background sticky top-0 z-10">
						<TableRow className="hover:bg-transparent">
							<TableHead className="bg-background w-14">Mile</TableHead>
							<TableHead className="bg-background w-32">ETA</TableHead>
							<TableHead className="bg-background w-20">Wind</TableHead>
							<TableHead className="bg-background w-24">Wind risk</TableHead>
							<TableHead className="bg-background w-24">Rain</TableHead>
							<TableHead className="bg-background w-24">Snow</TableHead>
							<TableHead className="bg-background w-24">Risk</TableHead>
							<TableHead className="bg-background">Conditions</TableHead>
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
			</div>
		</div>
	);
}
