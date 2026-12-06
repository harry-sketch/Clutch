import { createTRPCRouter, protectedProcedure } from "@web/server/api/trpc";
import z from "zod";
import { verifyWalletOwnership } from "../../auth/verify-wallet";
import { getTotalInvestedByWalletAddress } from "../../modules/trades/trade.repository";

export const portfolioRouter = createTRPCRouter({
	getTotalInvested: protectedProcedure
		.input(
			z.object({
				walletAddress: z.string().min(1),
			}),
		)
		.query(async ({ ctx, input }) => {
			await verifyWalletOwnership(ctx.userId, input.walletAddress);

			const rawAmount = await getTotalInvestedByWalletAddress(
				input.walletAddress,
			);

			return {
				totalInvested: Number(rawAmount) / 1_000_000,
			};
		}),
});
