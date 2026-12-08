import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { COPY } from "../copy";
import { Burst, GridBg, Stripes } from "../fx/Backgrounds";
import { Camera } from "../fx/Camera";
import { beatPulse, clamp, fOf, pulse, ramp, slam } from "../fx/easing";
import { Flash } from "../fx/Flash";
import { Glitch } from "../fx/Glitch";
import { Shot } from "../fx/Shot";
import { RollingNumber, SlamText } from "../fx/Text";
import { useLayout } from "../layout";
import OddsBar from "../product/OddsBar";
import { Icon, Product } from "../product/Product";
import { RunOfShow } from "../product/RunOfShow";
import { Player } from "../stream/Player";
import { C, DISPLAY, SANS } from "../theme";

const Tag: React.FC<{
	children: React.ReactNode;
	bg: string;
	color: string;
	size: number;
	style?: React.CSSProperties;
}> = ({ children, bg, color, size, style }) => (
	<span
		style={{
			display: "inline-flex",
			alignItems: "center",
			gap: size * 0.4,
			backgroundColor: bg,
			color,
			fontFamily: SANS,
			fontWeight: 700,
			fontSize: size,
			letterSpacing: "0.14em",
			textTransform: "uppercase",
			padding: `${size * 0.2}px ${size * 0.5}px`,
			...style,
		}}
	>
		{children}
	</span>
);

const Brackets: React.FC<{
	inset: number;
	len: number;
	color: string;
	w: number;
}> = ({ inset, len, color, w }) => (
	<AbsoluteFill style={{ pointerEvents: "none" }}>
		{[
			{ left: inset, top: inset, bl: true, bt: true },
			{ right: inset, top: inset, br: true, bt: true },
			{ left: inset, bottom: inset, bl: true, bb: true },
			{ right: inset, bottom: inset, br: true, bb: true },
		].map((c, i) => (
			<div
				key={i}
				style={{
					position: "absolute",
					left: c.left,
					right: c.right,
					top: c.top,
					bottom: c.bottom,
					width: len,
					height: len,
					borderLeft: c.bl ? `${w}px solid ${color}` : undefined,
					borderRight: c.br ? `${w}px solid ${color}` : undefined,
					borderTop: c.bt ? `${w}px solid ${color}` : undefined,
					borderBottom: c.bb ? `${w}px solid ${color}` : undefined,
				}}
			/>
		))}
	</AbsoluteFill>
);

