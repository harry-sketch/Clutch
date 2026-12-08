"use client";

import { useFundWallet } from "@web/app/_hooks/useFundWallet";
import { usePhixWallet } from "@web/app/_hooks/usePhixWallet";
import { useWalletBalance } from "@web/app/_hooks/useWalletBalance";
import { FiDroplet, FiLoader } from "react-icons/fi";

/** Below either, a new wallet can't place a meaningful trade (stake + fees). */
const MIN_MOCK_USDC = 1;
const MIN_SOL = 0.01;

/**
 * Devnet faucet for people trading from the website without the extension:
 * a fresh embedded wallet has no SOL for fees and no mock USDC to stake.
 * Shown only while the connected wallet is below those minimums.
 */
const TestFunds = () => {
	const { address, isConnected } = usePhixWallet();
	const { data: balance } = useWalletBalance(address);
	const fund = useFundWallet();

	if (!isConnected || !address || !balance) return null;

	const isLow = balance.mockUSDC < MIN_MOCK_USDC || balance.sol < MIN_SOL;

	if (!isLow && !fund.isSuccess) return null;

	return (
		<div className="bg-page mt-3 flex flex-col gap-2 p-3">
			{fund.isSuccess ? (
				<p className="text-yes-ink text-sm font-semibold" role="status">
					Test funds sent: {fund.data.amount} mock USDC and {fund.data.sol} SOL.
					Your balance updates in a few seconds.
				</p>
			) : (
				<>
					<p className="text-soft text-sm leading-snug">
						Your wallet needs devnet SOL (for fees) and mock USDC to trade.
						They're free test tokens.
					</p>

					<button
						className="border-accent text-accent hover:bg-accent hover:text-page flex min-h-11 cursor-pointer items-center justify-center gap-2 border px-4 text-sm font-bold tracking-[0.12em] uppercase transition-colors disabled:cursor-not-allowed disabled:opacity-60"
						disabled={fund.isPending}
						onClick={() => fund.mutate({ address })}
						type="button"
					>
						{fund.isPending ? (
							<FiLoader aria-hidden="true" className="animate-spin" />
						) : (
							<FiDroplet aria-hidden="true" />
						)}
						{fund.isPending ? "Requesting…" : "Get test funds"}
					</button>
				</>
			)}

			{fund.isError && (
				<p className="text-live-ink text-sm" role="alert">
					{fund.error.message.includes("rate limit")
						? "The faucet is busy — try again in a few minutes."
						: "Couldn't get test funds. Try again in a moment."}
				</p>
			)}
		</div>
	);
};

export default TestFunds;
