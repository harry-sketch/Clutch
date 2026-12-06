import { createTRPCRouter, publicProcedure } from "@web/server/api/trpc";
import z from "zod";
import {
  confirmTradeTransaction,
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
  blockhash: z.string().min(1),
  lastValidBlockHeight: z.number().int().positive(),
});

export type TConfirmTradeInput = z.infer<typeof confirmTrade>;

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

  confirmTrade: publicProcedure
    .input(confirmTrade)
    .mutation(async ({ input }) => {
      const { blockhash, lastValidBlockHeight, signature } = input;

      return await confirmTradeTransaction({
        blockhash,
        lastValidBlockHeight,
        signature,
      });
    }),
});
