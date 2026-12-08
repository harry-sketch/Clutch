import type { IStream } from "@phix/shared";
import { FiUsers } from "react-icons/fi";

interface Props {
	stream: IStream | null;
}

const StreamDetails: React.FC<Props> = ({ stream }) => (
	<div className="flex shrink-0 flex-col">
		<div className="flex items-center justify-between gap-3">
			<span className="bg-live flex min-w-0 items-center gap-2 px-2.5 py-1 text-xs font-bold tracking-[0.14em] text-white uppercase">
				<span className="size-1.5 shrink-0 rounded-full bg-white motion-safe:animate-pulse" />
				<span className="truncate">
					Live now · {stream?.channelName ?? "Channel Name"}
				</span>
			</span>

			<span className="text-muted flex shrink-0 items-center gap-1.5 text-sm font-semibold tabular-nums">
				<FiUsers aria-hidden="true" size={14} />
				2,840 watching
			</span>
		</div>

		<h1 className="font-display text-page bg-white px-3.5 py-3 text-xl leading-tight uppercase sm:text-2xl xl:text-3xl">
			{stream?.title ?? "Stream Title"}
		</h1>
	</div>
);

export default StreamDetails;
