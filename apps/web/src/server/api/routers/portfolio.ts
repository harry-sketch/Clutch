import { createTRPCRouter, protectedProcedure } from "@web/server/api/trpc";
import z from "zod";
import { verifyWalletOwnership } from "../../auth/verify-wallet";
import {
	getPortfolioPositions,
	getPositionsOverview,
	getUnrealizedPnL,
	getUnsettledInvestment,
} from "../../modules/portfolio/portfolio.service";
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

			const { totalRealizedPnL, pnlHistory } = await getPortfolioPositions(
				input.walletAddress,
			);

			return {
				totalRealizedPnL: Number(totalRealizedPnL) / 1_000_000,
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
});
