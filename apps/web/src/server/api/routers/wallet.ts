import { createTRPCRouter, publicProcedure } from "@web/server/api/trpc";
import z from "zod";
import { getMarketTokenBalances, getWalletBalance } from "../../solana/balance";
import { fundWallet } from "../../solana/faucet";

export const walletRouter = createTRPCRouter({
  getBalance: publicProcedure
    .input(z.object({ address: z.string() }))
    .query(async ({ input }) => {
      return await getWalletBalance(input.address);
    }),

  fundWallet: publicProcedure
    .input(
      z.object({
        address: z.string().min(1),
      }),
    )
    .mutation(async ({ input }) => {
      return fundWallet(input.address);
    }),

  getMarketTokenBalances: publicProcedure
    .input(
      z.object({
        walletAddress: z.string().min(1),
        marketPda: z.string().min(1),
      }),
    )
    .query(async ({ input }) => {
      return await getMarketTokenBalances(input.walletAddress, input.marketPda);
    }),
});
