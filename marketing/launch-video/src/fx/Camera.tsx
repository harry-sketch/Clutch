import { AbsoluteFill, random, useCurrentFrame } from "remotion";

/**
 * Camera wrapper: zoom punch, shake and whip offsets applied to its children.
 * `punch` is extra scale (0.08 = 8%), `shake` is pixels, `x`/`y` pan offsets.
 */
export const Camera: React.FC<{
	scale?: number;
	punch?: number;
	shake?: number;
	x?: number;
	y?: number;
	rotate?: number;
	blur?: number;
	origin?: string;
	seed?: string;
	children: React.ReactNode;
}> = ({
	scale = 1,
	punch = 0,
	shake = 0,
	x = 0,
	y = 0,
	rotate = 0,
	blur = 0,
	origin = "50% 50%",
	seed = "cam",
	children,
}) => {
	const frame = useCurrentFrame();
	const sx = shake ? (random(`${seed}-x-${frame}`) - 0.5) * 2 * shake : 0;
	const sy = shake ? (random(`${seed}-y-${frame}`) - 0.5) * 2 * shake : 0;
	return (
		<AbsoluteFill
			style={{
				transform: `translate(${x + sx}px, ${y + sy}px) scale(${scale * (1 + punch)}) rotate(${rotate}deg)`,
				transformOrigin: origin,
				filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
			}}
		>
			{children}
		</AbsoluteFill>
	);
};
