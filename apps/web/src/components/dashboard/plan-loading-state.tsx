import { Skeleton } from "@spotter-frontend-hamed/ui/components/skeleton";

/** Skeleton placeholders while the first plan request is running. */
export default function PlanLoadingState() {
	return (
		<div aria-live="polite" aria-busy="true" className="space-y-2">
			<span className="sr-only">Planning routes…</span>
			<Skeleton className="h-24 w-full" />
			<Skeleton className="h-24 w-full" />
			<Skeleton className="h-16 w-full" />
		</div>
	);
}
