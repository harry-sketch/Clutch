import { createTRPCRouter, protectedProcedure } from "@web/server/api/trpc";
import { db } from "@web/server/db";
import { markets } from "@web/server/db/schema";
import { eq } from "drizzle-orm";
import z from "zod";
import { verifyWalletOwnership } from "../../auth/verify-wallet";
import { saveMarketPriceSnapshot } from "../../modules/market/market.repository";
import { createTrade } from "../../modules/trades/trade.repository";
import { getOnChainMarketData } from "../../solana/market-data";
import {
	confirmTradeTransaction,
	getExecutedTradeDetails,
	prepareTradeTransaction,
} from "../../solana/trade";

export const createTradeInputSchema = z.object({
	walletAddress: z.string().min(1),
	marketPda: z.string(),
	direction: z.enum(["usdcToYes", "usdcToNo", "yesToUsdc", "noToUsdc"]),
	amount: z.number(),
});

export const confirmTrade = z.object({
	signature: z.string().min(1),
	walletAddress: z.string().min(1),
	blockhash: z.string().min(1),
	lastValidBlockHeight: z.number().int().positive(),
});

export type TConfirmTradeInput = z.infer<typeof confirmTrade>;

export type TradeInput = z.infer<typeof createTradeInputSchema>;

export const tradeRouter = createTRPCRouter({
	prepareTrade: protectedProcedure
		.input(createTradeInputSchema)
		.mutation(async ({ input, ctx }) => {
			await verifyWalletOwnership(ctx.userId, input.walletAddress);

			const { amount, direction, marketPda, walletAddress } = input;

			return prepareTradeTransaction({
				tradeInput: {
					amount,
					direction,
					marketPda,
					walletAddress,
				},
			});
		}),

	confirmTrade: protectedProcedure
		.input(confirmTrade)
		.mutation(async ({ input, ctx }) => {
			await verifyWalletOwnership(ctx.userId, input.walletAddress);

			const confirmation = await confirmTradeTransaction(input);

			const tradeDetails = await getExecutedTradeDetails(
				input.signature,
				input.walletAddress,
			);

			const [market] = await db
				.select()
				.from(markets)
				.where(eq(markets.marketPda, tradeDetails.marketPda))
				.limit(1);

			if (!market) {
				throw new Error("Market not found in database");
			}

			const trade = await createTrade({
				marketId: market.id,
				walletAddress: tradeDetails.walletAddress,
				signature: tradeDetails.signature,
				side: tradeDetails.side,
				type: tradeDetails.type,
				amountIn: tradeDetails.amountIn,
				amountOut: tradeDetails.amountOut,
				fee: tradeDetails.fee,
				executedAt: tradeDetails.executedAt,
			});

			if (trade) {
				try {
					const onChainMarket = await getOnChainMarketData(market.marketPda);

					if (
						onChainMarket?.status === "active" &&
						onChainMarket.yesPrice !== null &&
						onChainMarket.noPrice !== null
					) {
						await saveMarketPriceSnapshot({
							marketId: market.id,
							yesPrice: onChainMarket.yesPrice,
							noPrice: onChainMarket.noPrice,
							force: true,
						});
					}
				} catch (error) {
					console.error("Failed to save post-trade price snapshot:", error);
				}
			}

			return confirmation;
		}),
});
