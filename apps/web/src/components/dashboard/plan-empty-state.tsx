/** Placeholder shown in the sidebar before the first plan exists. */
export default function PlanEmptyState() {
	return (
		<div className="text-muted-foreground space-y-1 border border-dashed p-3 text-xs">
			<p className="text-foreground font-medium">No plan yet</p>
			<p>
				Enter a trip and press “Plan safest route” to compare three options with
				checkpoint level weather risk.
			</p>
		</div>
	);
}
