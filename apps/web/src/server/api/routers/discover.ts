import { createTRPCRouter, publicProcedure } from "@web/server/api/trpc";
import { getDiscoveredStreams } from "../../modules/discovery/youtube-discovery.service";
import { getOpenMarketCountsByVideo } from "../../modules/web-start/stream-start.repository";

export const discoverRouter = createTRPCRouter({
	/**
	 * Live YouTube streams for the home page (cached server-side for 30
	 * minutes). Never throws for YouTube problems: `enabled` is false without
	 * YOUTUBE_API_KEY and `unavailable` is true when the API failed.
	 */
	liveYoutube: publicProcedure.query(async () => {
		const discovery = await getDiscoveredStreams();

		let openMarkets = new Map<string, number>();

		try {
			openMarkets = await getOpenMarketCountsByVideo(
				discovery.streams.map((stream) => stream.videoId),
			);
		} catch (error) {
			console.error("[discovery] Open market lookup failed", error);
		}

		return {
			...discovery,
			streams: discovery.streams.map((stream) => ({
				...stream,
				openMarkets: openMarkets.get(stream.videoId) ?? 0,
			})),
		};
	}),
});
