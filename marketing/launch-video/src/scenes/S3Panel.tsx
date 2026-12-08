import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { COPY } from "../copy";
import { GridBg } from "../fx/Backgrounds";
import { Camera } from "../fx/Camera";
import { beatPulse, clamp, fOf, pulse, ramp, slam } from "../fx/easing";
import { Flash } from "../fx/Flash";
import { Shot } from "../fx/Shot";
import { useLayout } from "../layout";
import { LowerThird } from "../product/LowerThird";
import { Icon, Product } from "../product/Product";
import {
	PanelHeader,
	PanelInsights,
	PanelMarket,
	PanelStreamCard,
} from "../product/SidePanel";
import { ChatChip } from "../stream/Chat";
import { Player } from "../stream/Player";
import { C, SANS } from "../theme";

const KEYWORDS = /52K|hits it|viewers|ODDS|yes/i;

/** Beats 14–24: side panel slides onto a live stream, AI reads chat, market drops. */
export const PanelScene: React.FC<{ dur: number }> = ({ dur }) => {
	const f = useCurrentFrame();
	const { width: W, height: H, vertical: V } = useLayout();

	const viewers = interpolate(f, [0, dur], [COPY.startViewers, 50410], clamp);

	// Layout.
	const player = V
		? { x: 0, y: 150, w: W, h: (W * 9) / 16 }
		: { x: 50, y: 150, w: 1180, h: (1180 * 9) / 16 };
	const panelScale = V ? 2.2 : 1.55;
	const panelCssW = V ? 470 : 400;
	const panel = V
		? {
				x: (W - panelCssW * panelScale) / 2,
				y: player.y + player.h + 290,
				h: H - (player.y + player.h + 290),
			}
		: { x: W - panelCssW * panelScale - 50, y: 0, h: H };

	// Panel slides in from the right with overshoot.
	const slideIn = interpolate(f, [0, fOf(0.75)], [1, 0], {
		...clamp,
		easing: Easing.out(Easing.back(1.6)),
	});
	const panelX = panel.x + slideIn * (V ? 0 : W * 0.6);
	const panelY = panel.y + slideIn * (V ? H * 0.6 : 0);

	// AI insight reveal and market drop.
	const reveal = ramp(f, fOf(3), fOf(4.5));
	const dropAt = fOf(5);
	const drop = f < dropAt ? 0 : slam(f, dropAt, 0, 8);
	const scroll = ramp(f, dropAt, dropAt + 10, Easing.inOut(Easing.cubic));

	// AI scan beam over chat.
	const scanP = interpolate(f, [fOf(1.5), fOf(4.5)], [0, 1], clamp);
	const scanning = f >= fOf(1.5) && f < fOf(4.6);

	// Camera pushes toward the lower third after the drop.
	const push = ramp(f, fOf(6), dur, Easing.inOut(Easing.cubic));
	const camScale = 1 + push * (V ? 0.25 : 0.32);
	const origin = V
		? `50% ${player.y + player.h}px`
		: `${player.x + player.w * 0.3}px ${player.y + player.h}px`;

	const chatX = player.x + player.w - (V ? 470 : 470);
	const chatLines = COPY.chat.slice(0, 9);
	const visibleChat = chatLines.filter((_, k) => f >= fOf(0.6 + k * 0.4));

	const yesOdds = 0.5 + 0.04 * Math.sin(f / 6);

	return (
		<Shot dur={dur} enter="whip-left" exit="zoom">
			<GridBg />
			<Camera
				origin={origin}
				punch={0.025 * beatPulse(f, 4) + 0.05 * pulse(f, dropAt, 5)}
				scale={camScale}
				seed="panel"
				shake={6 * pulse(f, dropAt, 4)}
			>
				{/* Player */}
				<div
					style={{
						position: "absolute",
						left: player.x,
						top: player.y,
						width: player.w,
						height: player.h,
					}}
				>
					<Player
						kind="arena"
						livePulse={beatPulse(f, 6)}
						style={{ width: "100%", height: "100%" }}
						t={f + 200}
						ui={V ? 1.4 : 1.4}
						viewers={viewers}
					>
						{/* Chat column + AI scan */}
						<AbsoluteFill
							style={{
								left: chatX - player.x,
								width: V ? 470 : 470,
								background:
									"linear-gradient(90deg, rgba(7,11,22,0) 0%, rgba(7,11,22,0.85) 22%)",
							}}
						>
							<div
								style={{
									position: "absolute",
									left: 40,
									right: 16,
									bottom: V ? 16 : 20,
									display: "flex",
									flexDirection: "column",
									gap: 8,
									alignItems: "flex-start",
								}}
							>
								{visibleChat.map(([user, text], k) => {
									const lineY =
										1 - (visibleChat.length - k) / (visibleChat.length + 1);
									const hit = KEYWORDS.test(text) && scanP > lineY - 0.05;
									return (
										<ChatChip
											highlight={scanning && hit ? 1 : 0}
											i={k}
											key={k}
											size={V ? 24 : 26}
											style={{
												transform: `translateX(${(1 - ramp(f, fOf(0.6 + k * 0.4), fOf(0.6 + k * 0.4) + 4)) * 60}px)`,
											}}
											text={text}
											user={user}
										/>
									);
								})}
							</div>
							{scanning && (
								<div
									style={{
										position: "absolute",
										left: 30,
										right: 0,
										top: `${scanP * 100}%`,
										height: 6,
										backgroundColor: C.accent,
										boxShadow: `0 0 30px 8px rgba(245,217,10,0.6)`,
									}}
								/>
							)}
						</AbsoluteFill>
					</Player>
					{scanning && (
						<div
							style={{
								position: "absolute",
								left: chatX - player.x + 40,
								top: V ? -54 : -58,
								display: "flex",
								alignItems: "center",
								gap: 10,
								backgroundColor: C.viewers,
								color: "#fff",
								fontFamily: SANS,
								fontWeight: 700,
								fontSize: V ? 28 : 30,
								letterSpacing: "0.16em",
								padding: "6px 16px",
								opacity: 0.6 + 0.4 * beatPulse(f, 5, 0.5),
							}}
						>
							<Icon.Zap size={28} /> AI READING CHAT
						</div>
					)}
				</div>

				{/* Lower third drops onto the player */}
				{f >= dropAt && (
					<div
						style={{
							position: "absolute",
							left: V ? 24 : player.x + 40,
							width: V ? W - 48 : player.w * 0.72,
							top: V ? player.y + player.h - 40 : player.y + player.h - 170,
							transform: `translateY(${(1 - drop) * -260}px)`,
							opacity: Math.min(1, drop * 3),
						}}
					>
						<LowerThird
							closes="09:00"
							highlight={f < dropAt + 4}
							question={COPY.question}
							scale={V ? 1.25 : 1.1}
							yes={yesOdds}
						/>
					</div>
				)}
			</Camera>

			{/* Extension side panel */}
			<div
				style={{
					position: "absolute",
					left: panelX,
					top: panelY,
					height: panel.h,
					width: panelCssW * panelScale,
					overflow: "hidden",
					backgroundColor: C.page,
					borderLeft: V ? undefined : `2px solid ${C.lineStrong}`,
					borderTop: V ? `2px solid ${C.lineStrong}` : undefined,
					boxShadow: "-30px 0 60px rgba(0,0,0,0.6)",
				}}
			>
				<Product scale={panelScale} width={panelCssW}>
					<main
						className="bg-page flex flex-col gap-6 p-4 text-white"
						style={{ transform: `translateY(${-scroll * (V ? 420 : 360)}px)` }}
					>
						<PanelHeader pulse={beatPulse(f, 6)} />
						<PanelStreamCard
							channel={COPY.channel}
							title={COPY.streamTitle}
							viewers={viewers}
						/>
						<PanelInsights
							events={[
								"Viewer count climbing fast",
								"Chat calling a 52K finish",
							]}
							reveal={reveal}
							sentiment="Hyped"
							topics={["viewer surge", "clutch play", "52K"]}
						/>
						{f >= dropAt && (
							<PanelMarket closes="Today · 10:00" question={COPY.question} />
						)}
					</main>
				</Product>
			</div>
			<Flash at={dropAt} color={C.accent} dur={4} max={0.55} />
			<Flash at={fOf(3)} dur={3} max={0.35} />
		</Shot>
	);
};
