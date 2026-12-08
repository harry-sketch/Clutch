import { AbsoluteFill } from "remotion";
import { RollingNumber } from "../fx/Text";
import { Icon } from "../product/Product";
import { type StreamKind, SyntheticStream } from "./SyntheticStream";

/** A generic, unbranded live player: synthetic picture + LIVE + viewers. */
export const Player: React.FC<{
	kind: StreamKind;
	t: number;
	viewers?: number;
	ui?: number;
	livePulse?: number;
	seed?: string;
	hud?: React.ReactNode;
	children?: React.ReactNode;
	style?: React.CSSProperties;
}> = ({
	kind,
	t,
	viewers,
	ui = 1,
	livePulse = 1,
	seed,
	hud,
	children,
	style,
}) => (
	<div
		style={{
			position: "relative",
			overflow: "hidden",
			backgroundColor: "#000",
			...style,
		}}
	>
		<SyntheticStream kind={kind} seed={seed} t={t} />
		{hud}
		<AbsoluteFill style={{ padding: 16 * ui, pointerEvents: "none" }}>
			<div style={{ display: "flex", gap: 8 * ui, alignItems: "stretch" }}>
				<span
					style={{
						display: "flex",
						alignItems: "center",
						gap: 8 * ui,
						backgroundColor: "#e5232f",
						color: "#fff",
						padding: `${4 * ui}px ${10 * ui}px`,
						fontFamily: '"Barlow Condensed", sans-serif',
						fontWeight: 700,
						fontSize: 18 * ui,
						letterSpacing: "0.14em",
					}}
				>
					<span
						style={{
							width: 9 * ui,
							height: 9 * ui,
							borderRadius: "50%",
							backgroundColor: "#fff",
							opacity: 0.35 + 0.65 * livePulse,
						}}
					/>
					LIVE
				</span>
				{viewers != null && (
					<span
						style={{
							display: "flex",
							alignItems: "center",
							gap: 8 * ui,
							backgroundColor: "#2f5bd3",
							color: "#fff",
							padding: `${4 * ui}px ${10 * ui}px`,
						}}
					>
						<Icon.Eye size={18 * ui} />
						<RollingNumber size={20 * ui} value={viewers} />
					</span>
				)}
			</div>
		</AbsoluteFill>
		{children}
	</div>
);
