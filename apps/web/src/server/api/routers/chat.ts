import { createTRPCRouter, publicProcedure } from "@web/server/api/trpc";
import { ingestChatMessages } from "@web/server/modules/chat/chat.repository";
import { createChatIngestionSchema } from "@web/server/modules/chat/chat.schema";

export const chatRouter = createTRPCRouter({
  ingest: publicProcedure
    .input(createChatIngestionSchema)
    .mutation(async ({ input }) => {
      const result = await ingestChatMessages(input);
      return result;
    }),
});
