"use client";

import { Button } from "@spotter-frontend-hamed/ui/components/button";
import { Label } from "@spotter-frontend-hamed/ui/components/label";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@spotter-frontend-hamed/ui/components/popover";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from "@spotter-frontend-hamed/ui/components/select";
import { cn } from "@spotter-frontend-hamed/ui/lib/utils";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { formatDepartureLabel, toDateTimeLocalValue } from "@/lib/format";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const HOURS = Array.from({ length: 24 }, (_, index) => index);
const MINUTE_OPTIONS = [0, 15, 30, 45];

function startOfDay(date: Date): Date {
	return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseValue(value: string): Date {
	const parsed = new Date(value);
	if (!Number.isNaN(parsed.getTime())) {
		return parsed;
	}
	const fallback = new Date();
	fallback.setMinutes(0, 0, 0);
	fallback.setHours(fallback.getHours() + 1);
	return fallback;
}

function nearestQuarterHour(minutes: number): number {
	const rounded = Math.round(minutes / 15) * 15;
	return rounded >= 60 ? 45 : rounded;
}

/** Six/seven week grid of days for the visible month (null = empty cell). */
function monthGrid(month: Date): (Date | null)[] {
	const year = month.getFullYear();
	const monthIndex = month.getMonth();
	const leading = new Date(year, monthIndex, 1).getDay();
	const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
	const cells: (Date | null)[] = Array.from({ length: leading }, () => null);
	for (let day = 1; day <= daysInMonth; day += 1) {
		cells.push(new Date(year, monthIndex, day));
	}
	while (cells.length % 7 !== 0) {
		cells.push(null);
	}
	return cells;
}

function sameDay(a: Date, b: Date): boolean {
	return (
		a.getFullYear() === b.getFullYear() &&
		a.getMonth() === b.getMonth() &&
		a.getDate() === b.getDate()
	);
}

interface DeparturePickerProps {
	id: string;
	/** `datetime-local` string, e.g. `2026-12-09T18:00`. */
	value: string;
	onChange: (value: string) => void;
}

/**
 * Departure date/time picker.
 *
 * Replaces `<input type="datetime-local">`: the native picker has no confirm
 * action on Chrome/macOS, so the popup could only be dismissed by clicking
 * outside. This popup always offers explicit **Cancel** and **Set departure**
 * buttons, keeps a draft until confirmed, and disables past dates.
 */
export default function DeparturePicker({
	id,
	value,
	onChange,
}: DeparturePickerProps) {
	const [open, setOpen] = useState(false);
	const initial = useMemo(() => parseValue(value), [value]);
	const [draftDate, setDraftDate] = useState<Date>(() => startOfDay(initial));
	const [hour, setHour] = useState<number>(() => initial.getHours());
	const [minute, setMinute] = useState<number>(() =>
		nearestQuarterHour(initial.getMinutes()),
	);
	const [visibleMonth, setVisibleMonth] = useState<Date>(() =>
		startOfDay(initial),
	);
	const today = useMemo(() => startOfDay(new Date()), []);
	const cells = useMemo(() => monthGrid(visibleMonth), [visibleMonth]);
	const departureLabel = formatDepartureLabel(value);

	// Re-seed the draft every time the popover opens so Cancel discards edits.
	useEffect(() => {
		if (!open) {
			return;
		}
		const current = parseValue(value);
		setDraftDate(startOfDay(current));
		setHour(current.getHours());
		setMinute(nearestQuarterHour(current.getMinutes()));
		setVisibleMonth(startOfDay(current));
	}, [open, value]);

	const shiftMonth = (delta: number) => {
		setVisibleMonth(
			(current) =>
				new Date(current.getFullYear(), current.getMonth() + delta, 1),
		);
	};

	const apply = () => {
		const next = new Date(draftDate);
		next.setHours(hour, minute, 0, 0);
		onChange(toDateTimeLocalValue(next));
		setOpen(false);
	};

	const setToNextHour = () => {
		const next = new Date();
		next.setMinutes(0, 0, 0);
		next.setHours(next.getHours() + 1);
		setDraftDate(startOfDay(next));
		setHour(next.getHours());
		setMinute(0);
		setVisibleMonth(startOfDay(next));
	};

	return (
		<div className="space-y-1.5">
			<Label htmlFor={id} className="text-muted-foreground">
				Departure
			</Label>
			<Popover open={open} onOpenChange={setOpen}>
				<PopoverTrigger
					render={
						<Button
							id={id}
							type="button"
							variant="outline"
							className="w-full justify-start gap-2 font-normal"
							aria-label={`Departure: ${departureLabel}`}
						/>
					}
				>
					<CalendarDays className="text-muted-foreground size-3.5" />
					<span className="truncate">{departureLabel}</span>
				</PopoverTrigger>

				<PopoverContent
					align="start"
					className="w-72"
					aria-label="Choose departure date and time"
				>
					<div className="flex items-center justify-between">
						<Button
							type="button"
							size="icon-xs"
							variant="ghost"
							aria-label="Previous month"
							onClick={() => shiftMonth(-1)}
						>
							<ChevronLeft />
						</Button>
						<span className="text-xs font-medium">
							{visibleMonth.toLocaleDateString(undefined, {
								month: "long",
								year: "numeric",
							})}
						</span>
						<Button
							type="button"
							size="icon-xs"
							variant="ghost"
							aria-label="Next month"
							onClick={() => shiftMonth(1)}
						>
							<ChevronRight />
						</Button>
					</div>

					<div className="text-muted-foreground grid grid-cols-7 gap-0.5 text-center text-[10px]">
						{WEEKDAYS.map((weekday) => (
							<span key={weekday} className="py-1">
								{weekday}
							</span>
						))}
					</div>

					<div className="grid grid-cols-7 gap-0.5">
						{cells.map((cell, index) => {
							if (!cell) {
								// biome-ignore lint/suspicious/noArrayIndexKey: empty calendar slots are positional
								return <span key={`empty-${index}`} aria-hidden="true" />;
							}
							const selected = sameDay(cell, draftDate);
							const isToday = sameDay(cell, today);
							const isPast = cell.getTime() < today.getTime();
							return (
								<Button
									key={cell.toISOString()}
									type="button"
									size="icon-xs"
									variant={selected ? "default" : "ghost"}
									className={cn(
										"w-full tabular-nums",
										!selected && isToday && "ring-border ring-1",
									)}
									disabled={isPast}
									aria-pressed={selected}
									aria-label={cell.toLocaleDateString(undefined, {
										weekday: "long",
										month: "long",
										day: "numeric",
									})}
									onClick={() => setDraftDate(cell)}
								>
									{cell.getDate()}
								</Button>
							);
						})}
					</div>

					<div className="grid grid-cols-2 gap-2">
						<div className="space-y-1">
							<Label
								htmlFor={`${id}-hour`}
								className="text-muted-foreground text-[10px]"
							>
								Hour
							</Label>
							<Select
								value={String(hour)}
								onValueChange={(next) => {
									if (next !== null) {
										setHour(Number(next));
									}
								}}
							>
								<SelectTrigger id={`${id}-hour`} className="w-full">
									<span className="flex-1 text-left">
										{String(hour).padStart(2, "0")}
									</span>
								</SelectTrigger>
								<SelectContent>
									{HOURS.map((option) => (
										<SelectItem key={option} value={String(option)}>
											{String(option).padStart(2, "0")}:00
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						<div className="space-y-1">
							<Label
								htmlFor={`${id}-minute`}
								className="text-muted-foreground text-[10px]"
							>
								Minute
							</Label>
							<Select
								value={String(minute)}
								onValueChange={(next) => {
									if (next !== null) {
										setMinute(Number(next));
									}
								}}
							>
								<SelectTrigger id={`${id}-minute`} className="w-full">
									<span className="flex-1 text-left">
										{String(minute).padStart(2, "0")}
									</span>
								</SelectTrigger>
								<SelectContent>
									{MINUTE_OPTIONS.map((option) => (
										<SelectItem key={option} value={String(option)}>
											{String(option).padStart(2, "0")}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>

					<div className="flex items-center justify-between gap-2 pt-1">
						<Button
							type="button"
							size="xs"
							variant="ghost"
							onClick={setToNextHour}
						>
							Next hour
						</Button>
						<div className="flex items-center gap-1">
							<Button
								type="button"
								size="sm"
								variant="ghost"
								onClick={() => setOpen(false)}
							>
								Cancel
							</Button>
							<Button type="button" size="sm" onClick={apply}>
								Set departure
							</Button>
						</div>
					</div>
				</PopoverContent>
			</Popover>
		</div>
	);
}
