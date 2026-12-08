import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { NoiseBars } from "./Overlays";

/**
 * Chromatic-split + slice displacement glitch. Renders children up to five
 * times while active, so only switch it on for a few frames.
 */
export const Glitch: React.FC<{
	intensity: number;
	seed?: string;
	children: React.ReactNode;
}> = ({ intensity, seed = "g", children }) => {
	const frame = useCurrentFrame();
	if (intensity <= 0.02) return <AbsoluteFill>{children}</AbsoluteFill>;

	const dx = 6 + intensity * 26;
	const slices = Array.from({ length: 3 }, (_, i) => {
		const top = random(`${seed}-st-${frame}-${i}`) * 90;
		const h = 3 + random(`${seed}-sh-${frame}-${i}`) * 12;
		const off = (random(`${seed}-so-${frame}-${i}`) - 0.5) * 160 * intensity;
		return { top, h, off };
	});

	return (
		<AbsoluteFill>
			<AbsoluteFill
				style={{
					filter: "url(#clutch-only-r)",
					transform: `translateX(${dx}px)`,
				}}
			>
				{children}
			</AbsoluteFill>
			<AbsoluteFill
				style={{
					filter: "url(#clutch-only-gb)",
					transform: `translateX(${-dx}px)`,
					mixBlendMode: "screen",
				}}
			>
				{children}
			</AbsoluteFill>
			{slices.map((s, i) => (
				<AbsoluteFill
					key={i}
					style={{
						clipPath: `inset(${s.top}% 0 ${Math.max(0, 100 - s.top - s.h)}% 0)`,
						transform: `translateX(${s.off}px)`,
					}}
				>
					{children}
				</AbsoluteFill>
			))}
			<NoiseBars intensity={intensity} seed={seed} />
		</AbsoluteFill>
	);
};

/** SVG filter defs used by <Glitch>. Mount once at the root. */
export const GlitchDefs: React.FC = () => (
	<svg aria-hidden style={{ position: "absolute", width: 0, height: 0 }}>
		<defs>
			<filter id="clutch-only-r">
				<feColorMatrix
					type="matrix"
					values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
				/>
			</filter>
			<filter id="clutch-only-gb">
				<feColorMatrix
					type="matrix"
					values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"
				/>
			</filter>
		</defs>
	</svg>
);
