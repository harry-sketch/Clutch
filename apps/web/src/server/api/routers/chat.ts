import { createTRPCRouter, publicProcedure } from "@web/server/api/trpc";
import { createChatIngestionSchema } from "@web/server/modules/chat/chat.schema";
import { ingestChatMessages } from "../../modules/chat/chat.service";

export const chatRouter = createTRPCRouter({
  ingest: publicProcedure
    .input(createChatIngestionSchema)
    .mutation(async ({ input }) => {
      const result = await ingestChatMessages(input);
      return result;
    }),
});
