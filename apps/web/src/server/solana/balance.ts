import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { connection } from "./connection";
import { pmAmmClient } from "./client";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";

const MOCK_USDC_MINT = new PublicKey(
  "3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ",
);

export const getWalletBalance = async (address: string) => {
  const publicKey = new PublicKey(address);

  const [lamports, tokenAccounts] = await Promise.all([
    connection.getBalance(publicKey),
    connection.getParsedTokenAccountsByOwner(publicKey, {
      mint: MOCK_USDC_MINT,
    }),
  ]);

  const sol = lamports / LAMPORTS_PER_SOL;

  const mockUSDC = tokenAccounts.value.reduce((total, { account }) => {
    return total + Number(account.data.parsed.info.tokenAmount.uiAmountString);
  }, 0);

  return { sol, mockUSDC };
};

export const getMarketTokenBalances = async (
  walletaddress: string,
  marketPda: string,
) => {
  const owner = new PublicKey(walletaddress);
  const market = new PublicKey(marketPda);

  const yesMint = pmAmmClient.yesMint(market);
  const noMint = pmAmmClient.noMint(market);

  const yesAta = getAssociatedTokenAddressSync(yesMint, owner);
  const noAta = getAssociatedTokenAddressSync(noMint, owner);

  const [yesAccounts, noAccounts] = await Promise.all([
    connection.getParsedTokenAccountsByOwner(owner, { mint: yesMint }),
    connection.getParsedTokenAccountsByOwner(owner, { mint: noMint }),
  ]);

  const yesAccount = yesAccounts.value.find((account) =>
    account.pubkey.equals(yesAta),
  );

  const noAccount = noAccounts.value.find((account) =>
    account.pubkey.equals(noAta),
  );

  const yesBalance =
    yesAccount?.account.data.parsed.info.tokenAmount.uiAmount ?? 0;

  const noBalance =
    noAccount?.account.data.parsed.info.tokenAmount.uiAmount ?? 0;

  return { yesBalance, noBalance };
};
