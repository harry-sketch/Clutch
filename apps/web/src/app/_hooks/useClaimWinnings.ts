"use client";

import { useSignAndSendTransaction } from "@privy-io/react-auth/solana";
import { getBase58Decoder } from "@solana/kit";
import { useCallback, useRef, useState } from "react";
import { api } from "../../trpc/react";
import { usePhixWallet } from "./usePhixWallet";

const getPendingClaimKey = (walletAddress: string, marketId: string) =>
	`phix:pending-claim:devnet:${walletAddress}:${marketId}`;

const isFinalizedClaimFailure = (error: unknown) =>
	error instanceof Error &&
	error.message === "CLAIM_TRANSACTION_FINALIZED_FAILED";

export const useClaimWinnings = () => {
	const utils = api.useUtils();

	const isExecutingRef = useRef<boolean>(false);

	const [isPending, setIsPending] = useState(false);

	const { address, wallet } = usePhixWallet();

	const { signAndSendTransaction } = useSignAndSendTransaction();

	const { mutateAsync: prepareClaim } = api.claim.prepareClaim.useMutation();

	const { mutateAsync: confirmClaim } = api.claim.confirmClaim.useMutation();

	const { mutateAsync: recoverClaim } = api.claim.recoverClaim.useMutation();

	const recoverPendingClaim = useCallback(
		async (marketId: string) => {
			if (!address || isExecutingRef.current) {
				return null;
			}

			const storageKey = getPendingClaimKey(address, marketId);

			const signature = localStorage.getItem(storageKey);

			if (!signature) {
				return null;
			}

			isExecutingRef.current = true;
			setIsPending(true);

			try {
				const claim = await recoverClaim({
					marketId,
					walletAddress: address,
					signature,
				});

				localStorage.removeItem(storageKey);

				await Promise.all([
					utils.wallet.getBalance.invalidate({ address }),

					utils.wallet.getMarketTokenBalances.invalidate({
						walletAddress: address,
					}),

					utils.claim.getByMarket.invalidate({
						walletAddress: address,
						marketId,
					}),

					utils.portfolio.getMarketWisePositions.invalidate({
						walletAddress: address,
					}),

					utils.portfolio.getRealizedPnL.invalidate({
						walletAddress: address,
					}),

					utils.portfolio.getUnrealizedPnL.invalidate({
						walletAddress: address,
					}),

					utils.portfolio.getUnsettledInvestment.invalidate({
						walletAddress: address,
					}),

					utils.portfolio.getClaimHistory.invalidate({
						walletAddress: address,
					}),

					utils.portfolio.getPositionsOverview.invalidate({
						walletAddress: address,
					}),
				]);

				return claim;
			} catch (error) {
				if (isFinalizedClaimFailure(error)) {
					localStorage.removeItem(storageKey);

					throw new Error(
						"Previous claim transaction failed. Please try claiming again.",
					);
				}

				throw error;
			} finally {
				isExecutingRef.current = false;
				setIsPending(false);
			}
		},
		[address, utils, recoverClaim],
	);

	const executeClaim = async (marketId: string, marketPda: string) => {
		if (!wallet || !address) {
			throw new Error("Wallet not connected");
		}

		if (isExecutingRef.current) {
			throw new Error("Claim already in progress");
		}

		isExecutingRef.current = true;
		setIsPending(true);

		const storageKey = getPendingClaimKey(address, marketId);

		try {
			const claim = await (async () => {
				const pendingSignature = localStorage.getItem(storageKey);

				if (pendingSignature) {
					return recoverClaim({
						marketId,
						walletAddress: address,
						signature: pendingSignature,
					});
				}

				const result = await prepareClaim({
					marketId,
					walletAddress: address,
				});

				const transaction = Uint8Array.from(atob(result.transaction), (char) =>
					char.charCodeAt(0),
				);

				const { signature } = await signAndSendTransaction({
					transaction,
					wallet,
					chain: "solana:devnet",
				});

				const signatureBase58 = getBase58Decoder().decode(signature);

				localStorage.setItem(storageKey, signatureBase58);

				const recoveryInput = {
					marketId,
					signature: signatureBase58,
					walletAddress: address,
				};

				try {
					return await confirmClaim({
						...recoveryInput,
						blockhash: result.blockhash,
						lastValidBlockHeight: result.lastValidBlockHeight,
					});
				} catch (error) {
					console.warn(
						"[claim] Confirmation failed. Attempting recovery.",
						error,
					);

					return recoverClaim(recoveryInput);
				}
			})();

			localStorage.removeItem(storageKey);

			await Promise.all([
				utils.wallet.getBalance.invalidate({ address }),

				utils.wallet.getMarketTokenBalances.invalidate({
					walletAddress: address,
					marketPda,
				}),

				utils.claim.getByMarket.invalidate({
					walletAddress: address,
					marketId,
				}),

				utils.portfolio.getMarketWisePositions.invalidate({
					walletAddress: address,
				}),

				utils.portfolio.getRealizedPnL.invalidate({
					walletAddress: address,
				}),

				utils.portfolio.getUnrealizedPnL.invalidate({
					walletAddress: address,
				}),

				utils.portfolio.getUnsettledInvestment.invalidate({
					walletAddress: address,
				}),

				utils.portfolio.getClaimHistory.invalidate({
					walletAddress: address,
				}),

				utils.portfolio.getPositionsOverview.invalidate({
					walletAddress: address,
				}),
			]);

			return claim;
		} catch (error) {
			if (isFinalizedClaimFailure(error)) {
				localStorage.removeItem(storageKey);

				throw new Error("Claim transaction failed. Please try again.");
			}

			throw error;
		} finally {
			isExecutingRef.current = false;
			setIsPending(false);
		}
	};

	return {
		isPending,
		executeClaim,
		recoverPendingClaim,
	};
};
