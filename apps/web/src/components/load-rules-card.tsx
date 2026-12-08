"use client";

import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@spotter-frontend-hamed/ui/components/card";
import { cn } from "@spotter-frontend-hamed/ui/lib/utils";
import { Scale } from "lucide-react";

import type { LoadRules, RouteOption } from "@/lib/api/types";
import { formatLoad } from "@/lib/format";
import { RISK_BADGE_CLASSES, RISK_LABELS } from "@/lib/risk";

interface LoadRulesCardProps {
	loadRules: LoadRules;
	route: RouteOption | null;
}

function requirementLabel(loadRules: LoadRules, ruleId: string): string {
	if (ruleId === "wind_35_44_very_heavy_load") {
		return `Requires > ${formatLoad(loadRules.very_heavy_load_lbs)}`;
	}
	if (ruleId === "wind_45_54_heavy_load") {
		return `Requires > ${formatLoad(loadRules.heavy_load_lbs)}`;
	}
	return "Applies to every load";
}

/**
 * Makes the truck load rules visible: they are evaluated at every checkpoint
 * against the measured wind, and this card reports whether the requested load
 * meets each rule and how often it escalated risk on the selected route.
 */
export default function LoadRulesCard({
	loadRules,
	route,
}: LoadRulesCardProps) {
	const hits = route?.summary.load_rule_hits ?? {};
	const escalated = route?.summary.escalated_checkpoints ?? 0;

	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center gap-2 text-sm">
					<Scale className="size-4" />
					Load rules
				</CardTitle>
			</CardHeader>
			<CardContent className="space-y-2 text-xs">
				<p className="text-muted-foreground">
					Evaluated at every checkpoint with a load of{" "}
					{formatLoad(loadRules.load_lbs)}.
					{route ? (
						escalated > 0 ? (
							<>
								{" "}
								<span className="font-medium text-red-600 dark:text-red-400">
									{escalated} checkpoint(s) escalated on {route.label}.
								</span>
							</>
						) : (
							<> No checkpoint crossed a load threshold on {route.label}.</>
						)
					) : null}
				</p>

				<ul className="space-y-1.5">
					{loadRules.rules.map((rule) => {
						const triggered = hits[rule.id] ?? 0;
						return (
							<li
								key={rule.id}
								className="flex items-start justify-between gap-2 border-t pt-1.5 first:border-t-0 first:pt-0"
							>
								<div className="space-y-0.5">
									<p
										className={cn(
											"font-medium",
											rule.load_condition_met ? "" : "text-muted-foreground",
										)}
									>
										{rule.description}
									</p>
									<p className="text-muted-foreground text-[10px]">
										{rule.load_condition_met
											? `Load ${formatLoad(loadRules.load_lbs)} meets this rule`
											: requirementLabel(loadRules, rule.id)}
									</p>
								</div>
								<span
									className={cn(
										"shrink-0 px-1.5 py-0.5 text-[10px] font-medium",
										triggered > 0
											? RISK_BADGE_CLASSES[rule.result]
											: "bg-muted text-muted-foreground",
									)}
								>
									{triggered > 0
										? `${RISK_LABELS[rule.result]} ×${triggered}`
										: rule.load_condition_met
											? "applies"
											: "load too light"}
								</span>
							</li>
						);
					})}
				</ul>
			</CardContent>
		</Card>
	);
}
