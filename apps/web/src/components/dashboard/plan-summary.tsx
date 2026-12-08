import type { SampleInterval } from "@/lib/api/types";
import { formatLoad } from "@/lib/format";

interface PlanSummaryProps {
	originLabel: string;
	destinationLabel: string;
	loadLbs: number;
	sampleInterval: SampleInterval;
}

/** One-line recap of the request that produced the plan on screen. */
export default function PlanSummary({
	originLabel,
	destinationLabel,
	loadLbs,
	sampleInterval,
}: PlanSummaryProps) {
	return (
		<p className="text-muted-foreground text-xs">
			{originLabel} → {destinationLabel} · {formatLoad(loadLbs)} · sampled every{" "}
			{sampleInterval} mi
		</p>
	);
}
