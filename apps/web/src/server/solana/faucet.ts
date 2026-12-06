import { PublicKey } from "@solana/web3.js";

const FAUCET_URL = "https://pm-amm-devnet.vercel.app/api/faucet";

import { z } from "zod";

const faucetResponseSchema = z.object({
	ok: z.literal(true),
	signature: z.string(),
	amount: z.number(),
	sol: z.number(),
});

export const fundWallet = async (address: string) => {
	const publicKey = new PublicKey(address);

	const response = await fetch(FAUCET_URL, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			wallet: publicKey.toBase58(),
		}),
	});

	if (response.status === 429) {
		throw new Error("Faucet rate limit reached. Try again later.");
	}

	if (!response.ok) {
		throw new Error(`Wallet funding failed: ${response.status}`);
	}

	const data = await response.json();

	return faucetResponseSchema.parse(data);
};
