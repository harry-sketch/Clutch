"use client";

import { useSignAndSendTransaction } from "@privy-io/react-auth/solana";
import { getBase58Decoder } from "@solana/kit";
import {
	ACCOUNT_SIZE,
	createAssociatedTokenAccountIdempotentInstruction,
	createTransferCheckedInstruction,
	getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { PublicKey, Transaction } from "@solana/web3.js";
// Public Devnet RPC client and mint constants only; no secrets are imported.
import { connection } from "@web/server/solana/connection";
import { MOCK_USDC_MINT, USDC_DECIMALS } from "@web/server/solana/constants";
import { api } from "@web/trpc/react";
import { useRef, useState } from "react";
import { FiClipboard, FiCreditCard, FiExternalLink } from "react-icons/fi";
import { usePhixWallet } from "../_hooks/usePhixWallet";
import { useWalletBalance } from "../_hooks/useWalletBalance";

// One signature; comfortably covers the base fee for this transaction.
const FEE_LAMPORTS = 5_000;

const AMOUNT_PATTERN = new RegExp(`^\\d+(\\.\\d{1,${USDC_DECIMALS}})?$`);

/** Exact decimal string -> raw token units (no floating point). */
const toRawAmount = (value: string): bigint | null => {
	const trimmed = value.trim();

	if (!AMOUNT_PATTERN.test(trimmed)) return null;

	const [whole = "0", fraction = ""] = trimmed.split(".");

	return BigInt(whole + fraction.padEnd(USDC_DECIMALS, "0"));
};

const parseRecipient = (value: string): PublicKey | null => {
	try {
		const key = new PublicKey(value.trim());

		// Token accounts and PDAs are not wallets; an ATA cannot be derived for them.
		return PublicKey.isOnCurve(key.toBytes()) ? key : null;
	} catch {
		return null;
	}
};

const formatBalance = (value: number) =>
	value.toLocaleString("en-US", { maximumFractionDigits: USDC_DECIMALS });

const TransferPage = () => {
	const { ready, authenticated, isConnected, login, wallet, address } =
		usePhixWallet();

	const utils = api.useUtils();

	const {
		data: balance,
		isLoading: isBalanceLoading,
		isError: isBalanceError,
	} = useWalletBalance(address);

	const { signAndSendTransaction } = useSignAndSendTransaction();

	const [recipient, setRecipient] = useState("");
	const [amount, setAmount] = useState("");
	const [isPending, setIsPending] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [signature, setSignature] = useState<string | null>(null);

	// Synchronous guard: state updates are too late to stop a fast double click.
	const submitting = useRef(false);

	const recipientKey = parseRecipient(recipient);
	const rawAmount = toRawAmount(amount);
	const isSelf = recipientKey !== null && recipientKey.toBase58() === address;

	const validationError =
		recipient.trim() && !recipientKey
			? "Enter a valid Solana wallet address."
			: isSelf
				? "You cannot send to your own wallet."
				: amount.trim() && (rawAmount === null || rawAmount <= 0n)
					? `Enter an amount greater than 0 with up to ${USDC_DECIMALS} decimals.`
					: null;

	const canSubmit =
		!isPending &&
		recipientKey !== null &&
		!isSelf &&
		rawAmount !== null &&
		rawAmount > 0n;

	const paste = async () => {
		try {
			setRecipient((await navigator.clipboard.readText()).trim());
		} catch {
			setError("Clipboard access was blocked. Paste the address manually.");
		}
	};

	const send = async () => {
		if (submitting.current) return;

		if (!wallet || !address || !recipientKey || !rawAmount || isSelf) return;

		submitting.current = true;
		setIsPending(true);
		setError(null);
		setSignature(null);

		try {
			const sender = new PublicKey(address);
			const senderAta = getAssociatedTokenAddressSync(MOCK_USDC_MINT, sender);
			const recipientAta = getAssociatedTokenAddressSync(
				MOCK_USDC_MINT,
				recipientKey,
			);

			const [senderAccount, recipientAccount, lamports, latest] =
				await Promise.all([
					connection.getAccountInfo(senderAta),
					connection.getAccountInfo(recipientAta),
					connection.getBalance(sender),
					connection.getLatestBlockhash(),
				]);

			if (!senderAccount) {
				throw new Error("Your wallet has no Mock USDC.");
			}

			const available = BigInt(
				(await connection.getTokenAccountBalance(senderAta)).value.amount,
			);

			if (rawAmount > available) {
				throw new Error("Amount exceeds your available Mock USDC balance.");
			}

			const needsAccount = recipientAccount === null;

			const requiredLamports =
				FEE_LAMPORTS +
				(needsAccount
					? await connection.getMinimumBalanceForRentExemption(ACCOUNT_SIZE)
					: 0);

			if (lamports < requiredLamports) {
				throw new Error(
					`Not enough SOL for ${needsAccount ? "the network fee and the recipient's token account" : "the network fee"}. You need about ${(requiredLamports / 1e9).toFixed(5)} SOL.`,
				);
			}

			const transaction = new Transaction({
				feePayer: sender,
				blockhash: latest.blockhash,
				lastValidBlockHeight: latest.lastValidBlockHeight,
			});

			if (needsAccount) {
				transaction.add(
					createAssociatedTokenAccountIdempotentInstruction(
						sender,
						recipientAta,
						recipientKey,
						MOCK_USDC_MINT,
					),
				);
			}

			transaction.add(
				createTransferCheckedInstruction(
					senderAta,
					MOCK_USDC_MINT,
					recipientAta,
					sender,
					rawAmount,
					USDC_DECIMALS,
				),
			);

			const { signature: signed } = await signAndSendTransaction({
				transaction: new Uint8Array(
					transaction.serialize({
						requireAllSignatures: false,
						verifySignatures: false,
					}),
				),
				wallet,
				chain: "solana:devnet",
			});

			const signatureBase58 = getBase58Decoder().decode(signed);

			const confirmation = await connection.confirmTransaction(
				{
					signature: signatureBase58,
					blockhash: latest.blockhash,
					lastValidBlockHeight: latest.lastValidBlockHeight,
				},
				"confirmed",
			);

			if (confirmation.value.err) {
				throw new Error(
					`Transaction ${signatureBase58} failed on-chain. No funds were moved.`,
				);
			}

			setSignature(signatureBase58);
			setAmount("");

			await utils.wallet.getBalance.invalidate({ address });
		} catch (cause) {
			setError(
				cause instanceof Error && cause.message
					? cause.message
					: "Transfer failed. Please try again.",
			);
		} finally {
			submitting.current = false;
			setIsPending(false);
		}
	};

	const inputClassName =
		"w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500/50 disabled:opacity-50";

	const chipClassName =
		"flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-700 px-4 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50";

	return (
		<section className="mx-auto w-full max-w-xl px-5 py-8 lg:px-8">
			<h1 className="text-4xl font-bold tracking-tight text-white">
				Send Mock USDC
			</h1>

			<p className="mt-2 text-sm text-zinc-500">
				Transfer Devnet Mock USDC from your trading wallet to another wallet.
			</p>

			{!ready ? (
				<div className="mt-8 h-80 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900" />
			) : !authenticated || !isConnected ? (
				<div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-950 p-8 text-center">
					<div className="mb-5 flex size-16 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900">
						<FiCreditCard className="size-7 text-zinc-400" />
					</div>

					<h2 className="text-xl font-semibold text-white">
						Connect your wallet
					</h2>

					<p className="mt-3 max-w-sm text-sm leading-relaxed text-zinc-500">
						Connect your wallet to send Mock USDC.
					</p>

					<button
						className="mt-6 cursor-pointer rounded-xl bg-white px-6 py-3 text-sm font-semibold text-black transition hover:bg-zinc-200"
						onClick={() => login()}
						type="button"
					>
						Connect Wallet
					</button>
				</div>
			) : (
				<form
					className="mt-8 flex flex-col gap-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6"
					onSubmit={(event) => {
						event.preventDefault();
						void send();
					}}
				>
					<div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
						<p className="text-xs text-zinc-500">From</p>

						<p className="mt-1 font-mono text-xs break-all text-zinc-300">
							{address}
						</p>

						<div
							aria-live="polite"
							className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm"
						>
							<span className="text-zinc-400">
								Mock USDC:{" "}
								<span className="font-semibold text-white">
									{isBalanceLoading
										? "Loading..."
										: isBalanceError || !balance
											? "Unavailable"
											: formatBalance(balance.mockUSDC)}
								</span>
							</span>

							<span className="text-zinc-400">
								SOL:{" "}
								<span className="font-semibold text-white">
									{isBalanceLoading
										? "Loading..."
										: isBalanceError || !balance
											? "Unavailable"
											: balance.sol.toFixed(4)}
								</span>
							</span>
						</div>
					</div>

					<label className="flex flex-col gap-2">
						<span className="text-sm text-zinc-300">Recipient wallet</span>

						<span className="flex gap-2">
							<input
								autoComplete="off"
								className={`${inputClassName} font-mono`}
								disabled={isPending}
								onChange={(event) => setRecipient(event.target.value)}
								placeholder="Solana wallet address"
								spellCheck={false}
								type="text"
								value={recipient}
							/>

							<button
								className={chipClassName}
								disabled={isPending}
								onClick={() => void paste()}
								type="button"
							>
								<FiClipboard size={14} />
								Paste
							</button>
						</span>
					</label>

					<label className="flex flex-col gap-2">
						<span className="text-sm text-zinc-300">Amount</span>

						<span className="flex gap-2">
							<input
								autoComplete="off"
								className={inputClassName}
								disabled={isPending}
								inputMode="decimal"
								onChange={(event) => setAmount(event.target.value)}
								placeholder="0.00"
								type="text"
								value={amount}
							/>

							<button
								className={chipClassName}
								disabled={isPending || !balance || balance.mockUSDC <= 0}
								onClick={() =>
									balance &&
									setAmount(
										balance.mockUSDC
											.toFixed(USDC_DECIMALS)
											.replace(/\.?0+$/, ""),
									)
								}
								type="button"
							>
								MAX
							</button>
						</span>
					</label>

					{validationError && (
						<p className="text-xs text-amber-400">{validationError}</p>
					)}

					<button
						aria-busy={isPending}
						className="cursor-pointer rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
						disabled={!canSubmit}
						type="submit"
					>
						{isPending ? "Sending..." : "Send Mock USDC"}
					</button>

					{error && (
						<p
							className="rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-xs break-words text-red-400"
							role="alert"
						>
							{error}
						</p>
					)}

					{signature && (
						<div
							className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3"
							role="status"
						>
							<p className="text-sm font-medium text-emerald-400">
								Transfer confirmed
							</p>

							<a
								className="mt-1 flex items-center gap-1.5 text-xs break-all text-zinc-300 underline-offset-2 hover:underline"
								href={`https://explorer.solana.com/tx/${signature}?cluster=devnet`}
								rel="noopener noreferrer"
								target="_blank"
							>
								View on Solana Explorer
								<FiExternalLink className="shrink-0" size={12} />
							</a>
						</div>
					)}

					<p className="text-xs text-zinc-500">
						Solana Devnet only. Mock USDC has no real value. If the recipient
						has never held Mock USDC, a small amount of SOL is used to create
						their token account.
					</p>
				</form>
			)}
		</section>
	);
};

export default TransferPage;
