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
        <h2 className="text-sm font-semibold tracking-wider text-zinc-100">
          CURRENT STREAM
        </h2>

        {activeStream?.isLive && (
          <div className="flex items-center gap-2 rounded-lg bg-green-600 px-2 py-1">
            <span className="size-1.5 rounded-full bg-zinc-100" />

            <span className="text-[10px] font-semibold text-zinc-100">
              LIVE
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {activeStream?.platform === "youtube" && (
              <SiYoutube color="#FF0000" size={40} />
            )}

            {activeStream?.platform === "kick" && (
              <SiKick color="#53FC18" size={40} />
            )}

            {activeStream?.platform === "twitch" && (
              <SiTwitch color="#9146FF" size={40} />
            )}

            <span className="text-sm font-medium text-zinc-100 capitalize">
              {activeStream?.platform}
            </span>
          </div>

          <a
            className="border-b border-zinc-300 text-xs text-zinc-300 hover:text-emerald-400"
            href={activeStream?.url}
            rel="noopener noreferrer"
            target="_blank"
          >
            Open stream ↗
          </a>
        </div>

        <h3 className="text-lg leading-snug font-semibold">
          {activeStream?.title ?? "Title unavailable"}
        </h3>

        <div className="flex flex-col gap-4 border-t border-zinc-800 pt-4">
          {activeStream?.channelName && (
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-zinc-800">
                <FiUser className="size-5 text-emerald-400" />
              </div>

              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-zinc-200">Channel</span>

                <span className="text-base font-semibold text-zinc-100">
                  {activeStream.channelName}
                </span>
              </div>
            </div>
          )}

          {activeStream?.viewerCount != null && (
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-zinc-800">
                <FiEye className="size-5 text-emerald-400" />
              </div>

              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-zinc-200">Watching now</span>

                <span className="text-base font-semibold text-emerald-400 tabular-nums">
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
