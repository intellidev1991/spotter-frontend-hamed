import type { SampleInterval } from "./api/types";

/** Load weight shortcuts shown under the load input (lb). */
export const TRIP_LOAD_PRESETS_LBS = [10_000, 30_000, 40_000, 55_000] as const;

/** Weather sampling intervals supported by the API. */
export const SAMPLE_INTERVAL_OPTIONS: ReadonlyArray<{
	value: SampleInterval;
	label: string;
}> = [
	{ value: 10, label: "Every 10 miles" },
	{ value: 25, label: "Every 25 miles" },
	{ value: 50, label: "Every 50 miles" },
];

export function sampleIntervalLabel(interval: SampleInterval): string {
	return (
		SAMPLE_INTERVAL_OPTIONS.find((option) => option.value === interval)
			?.label ?? `Every ${interval} miles`
	);
}
