/** Types mirroring the Django API payloads (`spotter-server-hamed`). */

export type RiskLevel =
	| "none"
	| "low"
	| "moderate"
	| "high"
	| "severe"
	| "no_travel";

export type SampleInterval = 10 | 25 | 50;

export interface GeoPoint {
	lat: number;
	lon: number;
	label?: string;
}

export interface Place extends GeoPoint {
	name: string;
	label: string;
	country_code: string;
	admin1: string;
	timezone: string;
}

export interface GeocodeResponse {
	query: string;
	results: Place[];
}

export interface RiskConditions {
	wind: RiskLevel;
	rain: RiskLevel;
	snow: RiskLevel;
}

export interface Checkpoint {
	mile: number;
	lat: number;
	lon: number;
	eta: string;
	hours_from_start: number;
	wind_mph: number | null;
	gust_mph: number | null;
	rain_in_hr: number | null;
	snow_in_hr: number | null;
	temp_f: number | null;
	weather_code: number | null;
	weather_available: boolean;
	risk: RiskLevel;
	risk_score: number;
	/** Wind risk after the truck load rules are applied. */
	wind_risk: RiskLevel;
	conditions: RiskConditions;
	hazards: string[];
	/** Id of the load rule that escalated this checkpoint, if any. */
	load_rule: string | null;
}

export interface RouteSummary {
	miles_by_risk: Record<RiskLevel, number>;
	severe_miles: number;
	high_miles: number;
	no_travel_miles: number;
	worst_risk: RiskLevel;
	average_risk_score: number;
	max_wind_mph: number;
	max_rain_in_hr: number;
	max_snow_in_hr: number;
	/** How many checkpoints each load rule escalated. */
	load_rule_hits: Record<string, number>;
	escalated_checkpoints: number;
	checkpoint_count: number;
	distance_miles: number;
	duration_hours: number;
}

export interface LoadRule {
	id: string;
	description: string;
	result: RiskLevel;
	/** Whether the requested load satisfies this rule's load condition. */
	load_condition_met: boolean;
}

export interface LoadRules {
	load_lbs: number;
	heavy_load_lbs: number;
	very_heavy_load_lbs: number;
	rules: LoadRule[];
}

export interface RouteOption {
	id: string;
	label: string;
	strategy: string;
	distance_miles: number;
	duration_hours: number;
	eta: string;
	geometry: [number, number][];
	checkpoints: Checkpoint[];
	summary: RouteSummary;
	tags: string[];
	via: GeoPoint | null;
	recommended: boolean;
}

export interface Recommendation {
	route_id: string;
	ranked_route_ids: string[];
	reasoning: string;
	criteria: string[];
	score: {
		severe_or_worse_miles: number;
		high_miles: number;
		average_risk_score: number;
		duration_hours: number;
	};
}

export interface PlanInput {
	origin: GeoPoint;
	destination: GeoPoint;
	departure: string;
	load_lbs: number;
	sample_interval_miles: SampleInterval;
}

export interface PlanResponse {
	request: {
		origin: GeoPoint;
		destination: GeoPoint;
		departure: string;
		load_lbs: number;
		sample_interval_miles: SampleInterval;
	};
	routes: RouteOption[];
	recommended_route_id: string;
	recommendation: Recommendation;
	load_rules: LoadRules;
	warnings: string[];
	attribution: Record<string, string>;
	generated_at: string;
}

export interface HeatCell {
	mile: number;
	lat: number;
	lon: number;
	offset_miles: number;
	risk: number[];
	wind_mph: number[];
	rain_in_hr: number[];
	snow_in_hr: number[];
	weather_available: boolean;
}

export interface HeatmapResponse {
	start: string;
	hours: number;
	step_miles: number;
	lateral_offsets_miles: number[];
	cells: HeatCell[];
	legend: { level: RiskLevel; label: string; score: number }[];
	warnings: string[];
	attribution: string;
	generated_at: string;
}

export interface HeatmapInput {
	route_id: string;
	geometry: [number, number][];
	departure: string;
	load_lbs: number;
	hours?: number;
	corridor_step_miles?: number;
	lateral_offsets_miles?: number[];
}

export interface ApiErrorBody {
	error: {
		code: string;
		message: string;
		field?: string;
		provider?: string;
	};
}
