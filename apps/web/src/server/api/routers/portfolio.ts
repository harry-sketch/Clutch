import { createTRPCRouter, protectedProcedure } from "@web/server/api/trpc";
import z from "zod";
import { verifyWalletOwnership } from "../../auth/verify-wallet";
import { getClaimsByWallet } from "../../modules/claims/claim.repository";
import { getMyBets } from "../../modules/portfolio/my-bets.service";
import {
	getMarketWisePositions,
	getPortfolioPositions,
	getPositionsOverview,
	getUnrealizedPnL,
	getUnsettledInvestment,
} from "../../modules/portfolio/portfolio.service";
import {
	getPaginatedTradesByWalletAddress,
	getTotalInvestedByWalletAddress,
} from "../../modules/trades/trade.repository";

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

	getUnsettledInvestment: protectedProcedure
		.input(
			z.object({
				walletAddress: z.string().min(1),
			}),
		)
		.query(async ({ ctx, input }) => {
			await verifyWalletOwnership(ctx.userId, input.walletAddress);

			const rawAmount = await getUnsettledInvestment(input.walletAddress);

			return {
				unsettledInvestment: Number(rawAmount) / 1_000_000,
			};
		}),

	getRealizedPnL: protectedProcedure
		.input(
			z.object({
				walletAddress: z.string().min(1),
			}),
		)
		.query(async ({ input, ctx }) => {
			await verifyWalletOwnership(ctx.userId, input.walletAddress);

			const { totalRealizedPnL, totalClaimed, pnlHistory } =
				await getPortfolioPositions(input.walletAddress);

			return {
				totalRealizedPnL: Number(totalRealizedPnL) / 1_000_000,

				totalClaimed: Number(totalClaimed) / 1_000_000,

				chartData: pnlHistory.map((point) => ({
					timestamp: point.timestamp.toISOString(),
					pnl: Number(point.pnl) / 1_000_000,
				})),
			};
		}),

	getUnrealizedPnL: protectedProcedure
		.input(
			z.object({
				walletAddress: z.string().min(1),
			}),
		)
		.query(async ({ input, ctx }) => {
			await verifyWalletOwnership(ctx.userId, input.walletAddress);

			const rawAmount = await getUnrealizedPnL(input.walletAddress);

			return {
				unrealizedPnL:
					rawAmount === null ? null : Number(rawAmount) / 1_000_000,
			};
		}),

	getPositionsOverview: protectedProcedure
		.input(
			z.object({
				walletAddress: z.string().min(1),
			}),
		)
		.query(async ({ ctx, input }) => {
			await verifyWalletOwnership(ctx.userId, input.walletAddress);

			return await getPositionsOverview(input.walletAddress);
		}),

	getMarketWisePositions: protectedProcedure
		.input(
			z.object({
				walletAddress: z.string().min(1),
			}),
		)
		.query(async ({ input, ctx }) => {
			await verifyWalletOwnership(ctx.userId, input.walletAddress);

			const positions = await getMarketWisePositions(input.walletAddress);

			return positions.map((position) => ({
				...position,

				totalShares: Number(position.totalShares) / 1_000_000,
				totalInvested: Number(position.totalInvested) / 1_000_000,
				totalReceived: Number(position.totalReceived) / 1_000_000,
				realizedPnL: Number(position.realizedPnL) / 1_000_000,
				remainingCost: Number(position.remainingCost) / 1_000_000,
				claimableWinnings: Number(position.claimableWinnings) / 1_000_000,

				yes: position.yes
					? {
							shares: Number(position.yes.shares) / 1_000_000,
							investedCost: Number(position.yes.investedCost) / 1_000_000,
							realizedPnL: Number(position.yes.realizedPnL) / 1_000_000,
						}
					: null,

				no: position.no
					? {
							shares: Number(position.no.shares) / 1_000_000,
							investedCost: Number(position.no.investedCost) / 1_000_000,
							realizedPnL: Number(position.no.realizedPnL) / 1_000_000,
						}
					: null,
			}));
		}),

	/**
	 * Bets for the My bets page, grouped live → awaiting result → settled.
	 * Reuses the portfolio position logic; amounts are already in USDC.
	 */
	getMyBets: protectedProcedure
		.input(
			z.object({
				walletAddress: z.string().min(1),
			}),
		)
		.query(async ({ ctx, input }) => {
			await verifyWalletOwnership(ctx.userId, input.walletAddress);

			return await getMyBets(input.walletAddress);
		}),

	getTransactionHistory: protectedProcedure
		.input(
			z.object({
				walletAddress: z.string().min(1),
				limit: z.number().int().min(1).max(50).default(10),
				cursor: z
					.object({
						executedAt: z.date(),
						id: z.string().uuid(),
					})
					.nullish(),
			}),
		)
		.query(async ({ input, ctx }) => {
			await verifyWalletOwnership(ctx.userId, input.walletAddress);

			const { items, nextCursor } = await getPaginatedTradesByWalletAddress({
				walletAddress: input.walletAddress,
				limit: input.limit,
				cursor: input.cursor ?? null,
			});

			return {
				items: items.map((trade) => {
					const isBuy = trade.type === "BUY";

					const shares =
						Number(isBuy ? trade.amountOut : trade.amountIn) / 1_000_000;

					const amount =
						Number(isBuy ? trade.amountIn : trade.amountOut) / 1_000_000;

					return {
						...trade,
						amountIn: Number(trade.amountIn) / 1_000_000,
						amountOut: Number(trade.amountOut) / 1_000_000,
						fee: Number(trade.fee) / 1_000_000,
						shares,
						amount,
						averagePrice: shares > 0 ? amount / shares : null,
					};
				}),
				nextCursor,
			};
		}),

	getClaimHistory: protectedProcedure
		.input(
			z.object({
				walletAddress: z.string().min(1),
			}),
		)
		.query(async ({ ctx, input }) => {
			await verifyWalletOwnership(ctx.userId, input.walletAddress);

			const claims = await getClaimsByWallet(input.walletAddress);

			return claims
				.map((claim) => ({
					...claim,
					type: "CLAIM" as const,
					amountClaimed: Number(claim.amountClaimed) / 1_000_000,
					winningTokensBurned: Number(claim.winningTokensBurned) / 1_000_000,
				}))
				.sort((a, b) => b.executedAt.getTime() - a.executedAt.getTime());
		}),
});
