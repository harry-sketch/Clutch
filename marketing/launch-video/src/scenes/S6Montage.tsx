import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { COPY } from "../copy";
import { GridBg, Stripes } from "../fx/Backgrounds";
import { Camera } from "../fx/Camera";
import { beatPulse, clamp, fOf, pulse, slam } from "../fx/easing";
import { Flash } from "../fx/Flash";
import { Glitch } from "../fx/Glitch";
import { Shot } from "../fx/Shot";
import { SlamText } from "../fx/Text";
import { useLayout } from "../layout";
import { LowerThird } from "../product/LowerThird";
import { MarketCard, StreamTag } from "../product/MarketCard";
import { Product } from "../product/Product";
import { Player } from "../stream/Player";
import type { StreamKind } from "../stream/SyntheticStream";
import { C, DISPLAY } from "../theme";

const ROUND_KINDS: StreamKind[] = ["arena", "racer", "stage", "orbit"];

// ---- A: rounds stacking (beats 0–4) -----------------------------------------
const RoundsStack: React.FC<{ f: number }> = ({ f }) => {
	const { width: W, height: H, vertical: V } = useLayout();
	const round = Math.min(3, Math.floor(f / fOf(1)));
	const at = round * fOf(1);
	const cardScale = V ? 2.2 : 1.95;
	const cx = V ? W / 2 : W * 0.66;
	const cy = V ? H * 0.58 : H * 0.52;
	return (
		<AbsoluteFill>
			<Stripes opacity={0.16} speed={12} />
			<div
				style={{
					position: "absolute",
					right: V ? -40 : 40,
					top: V ? 60 : -80,
					fontFamily: DISPLAY,
					fontSize: V ? 760 : 1150,
					lineHeight: 1,
					color: "transparent",
					WebkitTextStroke: `6px ${C.lineStrong}`,
					transform: `scale(${slam(f, at, 1.25, 8)})`,
				}}
			>
				{round + 2}
			</div>
			<Camera
				punch={0.04 * beatPulse(f, 4)}
				seed="rs"
				shake={6 * pulse(f, at, 4)}
			>
				<div
					style={{
						position: "absolute",
						left: V ? 50 : 90,
						top: V ? 200 : 140,
					}}
				>
					<SlamText at={at} bg={C.live} key={round} size={V ? 150 : 170}>
						Round {round + 2}
					</SlamText>
					<div
						style={{
							marginTop: 18,
							fontFamily: '"Barlow Condensed"',
							fontWeight: 700,
							fontSize: V ? 40 : 38,
							letterSpacing: "0.18em",
							color: C.accent,
							textTransform: "uppercase",
						}}
					>
						Next market · same stream
					</div>
				</div>
				{COPY.rounds.slice(0, round + 1).map((q, k) => {
					const depth = round - k;
					const enter = slam(f, k * fOf(1), 0, 7);
					const ty = -depth * (V ? 120 : 112) + (1 - enter) * -700;
					const sc = 1 - depth * 0.07;
					return (
						<div
							key={k}
							style={{
								position: "absolute",
								left: cx - (400 * cardScale) / 2,
								top: cy - 100 * cardScale,
								transform: `translateY(${ty}px) scale(${sc}) rotate(${(k % 2 ? 1 : -1) * 1.2 * (depth ? 1 : 0)}deg)`,
								filter: `brightness(${1 - depth * 0.28})`,
								backgroundColor: C.page,
								boxShadow: "0 20px 50px rgba(0,0,0,0.6)",
								zIndex: k,
							}}
						>
							<Product scale={cardScale} width={400}>
								<MarketCard
									question={q}
									remaining="09:00"
									status="active"
									tag={<StreamTag channel={`${COPY.channel} · R${k + 2}`} />}
									yes={0.5 + 0.08 * Math.sin(f / 5 + k)}
								/>
							</Product>
						</div>
					);
				})}
			</Camera>
			<Flash at={at} dur={3} max={0.5} />
		</AbsoluteFill>
	);
};

// ---- B: home feed flipping Live → In resolution → Past (beats 4–8) ----------
type CardId = "A" | "B" | "C" | "D" | "O" | "P";
const CARD_Q: Record<CardId, string> = {
	A: COPY.question,
	B: COPY.rounds[0],
	C: COPY.rounds[1],
	D: COPY.rounds[2],
	O: "Will the score change before 10:00?",
	P: "Will viewers hit 48,000 by 5:00?",
};
const STEPS: CardId[][][] = [
	[["A", "B"], [], ["O", "P"]],
	[["C", "B"], ["A"], ["O", "P"]],
	[["D", "C"], ["B"], ["A", "O", "P"]],
	[["D", "C"], ["B"], ["A", "O", "P"]],
];
const COLS = [
	{ title: "Live", dot: true },
	{ title: "In resolution", dot: false },
	{ title: "Past markets", dot: false },
];

