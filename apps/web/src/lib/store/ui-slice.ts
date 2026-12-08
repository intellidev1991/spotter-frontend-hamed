import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface UiState {
	selectedRouteId: string | null;
	/** Index into the heatmap's hourly frames (0-48). */
	heatmapHour: number;
	isPlaying: boolean;
	showHeatmap: boolean;
}

const initialState: UiState = {
	selectedRouteId: null,
	heatmapHour: 0,
	isPlaying: false,
	showHeatmap: true,
};

const uiSlice = createSlice({
	name: "ui",
	initialState,
	reducers: {
		selectRoute(state, action: PayloadAction<string | null>) {
			state.selectedRouteId = action.payload;
			state.heatmapHour = 0;
			state.isPlaying = false;
		},
		setHeatmapHour(state, action: PayloadAction<number>) {
			state.heatmapHour = Math.max(0, Math.round(action.payload));
		},
		setIsPlaying(state, action: PayloadAction<boolean>) {
			state.isPlaying = action.payload;
		},
		setShowHeatmap(state, action: PayloadAction<boolean>) {
			state.showHeatmap = action.payload;
		},
	},
});

export const { selectRoute, setHeatmapHour, setIsPlaying, setShowHeatmap } =
	uiSlice.actions;

export default uiSlice.reducer;
