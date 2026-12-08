"use client";

import { Button } from "@spotter-frontend-hamed/ui/components/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@spotter-frontend-hamed/ui/components/card";
import { Input } from "@spotter-frontend-hamed/ui/components/input";
import { Label } from "@spotter-frontend-hamed/ui/components/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from "@spotter-frontend-hamed/ui/components/select";
import { Loader2, Route } from "lucide-react";

import type { SampleInterval } from "@/lib/api/types";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import {
	setDeparture,
	setDestination,
	setLoadLbs,
	setOrigin,
	setSampleInterval,
} from "@/lib/store/trip-slice";

import DeparturePicker from "./departure-picker";
import LocationInput from "./location-input";

const LOAD_PRESETS = [10_000, 30_000, 40_000, 55_000];

interface TripFormProps {
	onPlan: () => void;
	isPlanning: boolean;
}

export default function TripForm({ onPlan, isPlanning }: TripFormProps) {
	const dispatch = useAppDispatch();
	const { origin, destination, departure, loadLbs, sampleInterval } =
		useAppSelector((state) => state.trip);
	const canPlan = Boolean(origin && destination && departure) && !isPlanning;

	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center gap-2 text-sm">
					<Route className="size-4" />
					Trip details
				</CardTitle>
			</CardHeader>
			<CardContent className="space-y-3">
				<LocationInput
					id="origin"
					label="Origin"
					placeholder="Chicago, IL"
					value={origin}
					onChange={(point) => dispatch(setOrigin(point))}
				/>
				<LocationInput
					id="destination"
					label="Destination"
					placeholder="Houston, TX"
					value={destination}
					onChange={(point) => dispatch(setDestination(point))}
				/>

				<DeparturePicker
					id="departure"
					value={departure}
					onChange={(next) => dispatch(setDeparture(next))}
				/>

				<div className="space-y-1.5">
					<Label htmlFor="load" className="text-muted-foreground">
						Load weight (lb)
					</Label>
					<Input
						id="load"
						type="number"
						min={0}
						step={500}
						value={Number.isFinite(loadLbs) ? loadLbs : 0}
						onChange={(event) =>
							dispatch(setLoadLbs(Number(event.target.value)))
						}
					/>
				</div>

				<div className="flex flex-wrap items-center gap-1">
					<span className="text-muted-foreground text-xs">Presets</span>
					{LOAD_PRESETS.map((preset) => (
						<Button
							key={preset}
							type="button"
							size="xs"
							variant={loadLbs === preset ? "secondary" : "ghost"}
							onClick={() => dispatch(setLoadLbs(preset))}
						>
							{preset / 1000}k
						</Button>
					))}
				</div>

				<div className="space-y-1.5">
					<Label className="text-muted-foreground">Weather sampling</Label>
					<Select
						value={String(sampleInterval)}
						onValueChange={(value) => {
							if (value) {
								dispatch(setSampleInterval(Number(value) as SampleInterval));
							}
						}}
					>
						<SelectTrigger className="w-full">
							<span className="flex-1 text-left">
								Every {sampleInterval} miles
							</span>
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="10">Every 10 miles</SelectItem>
							<SelectItem value="25">Every 25 miles</SelectItem>
							<SelectItem value="50">Every 50 miles</SelectItem>
						</SelectContent>
					</Select>
				</div>

				<Button
					type="button"
					className="w-full"
					disabled={!canPlan}
					onClick={onPlan}
				>
					{isPlanning ? <Loader2 className="animate-spin" /> : null}
					{isPlanning ? "Planning routes…" : "Plan safest route"}
				</Button>
			</CardContent>
		</Card>
	);
}
