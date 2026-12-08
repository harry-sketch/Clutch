import type { IStream } from "@phix/shared";
import { FiUsers } from "react-icons/fi";

interface Props {
	stream: Pick<IStream, "title" | "channelName"> | null;
	/** Concurrent viewers from the YouTube Data API; hidden when unknown. */
	viewers?: number | null;
	/** False when YouTube says the video is not live; null/undefined: unknown. */
	isLive?: boolean | null;
}

const StreamDetails: React.FC<Props> = ({ stream, viewers, isLive }) => (
	<div className="flex shrink-0 flex-col">
		<div className="flex items-center justify-between gap-3">
			<span
				className={`${isLive === false ? "bg-line" : "bg-live"} flex min-w-0 items-center gap-2 px-2.5 py-1 text-xs font-bold tracking-[0.14em] text-white uppercase`}
			>
				<span
					className={`size-1.5 shrink-0 rounded-full bg-white ${isLive === false ? "" : "motion-safe:animate-pulse"}`}
				/>
				<span className="truncate">
					{isLive === false ? "Offline" : "Live now"} ·{" "}
					{stream?.channelName ?? "Channel Name"}
				</span>
			</span>

			{typeof viewers === "number" && (
				<span className="text-muted flex shrink-0 items-center gap-1.5 text-sm font-semibold tabular-nums">
					<FiUsers aria-hidden="true" size={14} />
					{viewers.toLocaleString("en-US")} watching
				</span>
			)}
		</div>

		<h1 className="font-display text-page bg-white px-3.5 py-3 text-xl leading-tight uppercase sm:text-2xl xl:text-3xl">
			{stream?.title ?? "Stream Title"}
		</h1>
	</div>
);

export default StreamDetails;
