interface AttributionNoteProps {
	routing: string;
	weather: string;
}

/** Data-source attribution required by OSRM/OpenStreetMap and Open-Meteo. */
export default function AttributionNote({
	routing,
	weather,
}: AttributionNoteProps) {
	return (
		<p className="text-muted-foreground text-[10px] leading-relaxed">
			{routing} · {weather}
		</p>
	);
}
