import {
	AbsoluteFill,
	Easing,
	interpolate,
	random,
	useCurrentFrame,
} from "remotion";
import { COPY } from "../copy";
import { Camera } from "../fx/Camera";
import { beatPulse, clamp, fOf, pulse, ramp, slam } from "../fx/easing";
import { Flash } from "../fx/Flash";
import { Glitch } from "../fx/Glitch";
import { RollingNumber, SlamText } from "../fx/Text";
import { useLayout } from "../layout";
import { Icon } from "../product/Product";
import { ChatChip } from "../stream/Chat";
import { Player } from "../stream/Player";
import type { StreamKind } from "../stream/SyntheticStream";
import { C, DISPLAY } from "../theme";

const KINDS: StreamKind[] = [
	"arena",
	"racer",
	"stage",
	"desk",
	"orbit",
	"arena",
	"stage",
	"racer",
];

/** Beats 0–8: wall of live tiles, chat flying, viewer counter spinning up. */
export const ColdOpen: React.FC<{ dur: number }> = () => {
	const f = useCurrentFrame();
	const { width: W, height: H, vertical: V } = useLayout();

	const cols = V ? 2 : 3;
	const rows = V ? 4 : 2;
	const gap = 14;
	const pad = V ? 28 : 40;
	const tw = (W - pad * 2 - gap * (cols - 1)) / cols;
	const th = (tw * 9) / 16;
	const gridH = rows * th + (rows - 1) * gap;
	const top = (H - gridH) / 2;

	// Push into tile 0 between beats 4 and 6.
	const push = ramp(f, fOf(4), fOf(6), Easing.in(Easing.cubic));
	const camScale = 1 + 0.06 * ramp(f, 0, fOf(4)) + push * 1.8;
	const originX = pad + tw / 2;
	const originY = top + th / 2;
	const punch = 0.035 * beatPulse(f, 4);

	const showWords = f >= fOf(6);
	const glitch = pulse(f, fOf(6) - 3, 3) + pulse(f, fOf(5.5), 2) * 0.6;

	// Viewer counter: 12,480 → 49,812 over beats 3–6.
	const vT = interpolate(f, [fOf(3), fOf(6)], [0, 1], {
		...clamp,
		easing: Easing.inOut(Easing.cubic),
	});
	const viewers = 12480 + (COPY.startViewers - 12480) * vT;

	return (
		<AbsoluteFill style={{ backgroundColor: C.page }}>
			{!showWords && (
				<Glitch intensity={glitch} seed="cold">
					<Camera
						origin={`${originX}px ${originY}px`}
						punch={punch}
						scale={camScale}
						seed="cold"
						shake={push * 10}
					>
						{Array.from({ length: cols * rows }, (_, i) => {
							const c = i % cols;
							const r = Math.floor(i / cols);
							const at = fOf(i * 0.5);
							if (f < at) return null;
							const pop = slam(f, at, 1.35, 6);
							const flash = pulse(f, at, 2);
							return (
								<div
									key={i}
									style={{
										position: "absolute",
										left: pad + c * (tw + gap),
										top: top + r * (th + gap),
										width: tw,
										height: th,
										transform: `scale(${pop})`,
									}}
								>
									<Player
										kind={KINDS[i % KINDS.length]}
										livePulse={beatPulse(f, 5)}
										seed={`tile-${i}`}
										style={{ width: "100%", height: "100%" }}
										t={f + i * 40}
										ui={V ? 1.1 : 1.15}
										viewers={Math.floor(
											2000 + random(`v${i}`) * 40000 + f * (12 + i * 5),
										)}
									/>
									<AbsoluteFill
										style={{ backgroundColor: "#fff", opacity: flash * 0.8 }}
									/>
								</div>
							);
						})}
					</Camera>

					{/* Chat flying across the wall. */}
					{COPY.chat.map(([user, text], k) => {
						const at = fOf(1.5 + k * 0.33);
						const life = 46;
						if (f < at || f > at + life) return null;
						const p = (f - at) / life;
						const size = 34 + random(`cs${k}`) * 22;
						const y = 0.1 + random(`cy${k}`) * 0.8;
						const x = interpolate(p, [0, 1], [W + 40, -W * 0.7], {
							easing: Easing.out(Easing.quad),
						});
						return (
							<div
								key={k}
								style={{
									position: "absolute",
									left: x,
									top: y * H,
									transform: `rotate(${(random(`cr${k}`) - 0.5) * 6}deg) scale(${slam(f, at, 1.6, 5)})`,
								}}
							>
								<ChatChip i={k} size={size} text={text} user={user} />
							</div>
						);
					})}

					{/* Viewer counter. */}
					{f >= fOf(3) && (
						<AbsoluteFill
							style={{ alignItems: "center", justifyContent: "center" }}
						>
							<div
								style={{
									display: "flex",
									flexDirection: "column",
									alignItems: "flex-start",
									transform: `scale(${slam(f, fOf(3), 2.2, 7) * (1 + 0.05 * beatPulse(f, 4))})`,
								}}
							>
								<div
									style={{
										backgroundColor: C.page,
										color: C.muted,
										fontFamily: '"Barlow Condensed"',
										fontWeight: 700,
										fontSize: V ? 34 : 40,
										letterSpacing: "0.2em",
										padding: "6px 18px",
									}}
								>
									WATCHING NOW
								</div>
								<div
									style={{
										display: "flex",
										alignItems: "center",
										gap: 24,
										backgroundColor: C.viewers,
										padding: V ? "18px 30px" : "20px 36px",
										color: "#fff",
										boxShadow: "16px 16px 0 #070b16",
									}}
								>
									<Icon.Eye size={V ? 90 : 120} />
									<RollingNumber size={V ? 150 : 200} value={viewers} />
								</div>
							</div>
						</AbsoluteFill>
					)}
				</Glitch>
			)}

			{/* Kinetic chat quotes on half-beats. */}
			{showWords && (
				<AbsoluteFill
					style={{
						alignItems: "center",
						justifyContent: "center",
						backgroundColor:
							f < fOf(7) ? C.page : f < fOf(7.5) ? C.accent : C.live,
					}}
				>
					<Camera punch={0.06 * beatPulse(f, 3, 0.5)} seed="w" shake={6}>
						<AbsoluteFill
							style={{ alignItems: "center", justifyContent: "center" }}
						>
							{f < fOf(7) ? (
								<SlamText at={fOf(6)} size={V ? 260 : 380}>
									CLUTCH??
								</SlamText>
							) : f < fOf(7.5) ? (
								<SlamText at={fOf(7)} color={C.page} size={V ? 300 : 420}>
									NO WAY
								</SlamText>
							) : (
								<div style={{ textAlign: "center" }}>
									<SlamText
										at={fOf(7.5)}
										size={V ? 150 : 220}
										style={{ fontFamily: DISPLAY }}
									>
										HE HITS IT
									</SlamText>
								</div>
							)}
						</AbsoluteFill>
					</Camera>
				</AbsoluteFill>
			)}
			<Flash at={fOf(6)} dur={4} />
			<Flash at={fOf(7)} dur={3} max={0.7} />
			<Flash at={fOf(7.5)} dur={3} max={0.7} />
			<Flash at={0} color={C.live} dur={5} max={0.9} />
		</AbsoluteFill>
	);
};
