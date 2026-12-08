import type { RiskLevel } from "./api/types";

export const RISK_LEVELS: readonly RiskLevel[] = [
	"none",
	"low",
	"moderate",
	"high",
	"severe",
	"no_travel",
];

/** Numeric severity of each level (matches the backend score). */
export const RISK_SCORES: Record<RiskLevel, number> = {
	none: 0,
	low: 1,
	moderate: 2,
	high: 3,
	severe: 4,
	no_travel: 5,
};

export const RISK_LABELS: Record<RiskLevel, string> = {
	none: "No data",
	low: "Low",
	moderate: "Moderate",
	high: "High",
	severe: "Severe",
	no_travel: "No travel",
};

/** Single source of truth for risk colours (badges, bars, heatmap canvas). */
export const RISK_COLORS: Record<RiskLevel, string> = {
	none: "#94a3b8",
	low: "#22c55e",
	moderate: "#eab308",
	high: "#f97316",
	severe: "#dc2626",
	no_travel: "#7f1d1d",
};

export const RISK_BADGE_CLASSES: Record<RiskLevel, string> = {
	none: "bg-muted text-muted-foreground",
	low: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
	moderate: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
	high: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
	severe: "bg-red-500/15 text-red-700 dark:text-red-300",
	no_travel: "bg-red-900/25 text-red-800 dark:text-red-200",
};

/** Risk levels used for the mileage breakdown bar, ordered by severity. */
export const RISK_BAR_ORDER: readonly RiskLevel[] = [
	"low",
	"moderate",
	"high",
	"severe",
	"no_travel",
];

export function riskLevelFromScore(score: number): RiskLevel {
	if (!Number.isFinite(score)) {
		return "none";
	}
	const index = Math.max(
		0,
		Math.min(Math.round(score), RISK_LEVELS.length - 1),
	);
	return RISK_LEVELS[index] ?? "none";
}

export function isRiskLevel(value: string): value is RiskLevel {
	return (RISK_LEVELS as readonly string[]).includes(value);
}
