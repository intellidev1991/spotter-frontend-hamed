"use client";

import { Input } from "@spotter-frontend-hamed/ui/components/input";
import { Label } from "@spotter-frontend-hamed/ui/components/label";
import { cn } from "@spotter-frontend-hamed/ui/lib/utils";
import { Loader2, MapPin, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useGeocodeQuery } from "@/lib/api/queries";
import type { GeoPoint, Place } from "@/lib/api/types";

interface LocationInputProps {
	id: string;
	label: string;
	placeholder: string;
	value: GeoPoint | null;
	onChange: (point: GeoPoint | null) => void;
}

/**
 * Location search box backed by `GET /api/geocode`.
 *
 * The text lives in local state so it can be edited freely: the stored value
 * only overwrites the text when it changes *externally* (preset trip or a
 * different suggestion). Previously every keystroke was reverted by the sync
 * effect, which is why the field could not be edited/cleared.
 *
 * Supports mouse selection, `ArrowUp`/`ArrowDown` + `Enter`, `Escape`, and a
 * clear (✕) button that empties both the text and the selected point.
 */
export default function LocationInput({
	id,
	label,
	placeholder,
	value,
	onChange,
}: LocationInputProps) {
	const [query, setQuery] = useState(value?.label ?? "");
	const [touched, setTouched] = useState(false);
	const [open, setOpen] = useState(false);
	const [highlighted, setHighlighted] = useState(0);
	const containerRef = useRef<HTMLDivElement | null>(null);
	const inputRef = useRef<HTMLInputElement | null>(null);
	// Last label received from props; distinguishes an external value change
	// from the user typing.
	const syncedLabelRef = useRef(value?.label ?? "");

	const { data, isFetching } = useGeocodeQuery(touched ? query : "");
	const results = data?.results ?? [];
	const showResults = open && touched && results.length > 0;
	const hasText = query.length > 0;
	// Clamp instead of resetting in an effect: results can shrink between
	// keystrokes and the highlighted index must stay valid.
	const activeIndex = Math.min(highlighted, Math.max(results.length - 1, 0));

	useEffect(() => {
		const nextLabel = value?.label ?? "";
		if (nextLabel === syncedLabelRef.current) {
			return;
		}
		syncedLabelRef.current = nextLabel;
		setQuery(nextLabel);
		setTouched(false);
		setOpen(false);
		setHighlighted(0);
	}, [value?.label]);

	useEffect(() => {
		setHighlighted(0);
	}, [data]);

	useEffect(() => {
		if (!open) {
			return;
		}
		const handlePointerDown = (event: MouseEvent) => {
			if (!containerRef.current?.contains(event.target as Node)) {
				setOpen(false);
			}
		};
		document.addEventListener("mousedown", handlePointerDown);
		return () => document.removeEventListener("mousedown", handlePointerDown);
	}, [open]);

	const commit = (place: Place) => {
		syncedLabelRef.current = place.label;
		onChange({ lat: place.lat, lon: place.lon, label: place.label });
		setQuery(place.label);
		setTouched(false);
		setOpen(false);
		setHighlighted(0);
	};

	const clear = () => {
		syncedLabelRef.current = "";
		onChange(null);
		setQuery("");
		setTouched(false);
		setOpen(false);
		setHighlighted(0);
		inputRef.current?.focus();
	};

	const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
		if (event.key === "Escape") {
			setOpen(false);
			return;
		}
		if (event.key === "ArrowDown" && showResults) {
			event.preventDefault();
			setHighlighted(Math.min(activeIndex + 1, results.length - 1));
			return;
		}
		if (event.key === "ArrowUp" && showResults) {
			event.preventDefault();
			setHighlighted(Math.max(activeIndex - 1, 0));
			return;
		}
		if (event.key === "Enter" && showResults) {
			const place = results[activeIndex];
			if (place) {
				event.preventDefault();
				commit(place);
			}
		}
	};

	return (
		<div ref={containerRef} className="relative space-y-1.5">
			<Label htmlFor={id} className="text-muted-foreground">
				{label}
			</Label>
			<div className="relative">
				<MapPin className="text-muted-foreground pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2" />
				<Input
					ref={inputRef}
					id={id}
					value={query}
					placeholder={placeholder}
					autoComplete="off"
					aria-expanded={showResults}
					className={cn("pl-7", hasText ? "pr-14" : "pr-7")}
					onChange={(event) => {
						const next = event.target.value;
						setQuery(next);
						setTouched(true);
						setOpen(true);
						setHighlighted(0);
						// Any edit invalidates the previously selected point so the
						// coordinates always match the visible text.
						if (value !== null) {
							syncedLabelRef.current = "";
							onChange(null);
						}
					}}
					onKeyDown={handleKeyDown}
					onFocus={() => {
						if (results.length > 0) {
							setOpen(true);
						}
					}}
				/>
				{isFetching ? (
					<Loader2
						className={cn(
							"text-muted-foreground absolute top-1/2 size-3.5 -translate-y-1/2 animate-spin",
							hasText ? "right-8" : "right-2",
						)}
					/>
				) : null}
				{hasText ? (
					<button
						type="button"
						onClick={clear}
						aria-label={`Clear ${label.toLowerCase()}`}
						title={`Clear ${label.toLowerCase()}`}
						className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring/50 absolute top-1/2 right-1.5 -translate-y-1/2 rounded-none p-1 transition-colors focus-visible:ring-1 focus-visible:outline-hidden"
					>
						<X className="size-3" />
					</button>
				) : null}
			</div>

			{showResults ? (
				<ul
					aria-label={`${label} suggestions`}
					className="bg-popover text-popover-foreground absolute z-50 mt-1 max-h-56 w-full overflow-auto border shadow-lg"
				>
					{results.map((place, index) => (
						<li key={`${place.label}:${place.lat}:${place.lon}`}>
							<button
								type="button"
								className={cn(
									"flex w-full flex-col items-start gap-0.5 px-2 py-1.5 text-left text-xs",
									index === activeIndex
										? "bg-accent text-accent-foreground"
										: "hover:bg-accent/60",
								)}
								onMouseEnter={() => setHighlighted(index)}
								onMouseDown={(event) => {
									// Keep focus in the input so the click is not lost to blur.
									event.preventDefault();
								}}
								onClick={() => commit(place)}
							>
								<span className="font-medium">{place.name}</span>
								<span className="text-muted-foreground">{place.label}</span>
							</button>
						</li>
					))}
				</ul>
			) : null}
		</div>
	);
}
