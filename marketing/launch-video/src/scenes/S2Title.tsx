import { AbsoluteFill, useCurrentFrame } from "remotion";
import { COPY } from "../copy";
import { Stripes } from "../fx/Backgrounds";
import { Camera } from "../fx/Camera";
import { beatPulse, fOf, pulse } from "../fx/easing";
import { Flash } from "../fx/Flash";
import { Glitch } from "../fx/Glitch";
import { Shot } from "../fx/Shot";
import { SlamText, Ticker } from "../fx/Text";
import { useLayout } from "../layout";
import { LogoBlock, OnAir } from "../product/Logo";
import { C } from "../theme";

const WORD_BG = [C.page, C.live, C.page, C.accent];
const WORD_FG = ["#fff", "#fff", "#fff", C.page];

/** Beats 8–14: one giant word per beat, then the full lockup. */
export const TitleSlam: React.FC<{ dur: number }> = ({ dur }) => {
	const f = useCurrentFrame();
	const { vertical: V } = useLayout();
	const word = Math.floor(f / fOf(1));

	if (word < 4) {
		const at = fOf(word);
		return (
			<AbsoluteFill style={{ backgroundColor: WORD_BG[word] }}>
				<Stripes
					bg={WORD_BG[word]}
					color={word === 1 ? C.page : C.live}
					opacity={0.14}
					speed={14}
				/>
				<Camera
					punch={0.05 * pulse(f, at, 4)}
					seed={`w${word}`}
					shake={8 * pulse(f, at, 5)}
				>
					<AbsoluteFill
						style={{ alignItems: "center", justifyContent: "center" }}
					>
						<SlamText
							at={at}
							color={WORD_FG[word]}
							size={V ? (word === 1 ? 250 : 300) : 460}
						>
							{COPY.title[word]}
						</SlamText>
					</AbsoluteFill>
				</Camera>
				<Flash at={at} dur={3} max={0.6} />
			</AbsoluteFill>
		);
	}

	const at = fOf(4);
	const size = V ? 210 : 230;
	return (
		<Shot dur={dur} exit="whip-left">
			<Glitch intensity={pulse(f, at, 2) * 0.8} seed="title">
				<Stripes opacity={0.22} speed={6} />
				<Camera punch={0.04 * beatPulse(f, 4)} scale={1 + (f - at) * 0.002}>
					<AbsoluteFill
						style={{ alignItems: "center", justifyContent: "center", gap: 10 }}
					>
						<div
							style={{
								display: "flex",
								alignItems: "center",
								gap: 28,
								marginBottom: 20,
							}}
						>
							<LogoBlock size={V ? 64 : 58} />
							<OnAir pulse={beatPulse(f, 6)} size={V ? 38 : 34} />
						</div>
						{V ? (
							<>
								<SlamText at={at} from={1.6} size={size}>
									EVERY
								</SlamText>
								<SlamText at={at} from={1.6} size={size}>
									MOMENT
								</SlamText>
								<SlamText at={at} from={1.6} size={size}>
									IS A
								</SlamText>
								<SlamText
									at={at}
									bg={C.accent}
									color={C.page}
									from={1.6}
									size={size}
								>
									MARKET.
								</SlamText>
							</>
						) : (
							<>
								<SlamText at={at} from={1.6} size={size}>
									EVERY MOMENT
								</SlamText>
								<div style={{ display: "flex", gap: 40, alignItems: "center" }}>
									<SlamText at={at} from={1.6} size={size}>
										IS A
									</SlamText>
									<SlamText
										at={at}
										bg={C.accent}
										color={C.page}
										from={1.6}
										size={size}
									>
										MARKET.
									</SlamText>
								</div>
							</>
						)}
					</AbsoluteFill>
				</Camera>
				<div
					style={{
						position: "absolute",
						left: 0,
						right: 0,
						bottom: V ? 140 : 60,
					}}
				>
					<Ticker
						height={V ? 64 : 56}
						items={COPY.tickerItems}
						size={V ? 34 : 30}
						speed={12}
					/>
				</div>
			</Glitch>
			<Flash at={at} dur={4} />
		</Shot>
	);
};
