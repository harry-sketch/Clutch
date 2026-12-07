import { TRPCError } from "@trpc/server";
import z from "zod";
import { verifyWalletOwnership } from "../../auth/verify-wallet";
import { getClaimsByMarket } from "../../modules/claims/claim.repository";
import { confirmClaim, recoverClaim } from "../../modules/claims/claim.service";
import { getMarketById } from "../../modules/market/market.repository";
import { prepareClaimTransaction } from "../../solana/claim";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const claimRouter = createTRPCRouter({
	prepareClaim: protectedProcedure
		.input(
			z.object({
				marketId: z.string().uuid(),
				walletAddress: z.string().min(1),
			}),
		)
		.mutation(async ({ input, ctx }) => {
			await verifyWalletOwnership(ctx.userId, input.walletAddress);

			const market = await getMarketById(input.marketId);

			if (!market) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Market not found",
				});
			}

			if (market.status !== "resolved") {
				throw new TRPCError({
					code: "PRECONDITION_FAILED",
					message: "Market is not resolved",
				});
			}

			return prepareClaimTransaction({
				marketPda: market.marketPda,
				walletAddress: input.walletAddress,
			});
		}),

	confirmClaim: protectedProcedure
		.input(
			z.object({
				marketId: z.string().uuid(),
				walletAddress: z.string().min(1),
				signature: z.string().min(1),
				blockhash: z.string().min(1),
				lastValidBlockHeight: z.number().int().positive(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			await verifyWalletOwnership(ctx.userId, input.walletAddress);

			return confirmClaim(input);
		}),

	getByMarket: protectedProcedure
		.input(
			z.object({
				marketId: z.string().uuid(),
				walletAddress: z.string().min(1),
			}),
		)
		.query(async ({ ctx, input }) => {
			await verifyWalletOwnership(ctx.userId, input.walletAddress);

			return await getClaimsByMarket(input.walletAddress, input.marketId);
		}),

	recoverClaim: protectedProcedure
		.input(
			z.object({
				marketId: z.string().uuid(),
				walletAddress: z.string().min(1),
				signature: z.string().min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			await verifyWalletOwnership(ctx.userId, input.walletAddress);

			return await recoverClaim(input);
		}),
});
