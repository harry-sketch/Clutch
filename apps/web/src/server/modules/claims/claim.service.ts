import { TRPCError } from "@trpc/server";
import type { TConfirmTradeInput } from "../../api/routers/trade";
import { getExecutedClaimDetails } from "../../solana/claim";
import { confirmTradeTransaction } from "../../solana/trade";
import { getMarketById } from "../market/market.repository";
import { createClaim, getClaimBySignature } from "./claim.repository";

type TConfirmClaimInput = TConfirmTradeInput & {
  marketId: string;
};

export const confirmClaim = async (input: TConfirmClaimInput) => {
  const { marketId, signature, walletAddress } = input;

  const market = await getMarketById(marketId);

  if (!market) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Market not found",
    });
  }

  const existing = await getClaimBySignature(signature);

  if (existing) {
    if (
      existing.walletAddress !== walletAddress ||
      existing.marketId !== marketId
    ) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Claim transaction mismatch",
      });
    }

    return existing;
  }

  await confirmTradeTransaction(input);

  const details = await getExecutedClaimDetails(
    signature,
    walletAddress,
    market.marketPda,
  );

  const claim = await createClaim({
    marketId: market.id,
    walletAddress: details.walletAddress,
    signature: details.signature,
    side: details.side,
    amountClaimed: details.amountClaimed,
    winningTokensBurned: details.winningTokensBurned,
    executedAt: details.executedAt,
  });

  if (
    !claim ||
    claim.walletAddress !== walletAddress ||
    claim.marketId !== marketId
  ) {
    throw new Error("Failed to persist claim");
  }

  return claim;
};
