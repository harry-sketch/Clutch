import { C, DISPLAY, SANS } from "../theme";
import OddsBar from "./OddsBar";
import { Icon } from "./Product";

/** Broadcast lower-third: tag row, white question bar, split odds bar. */
export const LowerThird: React.FC<{
	question: string;
	yes: number;
	closes: string;
	scale?: number;
	tag?: string;
	showOdds?: boolean;
	highlight?: boolean;
}> = ({
	question,
	yes,
	closes,
	scale = 1,
	tag = "AI generated · viewer count",
	showOdds = true,
	highlight,
}) => (
	<div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
		<div
			style={{
				display: "flex",
				justifyContent: "space-between",
				alignItems: "flex-end",
			}}
		>
			<span
				style={{
					display: "flex",
					alignItems: "center",
					gap: 8 * scale,
					backgroundColor: C.viewers,
					color: "#fff",
					fontFamily: SANS,
					fontWeight: 700,
					fontSize: 18 * scale,
					letterSpacing: "0.14em",
					textTransform: "uppercase",
					padding: `${4 * scale}px ${12 * scale}px`,
				}}
			>
				<Icon.Zap size={18 * scale} />
				{tag}
			</span>
			<span
				style={{
					fontFamily: SANS,
					fontWeight: 700,
					fontSize: 22 * scale,
					letterSpacing: "0.08em",
					color: C.accent,
					textTransform: "uppercase",
					backgroundColor: C.page,
					padding: `${2 * scale}px ${12 * scale}px`,
					fontVariantNumeric: "tabular-nums",
				}}
			>
				Closes {closes}
			</span>
		</div>
		<div
			style={{
				fontFamily: DISPLAY,
				fontSize: 44 * scale,
				lineHeight: 1.1,
				color: C.page,
				backgroundColor: highlight ? C.accent : "#fff",
				padding: `${12 * scale}px ${18 * scale}px`,
				textTransform: "uppercase",
			}}
		>
			{question}
		</div>
		{showOdds && (
			<div style={{ fontSize: 0 }}>
				<div
					style={{
						transform: `scale(${scale * 1.3})`,
						transformOrigin: "top left",
						width: `${100 / (scale * 1.3)}%`,
					}}
				>
					<OddsBar noPrice={1 - yes} yesPrice={yes} />
				</div>
			</div>
		)}
	</div>
);
