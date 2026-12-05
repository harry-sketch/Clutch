import { api } from "../../trpc/react";

export const useStreamInsights = (streamId: string) => {
	return api.ai.getStreamInsights.useQuery(
		{ streamId },
		{ refetchInterval: 30_000, enabled: Boolean(streamId) },
	);
};
