import { interpolate, useCurrentFrame } from "remotion";
import { DISPLAY } from "../theme";
import { clamp, ramp, slam } from "./easing";

/** A display word that slams in at `at` (local frames). */
export const SlamText: React.FC<{
	at: number;
	children: React.ReactNode;
	size: number;
	color?: string;
	bg?: string;
	from?: number;
	skew?: number;
	pad?: string;
	style?: React.CSSProperties;
}> = ({
	at,
	children,
	size,
	color = "#fff",
	bg,
	from = 2.6,
	skew = -6,
	pad,
	style,
}) => {
	const frame = useCurrentFrame();
	if (frame < at) return null;
	const s = slam(frame, at, from);
	const o = interpolate(frame, [at, at + 2], [0, 1], clamp);
	const sk = skew * (1 - ramp(frame, at, at + 8));
	return (
		<div
			style={{
				fontFamily: DISPLAY,
				fontSize: size,
				lineHeight: 0.92,
				color,
				backgroundColor: bg,
				padding: pad ?? (bg ? "0.06em 0.18em 0.02em" : undefined),
				textTransform: "uppercase",
				transform: `scale(${s}) skewX(${sk}deg)`,
				opacity: o,
				whiteSpace: "nowrap",
				...style,
			}}
		>
			{children}
		</div>
	);
};

/** Odometer-style rolling number. `value` can be fractional for smooth rolls. */
export const RollingNumber: React.FC<{
	value: number;
	size: number;
	color?: string;
	commas?: boolean;
	minDigits?: number;
	font?: string;
}> = ({
	value,
	size,
	color = "#fff",
	commas = true,
	minDigits = 1,
	font = DISPLAY,
}) => {
	const v = Math.max(0, value);
	const digits = Math.max(minDigits, Math.floor(v).toString().length);
	const cells: React.ReactNode[] = [];
	for (let i = digits - 1; i >= 0; i--) {
		const place = 10 ** i;
		// Each digit sits still and only rolls through the last 15% of its step
		// (an odometer carry), so fast-changing counts stay readable.
		const base = Math.floor(v / place) % 10;
		// Carry window: the last 0.15 of a single unit before this digit ticks.
		const c = Math.min(1, Math.max(0, ((v % place) - (place - 0.15)) / 0.15));
		const pos = base + c * c * (3 - 2 * c);
		cells.push(
			<span
				key={`d${i}`}
				style={{
					display: "inline-block",
					height: "1em",
					overflow: "hidden",
					width: "0.56em",
					textAlign: "center",
				}}
			>
				<span
					style={{
						display: "flex",
						flexDirection: "column",
						transform: `translateY(${-pos}em)`,
					}}
				>
					{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, k) => (
						<span key={k} style={{ height: "1em", lineHeight: "1em" }}>
							{d}
						</span>
					))}
				</span>
			</span>,
		);
		if (commas && i > 0 && i % 3 === 0) {
			cells.push(
				<span
					key={`c${i}`}
					style={{ display: "inline-block", width: "0.26em" }}
				>
					,
				</span>,
			);
		}
	}
	return (
		<span
			style={{
				fontFamily: font,
				fontSize: size,
				lineHeight: "1em",
				color,
				display: "inline-flex",
				alignItems: "flex-start",
				fontVariantNumeric: "tabular-nums",
			}}
		>
			{cells}
		</span>
	);
};

/** Yellow broadcast ticker crawling right-to-left. */
export const Ticker: React.FC<{
	items: string[];
	speed?: number;
	height?: number;
	size?: number;
	bg?: string;
	color?: string;
}> = ({
	items,
	speed = 9,
	height = 56,
	size = 30,
	bg = "#f5d90a",
	color = "#070b16",
}) => {
	const frame = useCurrentFrame();
	const row = [...items, ...items, ...items, ...items];
	return (
		<div
			style={{
				height,
				backgroundColor: bg,
				color,
				overflow: "hidden",
				display: "flex",
				alignItems: "center",
				width: "100%",
			}}
		>
			<div
				style={{
					display: "flex",
					gap: size * 1.4,
					whiteSpace: "nowrap",
					transform: `translateX(${-frame * speed}px)`,
					fontFamily: '"Barlow Condensed", sans-serif',
					fontWeight: 700,
					fontSize: size,
					letterSpacing: "0.14em",
					textTransform: "uppercase",
				}}
			>
				{row.map((item, i) => (
					<span
						key={i}
						style={{ display: "flex", alignItems: "center", gap: size * 1.4 }}
					>
						{item}
						<span
							style={{
								display: "inline-block",
								width: size * 0.36,
								height: size * 0.36,
								backgroundColor: "#e5232f",
							}}
						/>
					</span>
				))}
			</div>
		</div>
	);
};
