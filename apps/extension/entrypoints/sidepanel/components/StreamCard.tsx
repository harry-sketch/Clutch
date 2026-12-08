import type { IStreamContext } from "@phix/shared";
import { FiEye, FiUser } from "react-icons/fi";
import { SiKick, SiTwitch, SiYoutube } from "react-icons/si";

interface Props {
  activeStream: IStreamContext | null;
}

const StreamCard: React.FC<Props> = ({ activeStream }) => {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="border-live font-display border-l-4 pl-3 text-2xl leading-none font-normal text-white uppercase">
          Current Stream
        </h2>

        {activeStream?.isLive && (
          <div className="bg-live flex items-center gap-2 px-2.5 py-1">
            <span className="size-2 rounded-full bg-white motion-safe:animate-pulse" />

            <span className="text-xs font-bold tracking-[0.14em] text-white">
              LIVE
            </span>
          </div>
        )}
      </div>

      <div className="bg-surface flex flex-col">
        <div className="flex items-stretch justify-between gap-3">
          <div className="bg-live flex items-center gap-2 px-2.5 py-1.5">
            {activeStream?.platform === "youtube" && (
              <SiYoutube color="#ffffff" size={18} />
            )}

            {activeStream?.platform === "kick" && (
              <SiKick color="#ffffff" size={18} />
            )}

            {activeStream?.platform === "twitch" && (
              <SiTwitch color="#ffffff" size={18} />
            )}

            <span className="text-xs font-bold tracking-[0.14em] text-white uppercase">
              {activeStream?.platform}
            </span>
          </div>

          <a
            className="text-accent flex min-h-11 items-center px-3 text-sm font-bold tracking-[0.12em] uppercase underline-offset-4 hover:text-white hover:underline"
            href={activeStream?.url}
            rel="noopener noreferrer"
            target="_blank"
          >
            Open stream ↗
          </a>
        </div>

        <h3 className="font-display text-page bg-white px-3 py-2.5 text-xl leading-tight font-normal uppercase">
          {activeStream?.title ?? "Title unavailable"}
        </h3>

        <div className="flex flex-col gap-4 p-4">
          {activeStream?.channelName && (
            <div className="flex items-center gap-3">
              <div className="bg-surface-2 flex size-10 shrink-0 items-center justify-center">
                <FiUser className="text-accent size-5" />
              </div>

              <div className="flex flex-col gap-0.5">
                <span className="text-muted text-xs font-bold tracking-[0.14em] uppercase">
                  Channel
                </span>

                <span className="text-base font-bold text-white">
                  {activeStream.channelName}
                </span>
              </div>
            </div>
          )}

          {activeStream?.viewerCount != null && (
            <div className="flex items-center gap-3">
              <div className="bg-viewers flex size-10 shrink-0 items-center justify-center">
                <FiEye className="size-5 text-white" />
              </div>

              <div className="flex flex-col gap-0.5">
                <span className="text-muted text-xs font-bold tracking-[0.14em] uppercase">
                  Watching now
                </span>

                <span className="font-display text-viewers-ink text-2xl leading-none tabular-nums">
                  {activeStream.viewerCount.toLocaleString()}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default StreamCard;
