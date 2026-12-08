import { AbsoluteFill, random, useCurrentFrame } from "remotion";

/** CRT scanlines + vignette, always on top. */
export const Scanlines: React.FC<{ opacity?: number }> = ({
	opacity = 0.22,
}) => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{ pointerEvents: "none" }}>
			<AbsoluteFill
				style={{
					backgroundImage:
						"repeating-linear-gradient(0deg, rgba(0,0,0,0.55) 0px, rgba(0,0,0,0.55) 1px, transparent 2px, transparent 4px)",
					backgroundPositionY: `${(frame * 2) % 4}px`,
					opacity,
					mixBlendMode: "multiply",
				}}
			/>
			<AbsoluteFill
				style={{
					background:
						"radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)",
				}}
			/>
		</AbsoluteFill>
	);
};

/** Horizontal noise bars that flicker during a glitch. */
export const NoiseBars: React.FC<{ seed: string; intensity: number }> = ({
	seed,
	intensity,
}) => {
	const frame = useCurrentFrame();
	if (intensity <= 0.01) return null;
	const bars = Array.from({ length: 7 }, (_, i) => {
		const r = random(`${seed}-${frame}-${i}`);
		return {
			top: `${random(`${seed}-t-${frame}-${i}`) * 100}%`,
			height: `${0.4 + r * 3}%`,
			color: [
				"rgba(229,35,47,0.75)",
				"rgba(245,217,10,0.7)",
				"rgba(47,91,211,0.75)",
				"rgba(255,255,255,0.5)",
			][Math.floor(r * 4)],
			opacity: random(`${seed}-o-${frame}-${i}`) < intensity ? 1 : 0,
		};
	});
	return (
		<AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>
			{bars.map((bar, i) => (
				<div
					key={i}
					style={{
						position: "absolute",
						left: 0,
						right: 0,
						top: bar.top,
						height: bar.height,
						backgroundColor: bar.color,
						opacity: bar.opacity,
					}}
				/>
			))}
		</AbsoluteFill>
	);
};

/** Speed lines radiating sideways, for whip pans and racing beats. */
export const SpeedLines: React.FC<{
	opacity: number;
	seed?: string;
	color?: string;
}> = ({ opacity, seed = "sl", color = "rgba(255,255,255,0.8)" }) => {
	const frame = useCurrentFrame();
	if (opacity <= 0.01) return null;
	return (
		<AbsoluteFill style={{ pointerEvents: "none", opacity }}>
			{Array.from({ length: 26 }, (_, i) => {
				const y = random(`${seed}-y-${i}`) * 100;
				const len = 10 + random(`${seed}-l-${i}`) * 40;
				const speed = 0.6 + random(`${seed}-s-${i}`) * 1.4;
				const x =
					((random(`${seed}-x-${i}`) * 140 - frame * 9 * speed) % 140) + 100;
				return (
					<div
						key={i}
						style={{
							position: "absolute",
							top: `${y}%`,
							left: `${x - 40}%`,
							width: `${len}%`,
							height: 2 + random(`${seed}-h-${i}`) * 4,
							background: `linear-gradient(90deg, transparent, ${color})`,
						}}
					/>
				);
			})}
		</AbsoluteFill>
	);
};
