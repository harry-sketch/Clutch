import { createTRPCRouter, publicProcedure } from "@web/server/api/trpc";
import z from "zod";
import { getWalletBalance } from "../../solana/balance";

export const walletRouter = createTRPCRouter({
	getBalance: publicProcedure
		.input(z.object({ address: z.string() }))
		.query(async ({ input }) => {
			return await getWalletBalance(input.address);
		}),
});
