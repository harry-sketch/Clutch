"use client";

import type { IMarketView, TPlatform } from "@phix/shared";
import MarketCard from "@web/app/_components/market/MarketCard";
import Link from "next/link";
import { FiChevronRight } from "react-icons/fi";

export const platformLabels: Record<TPlatform, string> = {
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
		<MarketCard
			market={market}
			now={now}
			tag={
				<Link
					aria-label={`Watch ${stream.title ?? channel} on ${platformLabels[stream.platform]}`}
					className="bg-live relative flex min-w-0 items-center gap-1.5 px-2.5 py-1 text-xs font-bold tracking-[0.14em] text-white uppercase transition-colors before:absolute before:inset-x-0 before:-inset-y-2 before:content-[''] hover:bg-[#c81d28]"
					href={streamHref}
					title={stream.title ?? channel}
				>
					<span className="truncate">{channel}</span>
					<span aria-hidden="true" className="shrink-0">
						· {platformLabels[stream.platform]}
					</span>
					<FiChevronRight aria-hidden="true" className="shrink-0" size={14} />
				</Link>
			}
		/>
	);
};

export default LiveMarketCard;
