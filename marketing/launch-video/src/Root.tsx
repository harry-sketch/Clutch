import "./style.css";
import "./fonts";
import { Composition } from "remotion";
import { DURATION, FPS } from "./beat";
import { Video, type VideoProps } from "./Video";

const defaults: VideoProps = {
	orientation: "landscape",
	showBeatGrid: false,
	music: "music.mp3",
	musicVolume: 1,
	sfx: true,
};

export const RemotionRoot: React.FC = () => (
	<>
		<Composition
			component={Video}
			defaultProps={defaults}
			durationInFrames={DURATION}
			fps={FPS}
			height={1080}
			id="ClutchLaunch"
			width={1920}
		/>
		<Composition
			component={Video}
			defaultProps={{ ...defaults, orientation: "vertical" as const }}
			durationInFrames={DURATION}
			fps={FPS}
			height={1920}
			id="ClutchLaunchVertical"
			width={1080}
		/>
	</>
);