/** Beats 36–46: trading closes, checkpoint capture, RESOLVED: YES, payout. */
export const ResolveScene: React.FC<{ dur: number }> = ({ dur }) => {
	const f = useCurrentFrame();
	const { width: W, height: H, vertical: V } = useLayout();
	const shares = COPY.stake / COPY.entryPrice;

	// ---- A: trading closed (beats 0–2) ------------------------------------
	if (f < fOf(2)) {
		return (
			<Shot dur={fOf(2)} enter="whip-up" frames={4}>
				<Player
					kind="arena"
					style={{ position: "absolute", inset: 0 }}
					t={f * 0.3 + 900}
					ui={V ? 2 : 1.8}
					viewers={52480 + f * 2}
				/>
				<AbsoluteFill style={{ backgroundColor: "rgba(7,11,22,0.72)" }} />
				<Camera
					punch={0.04 * beatPulse(f, 4)}
					seed="closed"
					shake={8 * pulse(f, 0, 5)}
				>
					<AbsoluteFill
						style={{
							alignItems: "center",
							justifyContent: "center",
							flexDirection: V ? "column" : "row",
							gap: V ? 80 : 100,
						}}
					>
						<div
							style={{
								display: "flex",
								flexDirection: "column",
								alignItems: V ? "center" : "flex-start",
								gap: 20,
							}}
						>
							<SlamText
								at={0}
								bg={C.accent}
								color={C.page}
								size={V ? 130 : 150}
							>
								Trading closed
							</SlamText>
							<div style={{ opacity: ramp(f, 6, 10) }}>
								<Tag bg={C.page} color={C.soft} size={V ? 40 : 38}>
									00:00 · Awaiting checkpoint
								</Tag>
							</div>
						</div>
						<div
							style={{
								width: (V ? 420 : 360) * 2.2,
								transform: `translateX(${(1 - ramp(f, 3, 10)) * (V ? 0 : 400)}px)`,
								opacity: ramp(f, 3, 8),
							}}
						>
							<Product scale={2.2} width={V ? 420 : 360}>
								<div className="bg-surface p-4">
									<RunOfShow current={1} />
								</div>
							</Product>
						</div>
					</AbsoluteFill>
				</Camera>
			</Shot>
		);
	}

	// ---- B: checkpoint capture (beats 2–5) ----------------------------------
	if (f < fOf(5)) {
		const s0 = fOf(2);
		const shutterAt = fOf(2.5);
		const frozen = f >= shutterAt;
		const t = frozen ? shutterAt * 0.6 + 1200 : f * 0.6 + 1200;
		const shutter =
			f >= shutterAt - 2 && f < shutterAt + 4
				? 1 - Math.abs(f - shutterAt) / 4
				: 0;
		const shrink = ramp(
			f,
			shutterAt + 2,
			shutterAt + 10,
			Easing.out(Easing.back(1.4)),
		);
		const readT = interpolate(f, [fOf(3), fOf(3.8)], [0, 1], {
			...clamp,
			easing: Easing.out(Easing.cubic),
		});
		const viewers = frozen
			? 52480 + (COPY.checkpointViewers - 52480) * readT
			: interpolate(f, [s0, shutterAt], [52480, 52640], clamp);
		const checkAt = fOf(4);
		return (
			<AbsoluteFill style={{ backgroundColor: C.page }}>
				<Stripes color={C.accent} opacity={0.1 * shrink} speed={4} />
				<Camera
					punch={0.03 * beatPulse(f, 4)}
					seed="cp"
					shake={12 * pulse(f, shutterAt, 4)}
				>
					<AbsoluteFill
						style={{
							transform: `scale(${1 - shrink * (V ? 0.1 : 0.18)}) rotate(${-2.5 * shrink}deg)`,
							border: shrink > 0 ? `${14 * shrink}px solid #fff` : undefined,
							boxShadow: `0 30px 80px rgba(0,0,0,${0.7 * shrink})`,
						}}
					>
						<div
							style={{
								position: "absolute",
								inset: 0,
								filter: frozen
									? "saturate(0.55) contrast(1.15) brightness(0.9)"
									: undefined,
							}}
						>
							<Player
								kind="arena"
								style={{ position: "absolute", inset: 0 }}
								t={t}
								ui={V ? 2 : 1.8}
								viewers={frozen ? undefined : viewers}
							/>
						</div>
						{frozen && (
							<Brackets
								color={C.accent}
								inset={V ? 40 : 50}
								len={V ? 120 : 140}
								w={10}
							/>
						)}
					</AbsoluteFill>

					{frozen && (
						<AbsoluteFill
							style={{
								alignItems: "center",
								justifyContent: "center",
								flexDirection: "column",
								gap: 24,
							}}
						>
							<SlamText
								at={shutterAt + 2}
								bg={C.accent}
								color={C.page}
								from={1.8}
								size={V ? 90 : 84}
							>
								Checkpoint · 10:00
							</SlamText>
							{f >= fOf(3) && (
								<div
									style={{
										display: "flex",
										flexDirection: "column",
										alignItems: "center",
										transform: `scale(${slam(f, fOf(3), 1.8, 6)})`,
									}}
								>
									<Tag bg={C.page} color={C.muted} size={V ? 40 : 36}>
										Viewer count read
									</Tag>
									<div
										style={{
											display: "flex",
											alignItems: "center",
											gap: 24,
											backgroundColor: C.viewers,
											padding: "14px 34px",
											boxShadow: `14px 14px 0 ${C.page}`,
										}}
									>
										<Icon.Eye size={V ? 100 : 110} />
										<RollingNumber size={V ? 170 : 190} value={viewers} />
									</div>
								</div>
							)}
							{f >= checkAt && (
								<div
									style={{
										transform: `scale(${slam(f, checkAt, 2, 6)})`,
										marginTop: 10,
									}}
								>
									<Tag bg={C.yes} color="#fff" size={V ? 52 : 50}>
										<Icon.Check size={V ? 52 : 50} /> Above 52,500
									</Tag>
								</div>
							)}
						</AbsoluteFill>
					)}
				</Camera>
				{/* Shutter blades */}
				{shutter > 0 && (
					<>
						<div
							style={{
								position: "absolute",
								left: 0,
								right: 0,
								top: 0,
								height: `${shutter * 51}%`,
								backgroundColor: "#000",
							}}
						/>
						<div
							style={{
								position: "absolute",
								left: 0,
								right: 0,
								bottom: 0,
								height: `${shutter * 51}%`,
								backgroundColor: "#000",
							}}
						/>
					</>
				)}
				<Flash at={shutterAt + 2} dur={6} />
				<Flash at={checkAt} color={C.yes} dur={3} max={0.4} />
			</AbsoluteFill>
		);
	}

	// ---- C: RESOLVED: YES (beats 5–7) ---------------------------------------
	if (f < fOf(7)) {
		const at = fOf(5);
		return (
			<AbsoluteFill style={{ backgroundColor: C.yes }}>
				<Glitch intensity={pulse(f, at, 2)} seed="res">
					<Stripes bg={C.yes} color="#157a41" opacity={0.6} speed={10} />
					<Camera
						punch={0.05 * beatPulse(f, 4)}
						seed="res"
						shake={10 * pulse(f, at, 6)}
					>
						<AbsoluteFill
							style={{
								alignItems: "center",
								justifyContent: "center",
								flexDirection: "column",
								gap: V ? 30 : 10,
							}}
						>
							<SlamText
								at={at}
								bg="#fff"
								color={C.page}
								from={2}
								size={V ? 90 : 80}
							>
								Resolved
							</SlamText>
							<SlamText
								at={at + 3}
								size={V ? 520 : 480}
								style={{ textShadow: "18px 18px 0 #0e5c31", lineHeight: 0.95 }}
							>
								YES
							</SlamText>
							<div
								style={{
									width: V ? 880 : 1100,
									opacity: ramp(f, at + 6, at + 9),
									border: `8px solid ${C.page}`,
									boxShadow: "14px 14px 0 #0e5c31",
									boxSizing: "content-box",
								}}
							>
								<Product
									height={48}
									scale={V ? 2.2 : 2.5}
									width={V ? 880 / 2.2 : 1100 / 2.5}
								>
									<OddsBar
										noPrice={interpolate(f, [at + 6, at + 14], [0.4, 0], clamp)}
										size="lg"
										yesPrice={interpolate(
											f,
											[at + 6, at + 14],
											[0.6, 1],
											clamp,
										)}
									/>
								</Product>
							</div>
						</AbsoluteFill>
					</Camera>
				</Glitch>
				<Flash at={at} dur={5} />
			</AbsoluteFill>
		);
	}

	// ---- D: payout (beats 7–10) ----------------------------------------------
	const at = fOf(7);
	const count = interpolate(f, [at + 3, fOf(8.6)], [0, shares], {
		...clamp,
		easing: Easing.out(Easing.cubic),
	});
	const landed = fOf(8.6);
	return (
		<Shot dur={dur - at} exit="whip-left" frames={4} start={at}>
			<GridBg />
			<Camera
				punch={0.03 * beatPulse(f, 4) + 0.06 * pulse(f, landed, 5)}
				seed="pay"
				shake={8 * pulse(f, landed, 5)}
			>
				<AbsoluteFill
					style={{ alignItems: "center", justifyContent: "center" }}
				>
					<div
						style={{
							width: V ? 940 : 1180,
							backgroundColor: C.surface,
							borderTop: `10px solid ${C.accent}`,
							padding: V ? "44px 48px" : "46px 60px",
							transform: `scale(${slam(f, at, 0.6, 8)})`,
						}}
					>
						<div
							style={{
								display: "flex",
								justifyContent: "space-between",
								alignItems: "center",
							}}
						>
							<div
								style={{
									fontFamily: DISPLAY,
									fontSize: V ? 64 : 60,
									textTransform: "uppercase",
								}}
							>
								Market resolved
							</div>
							<Tag bg="#fff" color={C.page} size={V ? 30 : 28}>
								Result · YES
							</Tag>
						</div>
						<div
							style={{
								fontFamily: SANS,
								fontWeight: 700,
								fontSize: V ? 36 : 34,
								letterSpacing: "0.2em",
								color: C.muted,
								marginTop: 34,
								textTransform: "uppercase",
							}}
						>
							Your payout
						</div>
						<div
							style={{
								display: "flex",
								alignItems: "baseline",
								gap: 24,
								fontFamily: DISPLAY,
								color: C.yesInk,
								lineHeight: 1,
							}}
						>
							<span
								style={{
									fontSize: V ? 250 : 270,
									fontVariantNumeric: "tabular-nums",
									transform: `scale(${1 + 0.08 * pulse(f, landed, 6)})`,
									transformOrigin: "left center",
									display: "inline-block",
								}}
							>
								+{count.toFixed(2)}
							</span>
							<span style={{ fontSize: V ? 90 : 96, color: "#fff" }}>USDC</span>
						</div>
						<div
							style={{
								display: "flex",
								flexDirection: "column",
								gap: 10,
								backgroundColor: C.page,
								padding: "22px 28px",
								marginTop: 26,
								fontFamily: SANS,
								fontSize: V ? 36 : 34,
							}}
						>
							<div style={{ display: "flex", justifyContent: "space-between" }}>
								<span style={{ color: C.muted }}>Winning outcome</span>
								<span style={{ fontFamily: DISPLAY, fontSize: V ? 42 : 40 }}>
									YES
								</span>
							</div>
							<div style={{ display: "flex", justifyContent: "space-between" }}>
								<span style={{ color: C.muted }}>Your winning shares</span>
								<span style={{ fontWeight: 600 }}>{shares.toFixed(2)}</span>
							</div>
						</div>
						<div
							style={{
								marginTop: 26,
								minHeight: 100,
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
								backgroundColor:
									f >= landed && f < landed + 4 ? "#fff" : C.accent,
								color: C.page,
								fontFamily: SANS,
								fontWeight: 700,
								fontSize: V ? 44 : 42,
								letterSpacing: "0.12em",
								textTransform: "uppercase",
							}}
						>
							Claim winnings
						</div>
						<div
							style={{
								marginTop: 18,
								textAlign: "center",
								fontFamily: SANS,
								fontWeight: 700,
								fontSize: V ? 28 : 26,
								letterSpacing: "0.18em",
								color: C.muted,
								textTransform: "uppercase",
							}}
						>
							Test USDC · Solana devnet
						</div>
					</div>
				</AbsoluteFill>
			</Camera>
			<Burst
				at={landed}
				count={60}
				seed="pay"
				spread={V ? 800 : 1200}
				x={W / 2}
				y={H * 0.42}
			/>
			<Flash at={at} dur={4} />
			<Flash at={landed} color={C.yes} dur={4} max={0.5} />
		</Shot>
	);
};
