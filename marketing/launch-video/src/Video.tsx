import {
	AbsoluteFill,
	Audio,
	Sequence,
	staticFile,
	useCurrentFrame,
} from "remotion";
import { b, DURATION, FPB, FPS, SECTIONS } from "./beat";
import { GlitchDefs } from "./fx/Glitch";
import { Scanlines } from "./fx/Overlays";
import { type Orientation, OrientationContext } from "./layout";
import { ColdOpen } from "./scenes/S1ColdOpen";
import { TitleSlam } from "./scenes/S2Title";
import { PanelScene } from "./scenes/S3Panel";
import { TradeScene } from "./scenes/S4Trade";
import { ResolveScene } from "./scenes/S5Resolve";
import { MontageScene } from "./scenes/S6Montage";
import { CtaScene } from "./scenes/S7Cta";
import { CUES, SFX_LENGTH_SECONDS } from "./sfx";
import { C } from "./theme";

/** Overall level of the effects bed under the music. */
const SFX_GAIN = 0.75;

export type VideoProps = {
	orientation: Orientation;
	/** Overlay beat/bar counter (for timing music in the Studio). */
	showBeatGrid: boolean;
	/** Music file in public/ (e.g. "music.mp3"). Empty = no music. */
	music: string;
	/** Music level, 0–1. */
	musicVolume: number;
	/** Play the synthesized sound effects (public/sfx/). */
	sfx: boolean;
};

const scenes = [
	{ key: "coldOpen", C: ColdOpen },
	{ key: "title", C: TitleSlam },
	{ key: "panel", C: PanelScene },
	{ key: "trade", C: TradeScene },
	{ key: "resolve", C: ResolveScene },
	{ key: "montage", C: MontageScene },
	{ key: "cta", C: CtaScene },
] as const;

const BeatGrid: React.FC = () => {
	const frame = useCurrentFrame();
	const beat = Math.floor(frame / FPB);
	const onBeat = frame - Math.round(beat * FPB) < 3;
	return (
		<div
			style={{
				position: "absolute",
				right: 20,
				top: 20,
				padding: "6px 12px",
				fontFamily: "monospace",
				fontSize: 26,
				color: onBeat ? C.page : "#fff",
				backgroundColor: onBeat ? C.accent : "rgba(0,0,0,0.6)",
				zIndex: 100,
			}}
		>
			bar {Math.floor(beat / 4) + 1} · beat {(beat % 4) + 1} · #{beat} · f
			{frame}
		</div>
	);
};

export const Video: React.FC<VideoProps> = ({
	orientation,
	showBeatGrid,
	music,
	musicVolume,
	sfx,
}) => (
	<OrientationContext.Provider value={orientation}>
		<AbsoluteFill style={{ backgroundColor: C.page, overflow: "hidden" }}>
			<GlitchDefs />
			{scenes.map(({ key, C: Scene }) => {
				const [start, end] = SECTIONS[key];
				return (
					<Sequence
						durationInFrames={b(end) - b(start)}
						from={b(start)}
						key={key}
						name={key}
					>
						<Scene dur={b(end) - b(start)} />
					</Sequence>
				);
			})}
			<Scanlines />
			{showBeatGrid && <BeatGrid />}
			{music ? <Audio src={staticFile(music)} volume={musicVolume} /> : null}
			{sfx &&
				CUES.map((c, i) => {
					const from = b(c.beat);
					const len = Math.min(
						Math.ceil(SFX_LENGTH_SECONDS[c.sfx] * FPS) + 1,
						DURATION - from,
					);
					return (
						<Sequence
							durationInFrames={len}
							from={from}
							key={`${c.sfx}-${i}`}
							layout="none"
							name={`sfx:${c.sfx}`}
						>
							<Audio
								src={staticFile(`sfx/${c.sfx}.wav`)}
								volume={c.volume * SFX_GAIN}
							/>
						</Sequence>
					);
				})}
		</AbsoluteFill>
	</OrientationContext.Provider>
);
