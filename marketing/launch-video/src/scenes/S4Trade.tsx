import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { COPY } from "../copy";
import { Burst, GridBg } from "../fx/Backgrounds";
import { Camera } from "../fx/Camera";
import { beatPulse, clamp, fOf, pulse, ramp } from "../fx/easing";
import { Flash } from "../fx/Flash";
import { SpeedLines } from "../fx/Overlays";
import { Shot } from "../fx/Shot";
import { RollingNumber, SlamText, Ticker } from "../fx/Text";
import { useLayout } from "../layout";
import { StreamTag } from "../product/MarketCard";
import OddsBar from "../product/OddsBar";
import { Icon, Product } from "../product/Product";
import { TradeBox } from "../product/Trade";
import { C, DISPLAY, SANS } from "../theme";

/** Snap between per-beat odds keyframes with a quick overshoot. */
const snapOdds = (f: number, keys: number[], every = 1) => {
	const i = Math.min(keys.length - 1, Math.floor(f / fOf(every)));
	const prev = keys[Math.max(0, i - 1)];
	const next = keys[i];
	const t = interpolate(f - i * fOf(every), [0, 6], [0, 1], {
		...clamp,
		easing: Easing.out(Easing.back(3)),
	});
	return prev + (next - prev) * t;
};

const Label: React.FC<{
	children: React.ReactNode;
	size: number;
	color?: string;
}> = ({ children, size, color = C.muted }) => (
	<div
		style={{
			fontFamily: SANS,
			fontWeight: 700,
			fontSize: size,
			letterSpacing: "0.2em",
			color,
			textTransform: "uppercase",
		}}
	>
		{children}
	</div>
);

const TargetMeter: React.FC<{
	viewers: number;
	width: number;
	scale: number;
}> = ({ viewers, width, scale }) => {
	const p = Math.min(1, Math.max(0, (viewers - 45000) / (COPY.target - 45000)));
	return (
		<div style={{ width }}>
			<div
				style={{
					display: "flex",
					justifyContent: "space-between",
					alignItems: "flex-end",
				}}
			>
				<div>
					<Label size={22 * scale}>Watching now</Label>
					<div
						style={{
							display: "flex",
							alignItems: "center",
							gap: 16 * scale,
							color: C.viewersInk,
						}}
					>
						<Icon.Eye size={60 * scale} />
						<RollingNumber
							color={C.viewersInk}
							size={96 * scale}
							value={viewers}
						/>
					</div>
				</div>
				<div style={{ textAlign: "right" }}>
					<Label size={22 * scale}>Target</Label>
					<div
						style={{ fontFamily: DISPLAY, fontSize: 56 * scale, color: "#fff" }}
					>
						52,500
					</div>
				</div>
			</div>
			<div
				style={{
					height: 22 * scale,
					backgroundColor: C.surface,
					marginTop: 10 * scale,
					position: "relative",
				}}
			>
				<div
					style={{
						position: "absolute",
						inset: 0,
						width: `${p * 100}%`,
						backgroundColor: C.viewers,
					}}
				/>
				<div
					style={{
						position: "absolute",
						right: 0,
						top: -8 * scale,
						bottom: -8 * scale,
						width: 6 * scale,
						backgroundColor: C.accent,
					}}
				/>
			</div>
		</div>
	);
};

const fmtClock = (s: number) => {
	const sec = Math.max(0, Math.ceil(s));
	return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
};

