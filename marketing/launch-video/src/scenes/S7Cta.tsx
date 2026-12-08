import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { COPY } from "../copy";
import { Stripes } from "../fx/Backgrounds";
import { Camera } from "../fx/Camera";
import { beatPulse, clamp, fOf, pulse, ramp, slam } from "../fx/easing";
import { Flash } from "../fx/Flash";
import { Glitch } from "../fx/Glitch";
import { SlamText, Ticker } from "../fx/Text";
import { useLayout } from "../layout";
import { LogoBlock, OnAir } from "../product/Logo";
import { Icon } from "../product/Product";
import { C, DISPLAY, SANS } from "../theme";

/** Beats 60–76: logo slam, BET THE MOMENT., Solana, Add to Chrome. */
export const CtaScene: React.FC<{ dur: number }> = ({ dur }) => {
	const f = useCurrentFrame();
	const { vertical: V } = useLayout();

	const logoSettle = ramp(f, fOf(2), fOf(2) + 8, Easing.inOut(Easing.cubic));
	const logoSize = (V ? 230 : 250) * (1 - logoSettle * 0.55);
	const tagAt = fOf(2);
	const chainAt = fOf(4);
	const ctaAt = fOf(6);
	const fadeOut = interpolate(f, [dur - 8, dur], [0, 1], clamp);

	return (
		<AbsoluteFill style={{ backgroundColor: C.page }}>
			<Glitch intensity={pulse(f, 0, 3) + pulse(f, tagAt, 2) * 0.5} seed="cta">
				<Stripes opacity={0.12 + 0.08 * beatPulse(f, 5)} speed={4} />
				<Camera
					punch={0.025 * beatPulse(f, 4) + 0.07 * pulse(f, 0, 5)}
					seed="cta"
					shake={10 * pulse(f, 0, 6)}
				>
					<AbsoluteFill
						style={{
							alignItems: "center",
							justifyContent: "center",
							flexDirection: "column",
							gap: V ? 34 : 26,
						}}
					>
						<div
							style={{
								display: "flex",
								alignItems: "center",
								gap: logoSize * 0.3,
								transform: `scale(${slam(f, 0, 2.6, 8)})`,
							}}
						>
							<LogoBlock size={logoSize} />
							<OnAir pulse={beatPulse(f, 6)} size={logoSize * 0.34} />
						</div>

						{f >= tagAt && (
							<div
								style={{
									display: "flex",
									flexDirection: V ? "column" : "row",
									alignItems: "center",
									gap: V ? 0 : 36,
								}}
							>
								<SlamText at={tagAt} size={V ? 200 : 210}>
									{COPY.tagline[0]}
								</SlamText>
								<SlamText
									at={tagAt + fOf(1)}
									bg={C.accent}
									color={C.page}
									size={V ? 200 : 210}
								>
									{COPY.tagline[1]}
								</SlamText>
							</div>
						)}

						{f >= chainAt && (
							<div
								style={{
									display: "flex",
									alignItems: "center",
									gap: 18,
									transform: `translateY(${(1 - ramp(f, chainAt, chainAt + 6)) * 40}px)`,
									opacity: ramp(f, chainAt, chainAt + 4),
								}}
							>
								<span
									style={{
										fontFamily: DISPLAY,
										fontSize: V ? 64 : 60,
										color: "#fff",
										textTransform: "uppercase",
									}}
								>
									{COPY.chain}
								</span>
								<span
									style={{
										backgroundColor: C.viewers,
										color: "#fff",
										fontFamily: SANS,
										fontWeight: 700,
										fontSize: V ? 32 : 30,
										letterSpacing: "0.16em",
										padding: "6px 16px",
										textTransform: "uppercase",
									}}
								>
									{COPY.network}
								</span>
							</div>
						)}

						{f >= ctaAt && (
							<div
								style={{
									display: "flex",
									flexDirection: "column",
									alignItems: "center",
									gap: 18,
									marginTop: V ? 30 : 14,
									transform: `scale(${slam(f, ctaAt, 1.8, 7)})`,
								}}
							>
								<div
									style={{
										display: "flex",
										alignItems: "center",
										gap: 22,
										backgroundColor: C.accent,
										color: C.page,
										fontFamily: SANS,
										fontWeight: 700,
										fontSize: V ? 58 : 52,
										letterSpacing: "0.12em",
										textTransform: "uppercase",
										padding: V ? "24px 56px" : "20px 50px",
										boxShadow: `12px 12px 0 ${C.live}`,
										transform: `scale(${1 + 0.04 * beatPulse(f, 5)})`,
									}}
								>
									{COPY.cta}
									<Icon.Arrow size={V ? 56 : 50} />
								</div>
								<div
									style={{
										fontFamily: SANS,
										fontWeight: 700,
										fontSize: V ? 46 : 42,
										letterSpacing: "0.2em",
										color: "#fff",
										textTransform: "uppercase",
									}}
								>
									{COPY.url}
								</div>
							</div>
						)}
					</AbsoluteFill>
				</Camera>

				{f >= chainAt && (
					<div
						style={{
							position: "absolute",
							left: 0,
							right: 0,
							bottom: V ? 160 : 70,
						}}
					>
						<Ticker
							height={V ? 62 : 52}
							items={COPY.tickerItems}
							size={V ? 32 : 28}
							speed={10}
						/>
					</div>
				)}
				{f >= ctaAt && (
					<div
						style={{
							position: "absolute",
							left: 0,
							right: 0,
							bottom: V ? 80 : 22,
							textAlign: "center",
							fontFamily: SANS,
							fontWeight: 600,
							fontSize: V ? 24 : 22,
							color: C.muted,
							opacity: ramp(f, ctaAt + 4, ctaAt + 12),
							padding: "0 40px",
						}}
					>
						{COPY.finePrint}
					</div>
				)}
			</Glitch>
			<Flash at={0} dur={6} />
			<Flash at={tagAt} dur={3} max={0.5} />
			<Flash at={tagAt + fOf(1)} color={C.accent} dur={3} max={0.5} />
			<Flash at={ctaAt} dur={3} max={0.4} />
			<AbsoluteFill style={{ backgroundColor: "#000", opacity: fadeOut }} />
		</AbsoluteFill>
	);
};
