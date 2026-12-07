"use client";

import { usePhixWallet } from "@web/app/_hooks/usePhixWallet";
import { api } from "@web/trpc/react";
import { useState } from "react";

const AdminTestPage = () => {
	const { ready, authenticated, login } = usePhixWallet();

	const [marketId, setMarketId] = useState(
		"a640baf0-f0ea-4caa-a47a-088035890ab4",
	);

	const [outcome, setOutcome] = useState<"YES" | "NO">("YES");

	const [reason, setReason] = useState(
		"Manual Devnet settlement and payout testing",
	);

	const [message, setMessage] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	const approve = api.resolution.approve.useMutation();
	const settle = api.resolution.settle.useMutation();
	const recoverClaim = api.claim.recoverClaim.useMutation();
	const { address } = usePhixWallet();

	const isPending =
		approve.isPending || settle.isPending || recoverClaim.isPending;

	const handleRecoverClaim = async () => {
		setError(null);
		setMessage(null);

		if (!address) {
			setError("Wallet not connected");
			return;
		}

		try {
			const claim = await recoverClaim.mutateAsync({
				marketId: marketId.trim(),
				walletAddress: address,
				signature:
					"HL7nsrwZyR8yiVGPCMug67VW5uS4J5mQUscCQFZri5RYu8dJTYm91fjKQRptozeDx6TjzL4sVxM1Ug4KhetJzgq",
			});

			setMessage(
				`Claim recovered: ${Number(claim.amountClaimed) / 1_000_000} USDC`,
			);
		} catch (error) {
			setError(
				error instanceof Error ? error.message : "Claim recovery failed",
			);
		}
	};

	const handleApprove = async () => {
		setError(null);
		setMessage(null);

		try {
			await approve.mutateAsync({
				marketId: marketId.trim(),
				outcome,
				reason: reason.trim(),
			});

			setMessage(`Market successfully approved as ${outcome}`);
		} catch (error) {
			setError(error instanceof Error ? error.message : "Approval failed");
		}
	};

	const handleSettle = async () => {
		setError(null);
		setMessage(null);

		try {
			await settle.mutateAsync({
				marketId: marketId.trim(),
			});

			setMessage("Market successfully settled on-chain");
		} catch (error) {
			setError(error instanceof Error ? error.message : "Settlement failed");
		}
	};

	if (!ready) {
		return <div className="p-10 text-zinc-400">Loading...</div>;
	}

	if (!authenticated) {
		return (
			<div className="flex min-h-screen items-center justify-center">
				<button
					className="cursor-pointer rounded-xl bg-emerald-600 px-6 py-3 text-white"
					onClick={() => void login()}
					type="button"
				>
					Admin Login
				</button>
			</div>
		);
	}

	return (
		<main className="mx-auto max-w-xl space-y-6 p-8">
			<div>
				<h1 className="text-2xl font-semibold text-white">
					Admin Resolution Testing
				</h1>

				<p className="mt-2 text-sm text-zinc-500">
					Manual Devnet market approval and settlement.
				</p>
			</div>

			<div className="space-y-5 rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
				<div>
					<p className="mb-2 text-sm text-zinc-400">Market ID</p>

					<input
						className="w-full rounded-lg border border-zinc-800 bg-zinc-900 p-3 text-sm text-white outline-none"
						disabled={isPending}
						onChange={(event) => setMarketId(event.target.value)}
						value={marketId}
					/>
				</div>

				<div>
					<p className="mb-2 text-sm text-zinc-400">Select winning outcome</p>

					<div className="grid grid-cols-2 gap-3">
						{(["YES", "NO"] as const).map((side) => (
							<button
								className={`cursor-pointer rounded-xl border p-4 font-semibold ${
									outcome === side
										? side === "YES"
											? "border-emerald-500 bg-emerald-500/10 text-emerald-400"
											: "border-red-500 bg-red-500/10 text-red-400"
										: "border-zinc-800 bg-zinc-900 text-zinc-400"
								}`}
								disabled={isPending}
								key={side}
								onClick={() => setOutcome(side)}
								type="button"
							>
								{side}
							</button>
						))}
					</div>
				</div>

				<div>
					<p className="mb-2 text-sm text-zinc-400">Approval reason</p>

					<textarea
						className="w-full rounded-lg border border-zinc-800 bg-zinc-900 p-3 text-sm text-white outline-none"
						disabled={isPending}
						onChange={(event) => setReason(event.target.value)}
						rows={3}
						value={reason}
					/>
				</div>

				{error && (
					<div className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
						{error}
					</div>
				)}

				{message && (
					<div className="rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-400">
						{message}
					</div>
				)}

				<button
					className="w-full cursor-pointer rounded-xl bg-emerald-600 p-3 font-semibold text-white disabled:opacity-50"
					disabled={isPending || !marketId.trim() || !reason.trim()}
					onClick={() => void handleApprove()}
					type="button"
				>
					{approve.isPending ? "Approving..." : `Approve ${outcome}`}
				</button>

				<button
					className="w-full cursor-pointer rounded-xl bg-blue-600 p-3 font-semibold text-white disabled:opacity-50"
					disabled={isPending || !marketId.trim()}
					onClick={() => void handleSettle()}
					type="button"
				>
					{settle.isPending ? "Settling on-chain..." : "Settle Market"}
				</button>

				<button
					className="w-full cursor-pointer rounded-xl bg-amber-600 p-3 font-semibold text-white disabled:opacity-50"
					disabled={isPending || !address}
					onClick={() => void handleRecoverClaim()}
					type="button"
				>
					{recoverClaim.isPending ? "Recovering claim..." : "Recover Claim"}
				</button>
			</div>
		</main>
	);
};

export default AdminTestPage;
