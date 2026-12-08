import { configureStore } from "@reduxjs/toolkit";

import tripReducer from "./trip-slice";
import uiReducer from "./ui-slice";

/**
 * Factory (not a singleton) so every browser session -- and every SSR render --
 * gets its own store instance.
 */
export const makeStore = () =>
	configureStore({
		reducer: {
			trip: tripReducer,
			ui: uiReducer,
		},
	});

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
