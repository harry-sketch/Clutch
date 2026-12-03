import { chatRouter } from "@web/server/api/routers/chat";
import { createCallerFactory, createTRPCRouter } from "@web/server/api/trpc";

export const appRouter = createTRPCRouter({
  chat: chatRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
