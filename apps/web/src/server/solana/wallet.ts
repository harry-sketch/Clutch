import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { Keypair } from "@solana/web3.js";

const walletPath = join(homedir(), ".phix-devnet-wallet.json");

const secretKey = JSON.parse(readFileSync(walletPath, "utf-8"));

export const wallet = Keypair.fromSecretKey(Uint8Array.from(secretKey));

console.log("Wallet loaded:", wallet.publicKey.toBase58());