/** Beats 24–36: odds swing, BACK YES, confirm, countdown races. */
export const TradeScene: React.FC<{ dur: number }> = ({ dur }) => {
	const f = useCurrentFrame();
	const { width: W, height: H, vertical: V } = useLayout();

	// ---- Shot C: the race (beats 6–12) --------------------------------------
	if (f >= fOf(6)) {
		const at = fOf(6);
		const p = interpolate(f, [at, fOf(11.5)], [0, 1], clamp);
		const remaining = 540 * (1 - Easing.in(Easing.quad)(p));
		const viewers = interpolate(f, [at, dur], [50410, 52480], {
			...clamp,
			easing: Easing.in(Easing.quad),
		});
		const yes = 0.54 + 0.17 * p + 0.05 * Math.sin(f / 2.2);
		const done = remaining <= 0;
		const s = V ? 0.95 : 1;
		return (
			<Shot dur={dur - at} exit="whip-up" frames={4} start={at}>
				<GridBg bg={done ? "#1a0508" : C.page} />
				<SpeedLines opacity={0.35 + 0.4 * p} />
				<Camera
					punch={0.03 * beatPulse(f, 4) + 0.08 * pulse(f, at, 5)}
					seed="race"
					shake={3 + 8 * p}
				>
					<div
						style={{
							position: "absolute",
							left: V ? 50 : 90,
							right: V ? 50 : 90,
							top: V ? 150 : 80,
						}}
					>
						<div
							style={{
								transform: `scale(${V ? 2.2 : 2})`,
								transformOrigin: "bottom left",
								display: "inline-block",
							}}
						>
							<StreamTag channel={`${COPY.channel} · Round 1`} />
						</div>
						<div
							style={{
								fontFamily: DISPLAY,
								fontSize: V ? 72 : 64,
								lineHeight: 1.05,
								color: C.page,
								backgroundColor: "#fff",
								padding: "14px 22px",
								textTransform: "uppercase",
							}}
						>
							{COPY.question}
						</div>
					</div>
					<AbsoluteFill
						style={{
							padding: V ? "520px 50px 0" : "250px 90px 0",
							display: "flex",
							flexDirection: V ? "column" : "row",
							gap: V ? 50 : 80,
							alignItems: V ? "stretch" : "center",
						}}
					>
						<div style={{ display: "flex", flexDirection: "column" }}>
							<Label color={C.accent} size={V ? 40 : 34}>
								Trading closes in
							</Label>
							<div
								style={{
									fontFamily: DISPLAY,
									fontSize: V ? 330 : 330,
									lineHeight: 1,
									color: remaining < 60 ? C.live : "#fff",
									fontVariantNumeric: "tabular-nums",
									transform: `scale(${1 + 0.06 * beatPulse(f, 3)})`,
									transformOrigin: "left center",
									textShadow:
										remaining < 60 ? "0 0 40px rgba(229,35,47,0.7)" : undefined,
								}}
							>
								{fmtClock(remaining)}
							</div>
						</div>
						<div
							style={{
								flex: 1,
								display: "flex",
								flexDirection: "column",
								gap: 40,
							}}
						>
							<TargetMeter
								scale={s}
								viewers={viewers}
								width={V ? W - 100 : 760}
							/>
						</div>
					</AbsoluteFill>
					<div
						style={{
							position: "absolute",
							left: V ? 50 : 90,
							right: V ? 50 : 90,
							bottom: V ? 430 : 170,
						}}
					>
						<Product
							height={48}
							scale={V ? 2.4 : 2.6}
							width={V ? (W - 100) / 2.4 : (W - 180) / 2.6}
						>
							<OddsBar noPrice={1 - yes} size="lg" yesPrice={yes} />
						</Product>
					</div>
				</Camera>
				<div
					style={{
						position: "absolute",
						left: 0,
						right: 0,
						bottom: V ? 200 : 40,
					}}
				>
					<Ticker
						height={V ? 70 : 60}
						items={[
							`YES ${Math.round(yes * 100)}¢ ▲`,
							`NO ${Math.round((1 - yes) * 100)}¢ ▼`,
							`${Math.round(viewers).toLocaleString("en-US")} WATCHING`,
							"ROUND 1",
							"TARGET 52,500 BY 10:00",
							"AUTO-RESOLVES ON SOLANA",
						]}
						size={V ? 34 : 32}
						speed={22}
					/>
				</div>
				{done && (
					<AbsoluteFill
						style={{ alignItems: "center", justifyContent: "center" }}
					>
						<SlamText at={fOf(11.5)} bg={C.live} size={V ? 150 : 200}>
							00:00
						</SlamText>
					</AbsoluteFill>
				)}
				<Flash at={at} dur={4} />
			</Shot>
		);
	}

	// ---- Shots A+B: odds swing, select, tap, confirm (beats 0–6) -----------------
	const yes = snapOdds(f, [0.5, 0.47, 0.57, 0.54, 0.58, 0.6, 0.6]);
	const viewers = interpolate(f, [0, fOf(6)], [50410, 50980], clamp);
	const selected: "yes" | "no" = f < fOf(2) ? "no" : "yes";
	const tapAt = fOf(3.75);
	const pressed = f >= tapAt ? Math.max(0, 1 - (f - tapAt) / 6) : 0;
	const confirmAt = fOf(4.5);
	const buttonLabel =
		f < tapAt
			? "Back Yes · 10 USDC"
			: f < confirmAt
				? "Confirming..."
				: "Position open ✓";

	const box = V
		? { x: (W - 400 * 2.3) / 2, y: 1010, s: 2.3 }
		: { x: 1190, y: 150, s: 1.72 };
	const at = (cx: number, cy: number) => ({
		x: box.x + cx * box.s,
		y: box.y + cy * box.s,
	});
	const yesCard = at(100, 118);
	const button = at(200, 326);
	const start = { x: W * 0.9, y: H * 1.05 };

	const cur =
		f < fOf(2)
			? {
					x: interpolate(f, [fOf(0.5), fOf(1.8)], [start.x, yesCard.x], {
						...clamp,
						easing: Easing.inOut(Easing.cubic),
					}),
					y: interpolate(f, [fOf(0.5), fOf(1.8)], [start.y, yesCard.y], {
						...clamp,
						easing: Easing.inOut(Easing.cubic),
					}),
				}
			: {
					x: interpolate(f, [fOf(2.4), fOf(3.6)], [yesCard.x, button.x], {
						...clamp,
						easing: Easing.inOut(Easing.cubic),
					}),
					y: interpolate(f, [fOf(2.4), fOf(3.6)], [yesCard.y, button.y], {
						...clamp,
						easing: Easing.inOut(Easing.cubic),
					}),
				};
	const click = Math.max(pulse(f, fOf(2), 3), pulse(f, tapAt, 3));

	const zoom =
		ramp(f, fOf(3.4), tapAt, Easing.inOut(Easing.cubic)) *
		(1 - ramp(f, confirmAt, confirmAt + 4));
	const confirmed = f >= confirmAt;

	return (
		<Shot dur={fOf(6)} enter="zoom" frames={6}>
			<GridBg />
			<Camera
				origin={`${button.x}px ${button.y}px`}
				punch={0.03 * beatPulse(f, 4) + 0.04 * pulse(f, tapAt, 4)}
				scale={1 + zoom * 0.7}
				seed="tradeA"
				shake={10 * pulse(f, tapAt, 4)}
			>
				<div
					style={{
						position: "absolute",
						left: V ? 50 : 90,
						top: V ? 170 : 150,
						width: V ? W - 100 : 1020,
					}}
				>
					<div
						style={{
							display: "flex",
							justifyContent: "space-between",
							alignItems: "flex-end",
						}}
					>
						<div
							style={{
								transform: `scale(${V ? 2.2 : 2})`,
								transformOrigin: "bottom left",
							}}
						>
							<StreamTag channel={COPY.channel} />
						</div>
						<Label color={C.accent} size={V ? 34 : 32}>
							Closes 09:00
						</Label>
					</div>
					<div
						style={{
							fontFamily: DISPLAY,
							fontSize: V ? 92 : 80,
							lineHeight: 1.05,
							color: C.page,
							backgroundColor: "#fff",
							padding: "18px 26px",
							textTransform: "uppercase",
						}}
					>
						{COPY.question}
					</div>
					<Product
						height={48}
						scale={V ? 2.33 : 2.4}
						width={V ? (W - 100) / 2.33 : 1020 / 2.4}
					>
						<OddsBar noPrice={1 - yes} size="lg" yesPrice={yes} />
					</Product>
					<div style={{ marginTop: V ? 50 : 150 }}>
						<TargetMeter
							scale={V ? 0.85 : 1}
							viewers={viewers}
							width={V ? W - 100 : 1020}
						/>
					</div>
				</div>
				<div style={{ position: "absolute", left: box.x, top: box.y }}>
					<Product scale={box.s} width={400}>
						<TradeBox
							amount="10.00"
							buttonLabel={buttonLabel}
							payout={(10 / yes).toFixed(2)}
							pressed={pressed}
							selected={selected}
							yes={yes}
						/>
					</Product>
				</div>
				{!V && (
					<div style={{ position: "absolute", left: 0, right: 0, bottom: 60 }}>
						<Ticker
							items={[
								"YES 54¢",
								"NO 46¢",
								"ROUND 1",
								"CLOSES 09:00",
								"AI GENERATED",
								"VIEWER COUNT MARKET",
							]}
							size={30}
							speed={16}
						/>
					</div>
				)}
				{!confirmed && (
					<div
						style={{
							position: "absolute",
							left: cur.x - 8,
							top: cur.y - 4,
							transform: `scale(${1 - click * 0.25})`,
						}}
					>
						<div
							style={{
								position: "absolute",
								left: -30,
								top: -30,
								width: 76,
								height: 76,
								borderRadius: "50%",
								border: `5px solid ${C.accent}`,
								opacity: click,
								transform: `scale(${1.6 - click * 0.6})`,
							}}
						/>
						<Icon.Cursor size={V ? 76 : 64} />
					</div>
				)}
			</Camera>

			{confirmed && (
				<AbsoluteFill
					style={{
						alignItems: "center",
						justifyContent: "center",
						backgroundColor: `rgba(7,11,22,${0.8 * ramp(f, confirmAt, confirmAt + 3)})`,
					}}
				>
					<div
						style={{
							transform: "rotate(-4deg)",
							display: "flex",
							flexDirection: "column",
							alignItems: "center",
						}}
					>
						<SlamText at={confirmAt} bg={C.yes} size={V ? 190 : 230}>
							<span
								style={{
									display: "inline-flex",
									alignItems: "center",
									gap: 30,
								}}
							>
								<Icon.Check size={V ? 150 : 180} /> BACKED YES
							</span>
						</SlamText>
						<div
							style={{
								marginTop: 16,
								opacity: ramp(f, confirmAt + 3, confirmAt + 6),
								transform: `translateY(${(1 - ramp(f, confirmAt + 3, confirmAt + 8)) * 30}px)`,
							}}
						>
							<span
								style={{
									fontFamily: SANS,
									fontWeight: 700,
									fontSize: V ? 44 : 48,
									letterSpacing: "0.14em",
									backgroundColor: C.page,
									color: "#fff",
									padding: "10px 24px",
								}}
							>
								10 USDC @ 54¢ · <span style={{ color: C.accent }}>DEVNET</span>
							</span>
						</div>
					</div>
				</AbsoluteFill>
			)}
			<Burst
				at={confirmAt}
				count={44}
				seed="trade"
				spread={V ? 700 : 1000}
				x={W / 2}
				y={H / 2}
			/>
			<Flash at={tapAt} color={C.accent} dur={3} max={0.5} />
			<Flash at={confirmAt} dur={5} />
			<Flash at={fOf(2)} dur={2} max={0.3} />
		</Shot>
	);
};
