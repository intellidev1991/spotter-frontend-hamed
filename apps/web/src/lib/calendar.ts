/**
 * Pure date helpers for the departure picker.
 *
 * Kept free of React and `Intl` so they are deterministic between the server
 * and the browser (locale-aware formatting caused a hydration mismatch).
 */

export const CALENDAR_WEEKDAYS = [
	"Su",
	"Mo",
	"Tu",
	"We",
	"Th",
	"Fr",
	"Sa",
] as const;

export const CALENDAR_HOURS = Array.from({ length: 24 }, (_, index) => index);

export const CALENDAR_MINUTES = [0, 15, 30, 45] as const;

export function startOfDay(date: Date): Date {
	return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Parse a `datetime-local` string, falling back to the next full hour. */
export function parseDepartureValue(value: string): Date {
	const parsed = new Date(value);
	if (!Number.isNaN(parsed.getTime())) {
		return parsed;
	}
	const fallback = new Date();
	fallback.setMinutes(0, 0, 0);
	fallback.setHours(fallback.getHours() + 1);
	return fallback;
}

/** Round minutes down/up to the nearest selectable quarter hour. */
export function nearestQuarterHour(minutes: number): number {
	const rounded = Math.round(minutes / 15) * 15;
	return rounded >= 60 ? 45 : rounded;
}

/** Day grid for a month, padded with `null` cells so weeks align. */
export function monthGrid(month: Date): (Date | null)[] {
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

export function isSameDay(a: Date, b: Date): boolean {
	return (
		a.getFullYear() === b.getFullYear() &&
		a.getMonth() === b.getMonth() &&
		a.getDate() === b.getDate()
	);
}
