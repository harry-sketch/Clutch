import { Keypair } from "@solana/web3.js";
import { env } from "../../env";

const secretKey = JSON.parse(env.SOLANA_PRIVATE_KEY);

export const wallet = Keypair.fromSecretKey(Uint8Array.from(secretKey));

console.log("Wallet:", wallet.publicKey.toBase58());
