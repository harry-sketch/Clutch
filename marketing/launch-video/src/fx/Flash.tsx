import { AbsoluteFill, useCurrentFrame } from "remotion";

/** Full-frame flash that decays from `at` (local frames). */
export const Flash: React.FC<{
	at: number;
	color?: string;
	dur?: number;
	max?: number;
}> = ({ at, color = "#ffffff", dur = 6, max = 0.95 }) => {
	const frame = useCurrentFrame();
	if (frame < at || frame > at + dur) return null;
	const o = max * (1 - (frame - at) / dur) ** 2;
	return (
		<AbsoluteFill
			style={{ backgroundColor: color, opacity: o, pointerEvents: "none" }}
		/>
	);
};
