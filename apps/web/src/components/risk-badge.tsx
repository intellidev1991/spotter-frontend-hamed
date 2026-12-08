import { cn } from "@spotter-frontend-hamed/ui/lib/utils";
import type { RiskLevel } from "@/lib/api/types";
import { RISK_BADGE_CLASSES, RISK_COLORS, RISK_LABELS } from "@/lib/risk";

interface RiskBadgeProps {
	level: RiskLevel;
	className?: string;
	showDot?: boolean;
}

/** Colour coded risk pill used in cards, tables and map popups. */
export default function RiskBadge({
	level,
	className,
	showDot = true,
}: RiskBadgeProps) {
	return (
		<span
			className={cn(
				"inline-flex h-5 shrink-0 items-center gap-1 border border-transparent px-1.5 text-xs font-medium",
				RISK_BADGE_CLASSES[level],
				className,
			)}
		>
			{showDot ? (
				<span
					aria-hidden="true"
					className="size-1.5 rounded-full"
					style={{ backgroundColor: RISK_COLORS[level] }}
				/>
			) : null}
			{RISK_LABELS[level]}
		</span>
	);
}
