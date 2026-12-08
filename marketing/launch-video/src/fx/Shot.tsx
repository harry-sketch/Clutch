import {
	AbsoluteFill,
	Easing,
	interpolate,
	useCurrentFrame,
	useVideoConfig,
} from "remotion";
import { clamp } from "./easing";

type Move = "cut" | "whip-left" | "whip-right" | "whip-up" | "zoom";

/**
 * A shot inside a <Sequence>: applies a fast entrance/exit move over a few
 * frames (whip pans with blur, or a zoom-through) to its children.
 */
export const Shot: React.FC<{
	dur: number;
	enter?: Move;
	exit?: Move;
	frames?: number;
	/** Local frame where this shot starts, when several shots share a scene. */
	start?: number;
	children: React.ReactNode;
}> = ({
	dur,
	enter = "cut",
	exit = "cut",
	frames = 5,
	start = 0,
	children,
}) => {
	const frame = useCurrentFrame() - start;
	const { width, height } = useVideoConfig();

	const tIn = interpolate(frame, [0, frames], [1, 0], {
		...clamp,
		easing: Easing.out(Easing.cubic),
	});
	const tOut = interpolate(frame, [dur - frames, dur], [0, 1], {
		...clamp,
		easing: Easing.in(Easing.cubic),
	});

	const offset = (move: Move, t: number, sign: 1 | -1) => {
		switch (move) {
			case "whip-left":
				return { x: sign * width * t, y: 0, s: 1, blur: t * 28 };
			case "whip-right":
				return { x: -sign * width * t, y: 0, s: 1, blur: t * 28 };
			case "whip-up":
				return { x: 0, y: sign * height * t, s: 1, blur: t * 28 };
			case "zoom":
				return {
					x: 0,
					y: 0,
					s: sign === 1 ? 1 - 0.4 * t : 1 + 2.2 * t,
					blur: t * 16,
				};
			default:
				return { x: 0, y: 0, s: 1, blur: 0 };
		}
	};

	// Entrance comes from the far side (+), exit leaves to the near side (−).
	const a = offset(enter, tIn, 1);
	const z = offset(exit, tOut, -1);
	const x = a.x + z.x;
	const y = a.y + z.y;
	const s = a.s * z.s;
	const blur = a.blur + z.blur;

	return (
		<AbsoluteFill
			style={{
				transform: `translate(${x}px, ${y}px) scale(${s})`,
				filter: blur > 0.5 ? `blur(${blur}px)` : undefined,
				overflow: "hidden",
			}}
		>
			{children}
		</AbsoluteFill>
	);
};
