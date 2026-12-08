"use client";

import { cn } from "@spotter-frontend-hamed/ui/lib/utils";
import { useEffect, useState } from "react";

interface ScrollIndicatorProps {
	/** The scroll container to track (the element with `overflow-y-auto`). */
	targetRef: React.RefObject<HTMLElement | null>;
	className?: string;
}

interface ThumbState {
	visible: boolean;
	top: number;
	height: number;
}

const TRACK_INSET = 8;
const MIN_THUMB_HEIGHT = 28;

/**
 * Slim custom scrollbar for the trip sidebar.
 *
 * macOS renders overlay scrollbars that fade out, so a styled
 * `::-webkit-scrollbar` is not always visible. This draws a 3px thumb on the
 * sidebar edge whenever the column overflows, making it obvious that trip
 * details and route options can be scrolled.
 */
export default function ScrollIndicator({
	targetRef,
	className,
}: ScrollIndicatorProps) {
	const [thumb, setThumb] = useState<ThumbState>({
		visible: false,
		top: TRACK_INSET,
		height: 0,
	});

	useEffect(() => {
		const node = targetRef.current;
		if (!node) {
			return;
		}

		const update = () => {
			const scrollable = node.scrollHeight - node.clientHeight;
			if (scrollable <= 8) {
				setThumb((current) =>
					current.visible
						? { visible: false, top: TRACK_INSET, height: 0 }
						: current,
				);
				return;
			}

			const track = Math.max(node.clientHeight - TRACK_INSET * 2, 1);
			const height = Math.max(
				MIN_THUMB_HEIGHT,
				(node.clientHeight / node.scrollHeight) * track,
			);
			const progress = Math.min(Math.max(node.scrollTop / scrollable, 0), 1);
			setThumb({
				visible: true,
				top: TRACK_INSET + progress * Math.max(track - height, 0),
				height,
			});
		};

		update();
		node.addEventListener("scroll", update, { passive: true });
		const observer = new ResizeObserver(update);
		observer.observe(node);
		// The column height is fixed by the layout, so watch the content wrapper
		// as well: it grows when a plan arrives and the thumb must keep up.
		const content = node.firstElementChild;
		if (content) {
			observer.observe(content);
		}

		return () => {
			node.removeEventListener("scroll", update);
			observer.disconnect();
		};
	}, [targetRef]);

	return (
		<div
			aria-hidden="true"
			data-slot="scroll-indicator"
			className={cn(
				"pointer-events-none absolute top-0 right-0 bottom-0 w-2 transition-opacity duration-200",
				thumb.visible ? "opacity-100" : "opacity-0",
				className,
			)}
		>
			<div
				data-slot="scroll-indicator-thumb"
				className="bg-foreground/25 absolute right-0.5 w-[3px] rounded-full"
				style={{ top: thumb.top, height: thumb.height }}
			/>
		</div>
	);
}