const findSlot = (step: CardId[][], id: CardId) => {
	for (let c = 0; c < step.length; c++) {
		const i = step[c].indexOf(id);
		if (i !== -1) return { c, i };
	}
	return null;
};

const HomeFeed: React.FC<{ f: number }> = ({ f }) => {
	const { width: W, vertical: V } = useLayout();
	const step = Math.min(3, Math.floor(f / fOf(1)));
	const stepAt = step * fOf(1);
	const t = interpolate(f - stepAt, [0, 7], [0, 1], {
		...clamp,
		easing: Easing.out(Easing.back(1.3)),
	});
	const cur = STEPS[step];
	const prev = STEPS[Math.max(0, step - 1)];

	const cs = V ? 2.0 : 1.32;
	const cardW = 400 * cs;
	const slotH = V ? 250 : 290;
	const colX = (c: number) => (V ? 50 : 70 + c * (cardW + 70));
	const colY = (c: number) => (V ? 150 + c * 590 : 170);
	const slotPos = (c: number, i: number) =>
		V
			? { x: (W - cardW) / 2 + i * (cardW + 60), y: colY(c) + 110 }
			: { x: colX(c), y: colY(c) + 110 + i * slotH };

	const ids: CardId[] = ["A", "B", "C", "D", "O", "P"];
	const counts = cur.map((col) => col.length + 3);

	return (
		<AbsoluteFill>
			<GridBg />
			<Camera punch={0.03 * beatPulse(f, 4)} seed="feed">
				{COLS.map((col, c) => {
					const flipped = step > 0 && cur[c].join() !== prev[c].join();
					const hl = flipped ? pulse(f, stepAt, 8) : 0;
					return (
						<div
							key={col.title}
							style={{
								position: "absolute",
								left: colX(c),
								top: colY(c),
								width: V ? W - 100 : cardW,
							}}
						>
							<div
								className="border-line flex items-center justify-between gap-3 border-b"
								style={{
									paddingBottom: 14,
									borderBottomWidth: 3,
									borderColor: hl > 0.1 ? C.accent : C.line,
								}}
							>
								<div className="flex items-center gap-4">
									{col.dot && (
										<span
											className="bg-live inline-flex rounded-full"
											style={{
												width: 20,
												height: 20,
												opacity: 0.4 + 0.6 * beatPulse(f, 6),
											}}
										/>
									)}
									<h2
										className="font-display m-0 leading-none text-white uppercase"
										style={{
											fontSize: V ? 64 : 58,
											transform: `scale(${1 + 0.06 * hl})`,
											transformOrigin: "left center",
										}}
									>
										{col.title}
									</h2>
									<span
										className="bg-accent font-display text-page px-3 leading-tight tabular-nums"
										style={{ fontSize: V ? 40 : 36 }}
									>
										{counts[c]}
									</span>
								</div>
							</div>
						</div>
					);
				})}
				{ids.map((id) => {
					const now = findSlot(cur, id);
					// The vertical cut shows only the top card of each section.
					if (!now || (V && now.i > 0)) return null;
					const before = findSlot(prev, id);
					const pNow = slotPos(now.c, now.i);
					const pBefore = before
						? slotPos(before.c, before.i)
						: { x: pNow.x, y: pNow.y - 260 };
					const x = pBefore.x + (pNow.x - pBefore.x) * t;
					const y = pBefore.y + (pNow.y - pBefore.y) * t;
					const op = before ? 1 : Math.min(1, t * 2);
					const status =
						now.c === 0 ? "active" : now.c === 1 ? "expired" : "resolved";
					const moving = before && before.c !== now.c && t < 1;
					return (
						<div
							key={id}
							style={{
								position: "absolute",
								left: x,
								top: y,
								opacity: op,
								zIndex: moving ? 10 : 1,
								transform: moving
									? `rotate(${(1 - t) * -3}deg) scale(${1 + (1 - t) * 0.08})`
									: undefined,
							}}
						>
							<Product scale={cs} width={400}>
								<MarketCard
									outcome={id === "O" ? "NO" : "YES"}
									question={CARD_Q[id]}
									remaining={`0${8 - (f % 8 > 4 ? 1 : 0)}:${String(59 - (Math.floor(f / 3) % 60)).padStart(2, "0")}`}
									status={status}
									yes={0.52 + 0.1 * Math.sin(f / 6 + id.charCodeAt(0))}
								/>
							</Product>
						</div>
					);
				})}
			</Camera>
			<Flash at={stepAt} dur={3} max={0.35} />
		</AbsoluteFill>
	);
};

