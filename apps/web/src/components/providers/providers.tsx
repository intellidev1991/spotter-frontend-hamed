"use client";

import { Toaster } from "@spotter-frontend-hamed/ui/components/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Provider as ReduxProvider } from "react-redux";

import { makeStore } from "@/lib/store";

import { ThemeProvider } from "./theme-provider";

export default function Providers({ children }: { children: React.ReactNode }) {
	const [queryClient] = useState(
		() =>
			new QueryClient({
				defaultOptions: {
					queries: {
						staleTime: 60_000,
						refetchOnWindowFocus: false,
						retry: 1,
					},
				},
			}),
	);
	const [store] = useState(makeStore);

	return (
		<ThemeProvider
			attribute="class"
			defaultTheme="system"
			enableSystem
			disableTransitionOnChange
		>
			<ReduxProvider store={store}>
				<QueryClientProvider client={queryClient}>
					{children}
					<Toaster richColors position="top-right" />
				</QueryClientProvider>
			</ReduxProvider>
		</ThemeProvider>
	);
}
