import z from "zod";
import {
	approveResolution,
	generateMarketResolution,
} from "../../modules/market/resolution.service";
import { settleMarket } from "../../modules/market/settlement.service";
import { adminProcedure, createTRPCRouter, publicProcedure } from "../trpc";

export const resolutionRouter = createTRPCRouter({
	generate: publicProcedure
		.input(z.object({ marketId: z.string().uuid() }))
		.mutation(async ({ input }) => {
			return await generateMarketResolution(input.marketId);
		}),

	approve: adminProcedure
		.input(
			z.object({
				marketId: z.string().uuid(),
				outcome: z.enum(["YES", "NO"]),
				reason: z.string().trim().min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			return await approveResolution(
				input.marketId,
				input.outcome,
				input.reason,
				ctx.userId,
			);
		}),

	settle: adminProcedure
		.input(
			z.object({
				marketId: z.string().uuid(),
			}),
		)
		.mutation(async ({ input }) => {
			return await settleMarket(input.marketId);
		}),
});
