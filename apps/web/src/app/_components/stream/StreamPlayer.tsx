import type { TPlatform } from "@phix/shared";

interface Props {
	platform: TPlatform;
	identifier: string;
}

const StreamPlayer: React.FC<Props> = ({ identifier, platform }) => (
	<div className="relative flex aspect-video shrink-0 items-center justify-center overflow-hidden bg-black lg:aspect-auto lg:max-h-[55vh] lg:min-h-0 lg:flex-1">
		{platform === "youtube" ? (
			<iframe
				allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
				allowFullScreen
				className="absolute inset-0 h-full w-full border-0"
				referrerPolicy="strict-origin-when-cross-origin"
				src={`https://www.youtube.com/embed/${encodeURIComponent(identifier)}`}
				title="YouTube Livestream"
			/>
		) : (
			<p className="text-muted px-4 text-center text-base font-semibold tracking-wider uppercase">
				Stream player is not supported for {platform} yet.
			</p>
		)}
	</div>
);

export default StreamPlayer;
