import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C } from "../theme";

/** Diagonal broadcast stripes, drifting. */
export const Stripes: React.FC<{
	color?: string;
	bg?: string;
	speed?: number;
	opacity?: number;
}> = ({ color = C.live, bg = C.page, speed = 3, opacity = 0.18 }) => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{ backgroundColor: bg }}>
			<AbsoluteFill
				style={{
					backgroundImage: `repeating-linear-gradient(-58deg, ${color} 0px, ${color} 60px, transparent 60px, transparent 180px)`,
					backgroundPositionX: `${frame * speed}px`,
					opacity,
				}}
			/>
		</AbsoluteFill>
	);
};

/** Faint studio grid. */
export const GridBg: React.FC<{ bg?: string; size?: number }> = ({
	bg = C.page,
	size = 80,
}) => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{ backgroundColor: bg }}>
			<AbsoluteFill
				style={{
					backgroundImage: `linear-gradient(${C.line} 1px, transparent 1px), linear-gradient(90deg, ${C.line} 1px, transparent 1px)`,
					backgroundSize: `${size}px ${size}px`,
					backgroundPosition: `${-frame * 0.6}px ${frame * 0.3}px`,
					opacity: 0.6,
				}}
			/>
		</AbsoluteFill>
	);
};

/** Square confetti burst from a point (Broadcast: squares, no circles). */
export const Burst: React.FC<{
	at: number;
	x: number;
	y: number;
	count?: number;
	seed?: string;
	spread?: number;
}> = ({ at, x, y, count = 36, seed = "burst", spread = 900 }) => {
	const frame = useCurrentFrame();
	const t = frame - at;
	if (t < 0 || t > 40) return null;
	const colors = [C.accent, C.yes, C.white, C.yesInk, C.live];
	return (
		<AbsoluteFill style={{ pointerEvents: "none" }}>
			{Array.from({ length: count }, (_, i) => {
				const a = ((i * 137.5) % 360) * (Math.PI / 180);
				const v = (0.4 + ((i * 7919) % 100) / 160) * spread;
				const p = 1 - Math.exp(-t / 7);
				const px = x + Math.cos(a) * v * p;
				const py = y + Math.sin(a) * v * p + t * t * 0.25;
				const s = 10 + ((i * 31) % 18);
				return (
					<div
						key={`${seed}-${i}`}
						style={{
							position: "absolute",
							left: px,
							top: py,
							width: s,
							height: s,
							backgroundColor: colors[i % colors.length],
							transform: `rotate(${t * (8 + (i % 7))}deg)`,
							opacity: Math.max(0, 1 - t / 40),
						}}
					/>
				);
			})}
		</AbsoluteFill>
	);
};
