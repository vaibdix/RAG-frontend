import { cn } from "../lib/utils";

interface WaveformVisualizerProps {
	isActive: boolean;
	className?: string;
	barCount?: number;
}

export function WaveformVisualizer({ isActive, className, barCount = 4 }: WaveformVisualizerProps) {
	const bars = Array.from({ length: barCount }, (_, i) => i);

	return (
		<div className={cn("flex items-center justify-center gap-0.5 h-4", className)}>
			{bars.map((i) => (
				<div
					key={i}
					className={cn(
						"w-0.5 bg-current rounded-full transition-all duration-300",
						isActive ? "waveform-bar opacity-100" : "h-1 opacity-60",
					)}
					style={{
						animationDelay: `${i * 0.1}s`,
						height: isActive ? undefined : "3px",
					}}
				/>
			))}
		</div>
	);
}
