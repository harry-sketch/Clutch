import { BorshInstructionCoder } from "@coral-xyz/anchor";
import {
  createAssociatedTokenAccountIdempotentInstruction,
  getAccount,
  getAssociatedTokenAddressSync,
  TokenAccountNotFoundError,
} from "@solana/spl-token";
import { ComputeBudgetProgram, PublicKey, Transaction } from "@solana/web3.js";

import type { TConfirmTradeInput, TradeInput } from "../api/routers/trade";
import { pmAmmClient } from "./client";
import { connection } from "./connection";
import { MOCK_USDC_MINT, PROGRAM_ID } from "./constants";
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

const getTradeDirection = (
  direction: unknown,
): {
  side: "YES" | "NO";
  type: "BUY" | "SELL";
} => {
  if (!direction || typeof direction !== "object") {
    throw new Error("Invalid swap direction");
  }

  if ("usdcToYes" in direction) {
    return { side: "YES", type: "BUY" };
  }

  if ("usdcToNo" in direction) {
    return { side: "NO", type: "BUY" };
  }

  if ("yesToUsdc" in direction) {
    return { side: "YES", type: "SELL" };
  }

  if ("noToUsdc" in direction) {
    return { side: "NO", type: "SELL" };
  }

  throw new Error("Unsupported swap direction");
};

export const getExecutedTradeDetails = async (
  signature: string,
  walletAddress: string,
) => {
  const txns = await connection.getParsedTransaction(signature, {
    commitment: "confirmed",
    maxSupportedTransactionVersion: 0,
  });

  if (!txns) {
    throw new Error("Transaction not found");
  }

  if (!txns.meta) {
    throw new Error("Transaction metadata not found");
  }

  if (txns.meta.err) {
    throw new Error(`Transaction failed: ${JSON.stringify(txns.meta.err)}`);
  }

  const { accountKeys, instructions } = txns.transaction.message;

  const isValidSigner = accountKeys.some(
    (account) => account.pubkey.toBase58() === walletAddress && account.signer,
  );

  if (!isValidSigner) {
    throw new Error("Invalid transaction signer");
  }

  const instructionCoder = new BorshInstructionCoder(pmAmmClient.program.idl);

  const pmAmmInstructions = instructions.filter(
    (instruction) => instruction.programId.toBase58() === PROGRAM_ID.toString(),
  );

  if (pmAmmInstructions.length === 0) {
    throw new Error("Invalid pm-AMM transaction");
  }

  const swapInstructions = pmAmmInstructions.flatMap((instruction) => {
    if (!("data" in instruction)) return [];

    const decoded = instructionCoder.decode(instruction.data, "base58");

    return decoded?.name === "swap" ? [{ instruction, decoded }] : [];
  });

  if (swapInstructions.length === 0) {
    throw new Error("Swap instruction not found");
  }

  if (swapInstructions.length > 1) {
    throw new Error("Multiple swaps are not supported");
  }

  const swap = swapInstructions[0];

  if (!swap) {
    throw new Error("Invalid swap instruction");
  }

  const data = swap.decoded.data;

  if (
    !data ||
    typeof data !== "object" ||
    !("direction" in data) ||
    !("amountIn" in data)
  ) {
    throw new Error("Invalid swap instruction data");
  }

  const { side, type } = getTradeDirection(data.direction);

  const amountIn = BigInt(String(data.amountIn));

  if (amountIn <= 0n) {
    throw new Error("Invalid executed trade input amount");
  }

  const swapIdl = pmAmmClient.program.idl.instructions.find(
    (instruction) => instruction.name === "swap",
  );

  if (!swapIdl) {
    throw new Error("Swap instruction definition not found");
  }

  const swapAccountNames = swapIdl.accounts.map((account) => account.name);

  const swapAccounts = swap.instruction.accounts.map((account) =>
    account.toBase58(),
  );

  console.dir(
    {
      signature,
      walletAddress,
      side,
      type,
      amountIn: amountIn.toString(),
      swapAccountNames,
      swapAccounts,
    },
    { depth: null },
  );

  return txns;
};
