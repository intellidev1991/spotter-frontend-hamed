import { API_BASE_URL } from "./config";
import type {
	ApiErrorBody,
	GeocodeResponse,
	HeatmapInput,
	HeatmapResponse,
	PlanInput,
	PlanResponse,
} from "./types";

/** Error raised for network failures and non-2xx API responses. */
export class RequestError extends Error {
	readonly status: number;
	readonly code: string | undefined;

	constructor(message: string, status: number, code?: string) {
		super(message);
		this.name = "RequestError";
		this.status = status;
		this.code = code;
	}
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
	let response: Response;
	try {
		response = await fetch(`${API_BASE_URL}${path}`, {
			...init,
			headers: {
				"Content-Type": "application/json",
				...(init?.headers ?? {}),
			},
		});
	} catch {
		throw new RequestError(
			`Could not reach the routing API at ${API_BASE_URL}. Is the Django server running?`,
			0,
			"network_error",
		);
	}

	const text = await response.text();
	let data: unknown = null;
	if (text) {
		try {
			data = JSON.parse(text) as unknown;
		} catch {
			data = null;
		}
	}

	if (!response.ok) {
		const body = data as ApiErrorBody | null;
		throw new RequestError(
			body?.error?.message ?? `Request failed with status ${response.status}`,
			response.status,
			body?.error?.code,
		);
	}

	return data as T;
}

export const api = {
	geocode(query: string, signal?: AbortSignal): Promise<GeocodeResponse> {
		return request<GeocodeResponse>(
			`/api/geocode?q=${encodeURIComponent(query)}&limit=5`,
			{ signal },
		);
	},

	plan(input: PlanInput): Promise<PlanResponse> {
		return request<PlanResponse>("/api/routes", {
			method: "POST",
			body: JSON.stringify(input),
		});
	},

	heatmap(input: HeatmapInput): Promise<HeatmapResponse> {
		return request<HeatmapResponse>("/api/heatmap", {
			method: "POST",
			body: JSON.stringify(input),
		});
	},
};
