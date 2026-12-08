/** Small formatting helpers shared across the dashboard components. */

const MINUTES_PER_HOUR = 60;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTHS = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec",
] as const;

function pad(value: number): string {
	return value.toString().padStart(2, "0");
}

export function formatMiles(miles: number): string {
	return `${Math.round(miles).toLocaleString("en-US")} mi`;
}

export function formatDuration(hours: number): string {
	const totalMinutes = Math.max(0, Math.round(hours * MINUTES_PER_HOUR));
	const wholeHours = Math.floor(totalMinutes / MINUTES_PER_HOUR);
	const minutes = totalMinutes % MINUTES_PER_HOUR;
	return `${wholeHours}h ${pad(minutes)}m`;
}

export function formatLoad(lbs: number): string {
	return `${Math.round(lbs).toLocaleString("en-US")} lb`;
}

export function formatLocalDateTime(iso: string): string {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) {
		return iso;
	}
	return date.toLocaleString(undefined, {
		month: "short",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}

export function formatLocalTime(iso: string): string {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) {
		return iso;
	}
	return date.toLocaleTimeString(undefined, {
		hour: "2-digit",
		minute: "2-digit",
	});
}

/** Absolute timestamp for a heatmap frame, `offsetHours` after `startIso`. */
export function formatForecastHour(
	startIso: string,
	offsetHours: number,
): string {
	const date = new Date(startIso);
	if (Number.isNaN(date.getTime())) {
		return `+${offsetHours}h`;
	}
	date.setHours(date.getHours() + offsetHours);
	return date.toLocaleString(undefined, {
		weekday: "short",
		hour: "2-digit",
		minute: "2-digit",
	});
}

export function toDateTimeLocalValue(date: Date): string {
	return [
		`${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
		`${pad(date.getHours())}:${pad(date.getMinutes())}`,
	].join("T");
}

/** Default departure: the next full hour. */
export function nextHourValue(): string {
	const date = new Date();
	date.setMinutes(0, 0, 0);
	date.setHours(date.getHours() + 1);
	return toDateTimeLocalValue(date);
}

export function localValueToIso(localValue: string): string {
	const date = new Date(localValue);
	return Number.isNaN(date.getTime())
		? new Date().toISOString()
		: date.toISOString();
}

export function formatMeasurement(
	value: number | null | undefined,
	digits: number,
	unit = "",
): string {
	if (value === null || value === undefined || Number.isNaN(value)) {
		return "—";
	}
	return `${value.toFixed(digits)}${unit}`;
}

/** Weather code -> short label (WMO codes returned by Open-Meteo). */
export function weatherCodeLabel(code: number | null | undefined): string {
	if (code === null || code === undefined) {
		return "No data";
	}
	if (code === 0) return "Clear";
	if (code <= 2) return "Mostly clear";
	if (code === 3) return "Overcast";
	if (code <= 48) return "Fog";
	if (code <= 57) return "Drizzle";
	if (code <= 67) return "Rain";
	if (code <= 77) return "Snow";
	if (code <= 82) return "Showers";
	if (code <= 86) return "Snow showers";
	return "Thunderstorm";
}

/**
 * Format a `datetime-local` value without `Intl`, so the server and the browser
 * render the exact same string (locale-aware formatting caused a hydration
 * mismatch on the departure button).
 */
export function formatDepartureLabel(localValue: string): string {
	const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(localValue);
	if (!match) {
		return "Select departure…";
	}
	const [, year, month, day, hour, minute] = match;
	if (!year || !month || !day || !hour || !minute) {
		return "Select departure…";
	}
	const date = new Date(Number(year), Number(month) - 1, Number(day));
	const weekday = WEEKDAYS[date.getDay()] ?? "";
	const monthLabel = MONTHS[Number(month) - 1] ?? "";
	const hour24 = Number(hour);
	const suffix = hour24 >= 12 ? "PM" : "AM";
	const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
	return `${weekday}, ${monthLabel} ${Number(day)} · ${hour12}:${minute} ${suffix}`;
}