// ---- C: many streams at once (beats 8–12) ------------------------------------
const MultiStream: React.FC<{ f: number }> = ({ f }) => {
	const { width: W, height: H, vertical: V } = useLayout();
	const gap = 12;
	const pad = V ? 0 : 0;
	const tw = (W - pad * 2 - gap) / 2;
	const th = (H - pad * 2 - gap) / 2;
	const zoom =
		1 + 0.5 * (1 - Easing.out(Easing.cubic)(Math.min(1, f / fOf(1))));
	const words = ["4 streams.", "4 markets.", "All live."];
	const w = Math.min(2, Math.floor(f / fOf(1)));
	const wordAt = w * fOf(1);
	return (
		<AbsoluteFill style={{ backgroundColor: "#000" }}>
			<Camera punch={0.03 * beatPulse(f, 4)} scale={zoom} seed="multi">
				{ROUND_KINDS.map((kind, i) => {
					const c = i % 2;
					const r = Math.floor(i / 2);
					const yes = 0.5 + 0.18 * Math.sin(f / (4 + i) + i * 2);
					return (
						<div
							key={i}
							style={{
								position: "absolute",
								left: pad + c * (tw + gap),
								top: pad + r * (th + gap),
								width: tw,
								height: th,
							}}
						>
							<Player
								kind={kind}
								livePulse={beatPulse(f, 5)}
								seed={`m${i}`}
								style={{ width: "100%", height: "100%" }}
								t={f * 1.2 + i * 300}
								ui={V ? 1.3 : 1.3}
								viewers={8000 + i * 13377 + f * (9 + i * 4)}
							/>
							<div
								style={{
									position: "absolute",
									left: V ? 16 : 24,
									right: V ? 16 : 24,
									bottom: V ? 24 : 24,
								}}
							>
								<LowerThird
									closes={`0${(8 - i) % 9}:${String((47 - f + i * 13 + 600) % 60).padStart(2, "0")}`}
									question={
										[
											COPY.rounds[1],
											"Will the lead change before 25:00?",
											"Will the crowd meter max out by 15:00?",
											"Will a boss fight start by 30:00?",
										][i]
									}
									scale={V ? 0.62 : 0.72}
									tag={
										i % 2
											? "AI generated · checkpoint frame"
											: "AI generated · viewer count"
									}
									yes={yes}
								/>
							</div>
						</div>
					);
				})}
			</Camera>
			<AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
				<SlamText
					at={wordAt}
					bg={[C.live, C.accent, "#fff"][w]}
					color={w === 0 ? "#fff" : C.page}
					key={w}
					size={V ? 150 : 200}
					style={{ boxShadow: `18px 18px 0 ${C.page}` }}
				>
					{words[w]}
				</SlamText>
			</AbsoluteFill>
			<Flash at={wordAt} dur={3} max={0.45} />
		</AbsoluteFill>
	);
};

// ---- D: rapid-fire rounds (beats 12–14) --------------------------------------
const RapidRounds: React.FC<{ f: number }> = ({ f }) => {
	const { vertical: V } = useLayout();
	const k = Math.min(3, Math.floor(f / fOf(0.5)));
	const at = k * fOf(0.5);
	const bgs = [C.live, C.page, C.accent, C.page];
	const fgs = ["#fff", "#fff", C.page, C.accent];
	return (
		<AbsoluteFill style={{ backgroundColor: bgs[k] }}>
			<Glitch intensity={pulse(f, at, 2) * 0.9} seed={`rr${k}`}>
				<Stripes
					bg={bgs[k]}
					color={k === 0 ? C.page : C.live}
					opacity={0.18}
					speed={20}
				/>
				<Camera punch={0.08 * pulse(f, at, 3)} seed="rr" shake={10}>
					<AbsoluteFill
						style={{ alignItems: "center", justifyContent: "center" }}
					>
						<SlamText
							at={at}
							color={fgs[k]}
							from={1.8}
							key={k}
							size={V ? 230 : 330}
						>
							Round {k + 6}
						</SlamText>
					</AbsoluteFill>
				</Camera>
			</Glitch>
		</AbsoluteFill>
	);
};

/** Beats 46–60: rounds stack, the feed flips, many streams, rapid fire. */
export const MontageScene: React.FC<{ dur: number }> = ({ dur }) => {
	const f = useCurrentFrame();
	if (f < fOf(4)) {
		return (
			<Shot dur={fOf(4)} enter="whip-left" frames={4}>
				<RoundsStack f={f} />
			</Shot>
		);
	}
	if (f < fOf(8)) {
		return (
			<Shot
				dur={fOf(4)}
				enter="whip-up"
				exit="zoom"
				frames={4}
				start={Math.round(fOf(4))}
			>
				<HomeFeed f={f - Math.round(fOf(4))} />
			</Shot>
		);
	}
	if (f < fOf(12)) {
		return <MultiStream f={f - Math.round(fOf(8))} />;
	}
	return (
		<Shot dur={dur - Math.round(fOf(12))} start={Math.round(fOf(12))}>
			<RapidRounds f={f - Math.round(fOf(12))} />
		</Shot>
	);
};
