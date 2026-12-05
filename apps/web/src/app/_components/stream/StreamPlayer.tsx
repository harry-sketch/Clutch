import type { TPlatform } from "@phix/shared";

interface Props {
  platform: TPlatform;
  identifier: string;
}

const StreamPlayer: React.FC<Props> = ({ identifier, platform }) => (
  <div className="relative flex aspect-video shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-800 bg-black lg:aspect-auto lg:max-h-[55vh] lg:min-h-0 lg:flex-1">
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
      <p className="text-sm text-zinc-400">
        Stream player is not supported for {platform} yet.
      </p>
    )}
  </div>
);

export default StreamPlayer;
