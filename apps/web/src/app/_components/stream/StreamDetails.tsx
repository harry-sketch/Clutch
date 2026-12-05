import type { IStream } from "@phix/shared";
import { FiUsers } from "react-icons/fi";

interface Props {
  stream: IStream | null;
}

const StreamDetails: React.FC<Props> = ({ stream }) => (
  <div className="flex shrink-0 flex-col gap-3 sm:gap-4">
    <h1 className="text-lg font-semibold tracking-tight sm:text-xl xl:text-2xl">
      {stream?.title ?? "Stream Title"}
    </h1>

    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-sm font-bold text-emerald-400 sm:size-11">
          {stream?.channelName?.slice(0, 2).toUpperCase() ?? "YT"}
        </div>

        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="truncate text-sm font-semibold">
            {stream?.channelName ?? "Channel Name"}
          </h2>

          <span className="flex items-center gap-1.5 text-xs text-zinc-500">
            <FiUsers size={13} />
            2,840 watching
          </span>
        </div>
      </div>

      <span className="shrink-0 rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1 text-[10px] text-red-400 sm:text-xs">
        Live now
      </span>
    </div>
  </div>
);

export default StreamDetails;
