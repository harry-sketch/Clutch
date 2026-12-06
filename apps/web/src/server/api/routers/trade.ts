import { createTRPCRouter, publicProcedure } from "@web/server/api/trpc";
import z from "zod";
import { prepareTradeTransaction } from "../../solana/trade";

export const createTradeInputSchema = z.object({
	walletAddress: z.string().min(1),
	marketPda: z.string(),
	direction: z.enum(["usdcToYes", "usdcToNo"]),
	amount: z.number(),
});

export type TradeInput = z.infer<typeof createTradeInputSchema>;

export const tradeRouter = createTRPCRouter({
	prepareTrade: publicProcedure
		.input(createTradeInputSchema)
		.mutation(async ({ input }) => {
			const { amount, direction, marketPda, walletAddress } = input;

			return prepareTradeTransaction({
				tradeInput: { amount, direction, marketPda, walletAddress },
			});
		}),
});
