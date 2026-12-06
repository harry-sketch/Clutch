import { collectorProcedure, createTRPCRouter } from "@web/server/api/trpc";
import { createVideoBatchIngestionSchema } from "@web/server/modules/video/video.schema";
import { ingestVideoBatch } from "../../modules/video/video.service";

export const videoRouter = createTRPCRouter({
	ingest: collectorProcedure
		.input(createVideoBatchIngestionSchema)
		.mutation(async ({ input }) => {
			return ingestVideoBatch(input);
		}),
});
