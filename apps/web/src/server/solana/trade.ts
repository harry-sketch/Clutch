import {
  createAssociatedTokenAccountIdempotentInstruction,
  getAssociatedTokenAddressSync,
  getAccount,
  TokenAccountNotFoundError,
} from "@solana/spl-token";

import { ComputeBudgetProgram, PublicKey, Transaction } from "@solana/web3.js";
import type { TConfirmTradeInput, TradeInput } from "../api/routers/trade";
import { pmAmmClient } from "./client";
import { connection } from "./connection";
import { MOCK_USDC_MINT } from "./constants";
import { quoteSwap } from "./pm-amm-helpers";

export const prepareTradeTransaction = async ({
  tradeInput,
}: {
  tradeInput: TradeInput;
}) => {
  const signer = new PublicKey(tradeInput.walletAddress);
  const market = new PublicKey(tradeInput.marketPda);

  if (!Number.isFinite(tradeInput.amount) || tradeInput.amount <= 0) {
    throw new Error("Invalid trade amount");
  }

  const marketAccount = await pmAmmClient.fetchMarket(market);

  if (!marketAccount) {
    throw new Error("Market not found");
  }

  if (marketAccount.resolved) {
    throw new Error("Market already resolved");
  }

  if (marketAccount.endTs.toNumber() <= Math.floor(Date.now() / 1000)) {
    throw new Error("Market expired");
  }

  if (!marketAccount.collateralMint.equals(MOCK_USDC_MINT)) {
    throw new Error("Invalid collateral mint");
  }

  const amountIn = Math.round(tradeInput.amount * 1_000_000);

  if (!Number.isSafeInteger(amountIn) || amountIn <= 0) {
    throw new Error("Invalid trade amount");
  }

  const yesMint = pmAmmClient.yesMint(market);
  const noMint = pmAmmClient.noMint(market);

  const yesAta = getAssociatedTokenAddressSync(yesMint, signer);
  const noAta = getAssociatedTokenAddressSync(noMint, signer);

  const isSell =
    tradeInput.direction === "yesToUsdc" || tradeInput.direction === "noToUsdc";

  if (isSell) {
    const sourceAta = tradeInput.direction === "yesToUsdc" ? yesAta : noAta;

    try {
      const tokenAccount = await getAccount(connection, sourceAta, "confirmed");

      if (tokenAccount.amount < BigInt(amountIn)) {
        throw new Error("Insufficient token balance");
      }
    } catch (error) {
      if (error instanceof TokenAccountNotFoundError) {
        throw new Error("No tokens available to sell");
      }

      throw error;
    }
  }

  const quote = quoteSwap(marketAccount, tradeInput.direction, amountIn);

  if (quote.out <= 0) {
    throw new Error("Invalid trade quote");
  }

  const minOutput = Math.floor(quote.out * 0.99);

  if (minOutput <= 0) {
    throw new Error("Invalid minimum output");
  }

  const createYesAtaIx = createAssociatedTokenAccountIdempotentInstruction(
    signer,
    yesAta,
    signer,
    yesMint,
  );

  const createNoAtaIx = createAssociatedTokenAccountIdempotentInstruction(
    signer,
    noAta,
    signer,
    noMint,
  );

  const swapIx = await pmAmmClient.ix.swap({
    signer,
    amountIn,
    direction: tradeInput.direction,
    market,
    minOutput,
  });

  const { blockhash, lastValidBlockHeight } =
    await connection.getLatestBlockhash("confirmed");

  const transaction = new Transaction({
    feePayer: signer,
    blockhash,
    lastValidBlockHeight,
  }).add(
    ComputeBudgetProgram.setComputeUnitLimit({
      units: 1_400_000,
    }),
    createYesAtaIx,
    createNoAtaIx,
    swapIx,
  );

  const serializedTransaction = transaction
    .serialize({
      requireAllSignatures: false,
      verifySignatures: false,
    })
    .toString("base64");

  return {
    transaction: serializedTransaction,
    blockhash,
    lastValidBlockHeight,
  };
};

export const confirmTradeTransaction = async ({
  blockhash,
  lastValidBlockHeight,
  signature,
}: TConfirmTradeInput) => {
  const confirmation = await connection.confirmTransaction(
    {
      blockhash,
      lastValidBlockHeight,
      signature,
    },
    "confirmed",
  );

  if (confirmation.value.err) {
    throw new Error(
      `Transaction failed: ${JSON.stringify(confirmation.value.err)}`,
    );
  }

  return {
    signature,
    confirmed: true,
  };
};
