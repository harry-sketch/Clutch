import { chatRouter } from "@web/server/api/routers/chat";
import { createCallerFactory, createTRPCRouter } from "@web/server/api/trpc";
import { aiRouter } from "./routers/ai";
import { marketRouter } from "./routers/market";
import { walletRouter } from "./routers/wallet";

export const appRouter = createTRPCRouter({
	chat: chatRouter,
	ai: aiRouter,
	market: marketRouter,
	wallet: walletRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
