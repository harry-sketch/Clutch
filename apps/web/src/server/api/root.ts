import { chatRouter } from "@web/server/api/routers/chat";
import { createCallerFactory, createTRPCRouter } from "@web/server/api/trpc";
import { aiRouter } from "./routers/ai";
import { claimRouter } from "./routers/claim";
import { discoverRouter } from "./routers/discover";
import { marketRouter } from "./routers/market";
import { portfolioRouter } from "./routers/portfolio";
import { resolutionRouter } from "./routers/resolution";
import { roundRouter } from "./routers/round";
import { tradeRouter } from "./routers/trade";
import { videoRouter } from "./routers/video";
import { walletRouter } from "./routers/wallet";

export const appRouter = createTRPCRouter({
	chat: chatRouter,
	ai: aiRouter,
	market: marketRouter,
	wallet: walletRouter,
	trade: tradeRouter,
	portfolio: portfolioRouter,
	video: videoRouter,
	resolution: resolutionRouter,
	claim: claimRouter,
	round: roundRouter,
	discover: discoverRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
