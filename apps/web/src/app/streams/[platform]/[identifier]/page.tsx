import type { IMarketView, TPlatform } from "@phix/shared";
import PredictionSidebar from "@web/app/_components/market/PredictionSidebar";
import StreamDetails from "@web/app/_components/stream/StreamDetails";
import { StreamGenerationProvider } from "@web/app/_components/stream/StreamGeneration";
import StreamInsights from "@web/app/_components/stream/StreamInsights";
import StreamPlayer from "@web/app/_components/stream/StreamPlayer";
import StreamPredictionSidebar from "@web/app/_components/stream/StreamPredictionSidebar";
import StreamRounds from "@web/app/_components/stream/StreamRounds";
import { isYoutubeVideoId } from "@web/lib/youtube";
import { getYoutubeVideoInfo } from "@web/server/modules/discovery/youtube-discovery.service";
import { getMarketsByStreamId } from "@web/server/modules/market/market.repository";
import { findStream } from "@web/server/modules/stream/stream.repository";
import { notFound } from "next/navigation";

interface Props {
	params: Promise<{ platform: TPlatform; identifier: string }>;
}

export default async function StreamPage({ params }: Props) {
	const { identifier, platform } = await params;

	// Any live YouTube video can be opened from the website (discovery or a
	// pasted link); its stream row is created when someone starts markets.
	const isYoutubeVideo = platform === "youtube" && isYoutubeVideoId(identifier);

	const [stream, videoInfo] = await Promise.all([
		findStream(platform, identifier),
		isYoutubeVideo
			? getYoutubeVideoInfo(identifier).catch(() => null)
			: Promise.resolve(null),
	]);

	if (!stream && !isYoutubeVideo) notFound();

	const markets = stream ? await getMarketsByStreamId(stream.id) : [];

	const marketView: IMarketView[] = markets.map((m) => ({
		id: m.id,
		marketPda: m.marketPda,
		outcome: m.outcome,
		question: m.question,
		status: m.status,
		streamId: m.streamId,
		expiresAt: m.expiresAt,
		resolutionCriteria: m.resolutionCriteria,
		resolutionSource: m.resolutionSource,
	}));

	const content = (
		<div className="flex min-h-0 w-full flex-col text-white lg:h-[calc(100dvh-3.5rem)] lg:overflow-hidden">
			<div className="flex min-h-0 min-w-0 flex-1 flex-col p-3 sm:p-5 lg:overflow-hidden">
				<div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6 lg:overflow-hidden xl:grid-cols-[minmax(0,1fr)_400px]">
					<section
						className={`flex min-h-0 min-w-0 flex-col gap-4 lg:gap-5 ${isYoutubeVideo ? "lg:overflow-y-auto lg:overscroll-contain lg:pr-1" : ""}`}
					>
						<StreamPlayer
							className={
								isYoutubeVideo
									? "aspect-video w-full lg:max-h-[55vh]"
									: undefined
							}
							identifier={identifier}
							platform={platform}
						/>
						<StreamDetails
							isLive={videoInfo?.isLive}
							stream={{
								title: stream?.title ?? videoInfo?.title ?? null,
								channelName:
									stream?.channelName ?? videoInfo?.channelName ?? null,
							}}
							viewers={videoInfo?.viewers}
						/>
						{isYoutubeVideo && <StreamRounds isLive={videoInfo?.isLive} />}
						{stream && <StreamInsights streamId={stream.id} />}
					</section>

					{isYoutubeVideo ? (
						<StreamPredictionSidebar marketView={marketView} />
					) : (
						<PredictionSidebar marketView={marketView} />
					)}
				</div>
			</div>
		</div>
	);

	// Both columns share the round-creation state after "Start markets".
	return isYoutubeVideo ? (
		<StreamGenerationProvider videoId={identifier}>
			{content}
		</StreamGenerationProvider>
	) : (
		content
	);
}
