import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { connection } from "./connection";
import { wallet } from "./wallet";

const MOCK_USDC_MINT = new PublicKey(
  "3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ",
);

export const getWalletBalance = async () => {
  const [lamports, tokenAccounts] = await Promise.all([
    connection.getBalance(wallet.publicKey),
    connection.getParsedTokenAccountsByOwner(wallet.publicKey, {
      mint: MOCK_USDC_MINT,
    }),
  ]);

  const sol = lamports / LAMPORTS_PER_SOL;

  const mockUSDC = tokenAccounts.value.reduce((total, { account }) => {
    return total + Number(account.data.parsed.info.tokenAmount.uiAmountString);
  }, 0);

  return { sol, mockUSDC };
};

getWalletBalance().then(console.log).catch(console.error);
