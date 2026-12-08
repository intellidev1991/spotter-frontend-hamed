/**
 * API configuration.
 *
 * `NEXT_PUBLIC_API_BASE_URL` is declared in `.env.schema` (production default
 * points at the deployed Django API) and overridden in `apps/web/.env` for
 * local development.
 */
const FALLBACK_BASE_URL = "http://127.0.0.1:8000";

export const API_BASE_URL = (
	process.env.NEXT_PUBLIC_API_BASE_URL ?? FALLBACK_BASE_URL
).replace(/\/+$/, "");
