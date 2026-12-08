import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { GeoPoint, PlanInput, SampleInterval } from "../api/types";

export interface TripState {
	origin: GeoPoint | null;
	destination: GeoPoint | null;
	/** `datetime-local` value in the browser's timezone. */
	departure: string;
	loadLbs: number;
	sampleInterval: SampleInterval;
	/** The exact request that produced the plan currently on screen. */
	activeRequest: PlanInput | null;
}

const initialState: TripState = {
	origin: null,
	destination: null,
	departure: "",
	loadLbs: 36_000,
	sampleInterval: 25,
	activeRequest: null,
};

const tripSlice = createSlice({
	name: "trip",
	initialState,
	reducers: {
		setOrigin(state, action: PayloadAction<GeoPoint | null>) {
			state.origin = action.payload;
		},
		setDestination(state, action: PayloadAction<GeoPoint | null>) {
			state.destination = action.payload;
		},
		setDeparture(state, action: PayloadAction<string>) {
			state.departure = action.payload;
		},
		setLoadLbs(state, action: PayloadAction<number>) {
			state.loadLbs = Number.isFinite(action.payload) ? action.payload : 0;
		},
		setSampleInterval(state, action: PayloadAction<SampleInterval>) {
			state.sampleInterval = action.payload;
		},
		setActiveRequest(state, action: PayloadAction<PlanInput | null>) {
			state.activeRequest = action.payload;
		},
	},
});

export const {
	setOrigin,
	setDestination,
	setDeparture,
	setLoadLbs,
	setSampleInterval,
	setActiveRequest,
} = tripSlice.actions;

export default tripSlice.reducer;
