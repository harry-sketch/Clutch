import {
	AbsoluteFill,
	Audio,
	Sequence,
	staticFile,
	useCurrentFrame,
} from "remotion";
import { b, FPB, SECTIONS } from "./beat";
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
import { C } from "./theme";

export type VideoProps = {
	orientation: Orientation;
	/** Overlay beat/bar counter (for timing music in the Studio). */
	showBeatGrid: boolean;
	/** Optional music file in public/, e.g. "music.mp3". Empty = silent. */
	music: string;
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
			{music ? <Audio src={staticFile(music)} /> : null}
		</AbsoluteFill>
	</OrientationContext.Provider>
);
