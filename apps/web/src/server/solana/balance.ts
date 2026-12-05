import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { connection } from "./connection";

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
