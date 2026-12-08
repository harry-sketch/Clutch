"use client";

import type { IMarketView, TPlatform } from "@phix/shared";
import MarketCard from "@web/app/_components/market/MarketCard";
import Link from "next/link";
import { FiChevronRight } from "react-icons/fi";

const platformLabels: Record<TPlatform, string> = {
	youtube: "YouTube",
	twitch: "Twitch",
	kick: "Kick",
};

export interface ILiveMarketStream {
	platform: TPlatform;
	identifier: string;
	title: string | null;
	channelName: string | null;
}

interface Props {
	market: IMarketView;
	stream: ILiveMarketStream;
	now: number | null;
}

const LiveMarketCard: React.FC<Props> = ({ market, stream, now }) => {
	const streamHref = `/streams/${stream.platform}/${encodeURIComponent(stream.identifier)}`;

	const channel = stream.channelName ?? stream.identifier;

	return (
		<div className="flex min-w-0 flex-col gap-2 rounded-xl border border-zinc-800 bg-zinc-900/30 p-2">
			<Link
				className="group flex min-w-0 items-center gap-2.5 rounded-lg px-1.5 py-1 transition hover:bg-zinc-900"
				href={streamHref}
			>
				<div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[11px] font-bold text-emerald-400">
					{channel.slice(0, 2).toUpperCase()}
				</div>

				<div className="flex min-w-0 flex-1 flex-col">
					<span className="truncate text-xs font-medium text-zinc-200">
						{stream.title ?? channel}
					</span>

					<span className="flex min-w-0 items-center gap-1.5 text-[11px] text-zinc-500">
						<span className="shrink-0 rounded border border-zinc-700 px-1 py-px text-[10px] text-zinc-400">
							{platformLabels[stream.platform]}
						</span>

						<span className="truncate">{channel}</span>
					</span>
				</div>

				<FiChevronRight
					className="shrink-0 text-zinc-600 transition group-hover:text-emerald-400"
					size={16}
				/>
			</Link>

			<MarketCard market={market} now={now} />
		</div>
	);
};

export default LiveMarketCard;
