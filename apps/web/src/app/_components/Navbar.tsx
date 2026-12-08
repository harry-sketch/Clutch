"use client";

import { api } from "@web/trpc/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
	FiCheck,
	FiChevronDown,
	FiCopy,
	FiCreditCard,
	FiLogOut,
} from "react-icons/fi";
import { usePhixWallet } from "../_hooks/usePhixWallet";
import { useWalletBalance } from "../_hooks/useWalletBalance";

export const Navbar = () => {
	const { ready, authenticated, address, login, logout, isConnected } =
		usePhixWallet();

	const {
		data: balance,
		isLoading: isBalanceLoading,
		isError: isBalanceError,
	} = useWalletBalance(address);

	const pathname = usePathname();
	const isActive = (href: string) =>
		pathname === href || pathname.startsWith(`${href}/`);

	// DB-only counts (no on-chain reads), so cheap enough for the navbar badge.
	const { data: overview } = api.portfolio.getPositionsOverview.useQuery(
		{ walletAddress: address ?? "" },
		{
			enabled: isConnected && Boolean(address),
			refetchInterval: 30_000,
		},
	);
	const inProgressBets = overview
		? overview.active + overview.awaitingResolution
		: 0;

	const [isOpen, setIsOpen] = useState(false);
	const [copied, setCopied] = useState(false);

	const truncatedAddress = address
		? `${address.slice(0, 4)}...${address.slice(-4)}`
		: "";

	const solBalance = isBalanceError
		? "Unavailable"
		: isBalanceLoading || !balance
			? "—"
			: balance.sol.toFixed(4);

	const usdcBalance = isBalanceError
		? "Unavailable"
		: isBalanceLoading || !balance
			? "—"
			: balance.mockUSDC.toFixed(2);

	const handleCopy = async () => {
		if (!address) return;

		try {
			await navigator.clipboard.writeText(address);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch (error) {
			console.error("Failed to copy address:", error);
		}
	};

	const handleDisconnect = async () => {
		try {
			await logout();
			setIsOpen(false);
			setCopied(false);
		} catch (error) {
			console.error("Failed to disconnect:", error);
		}
	};

	return (
		<header className="border-line bg-page sticky top-0 z-50 w-full shrink-0 border-b">
			<div className="flex h-14 items-stretch justify-between">
				<Link
					aria-label="Clutch home"
					className="clip-slant bg-live font-display flex items-center pr-8 pl-4 text-2xl leading-none text-white uppercase transition-colors hover:bg-[#c81d28] sm:pr-10 sm:pl-6 sm:text-[1.7rem]"
					href="/"
				>
					Clutch
				</Link>

				<nav className="flex items-center gap-2 pr-3 sm:gap-5 sm:pr-6">
					<span
						aria-label="On air"
						className="flex items-center gap-1.5 text-sm font-bold tracking-[0.12em] text-white uppercase"
						role="img"
					>
						<span className="bg-live size-2.5 rounded-full motion-safe:animate-pulse" />
						<span aria-hidden="true" className="hidden min-[400px]:inline">
							On air
						</span>
					</span>

					<Link
						aria-current={isActive("/my-bets") ? "page" : undefined}
						className={`hover:border-accent flex min-h-11 items-center gap-1.5 border-b-2 px-1 text-sm font-bold tracking-[0.12em] whitespace-nowrap uppercase transition hover:text-white ${
							isActive("/my-bets")
								? "border-accent text-white"
								: "text-muted border-transparent"
						}`}
						href="/my-bets"
					>
						My bets
						{inProgressBets > 0 && (
							<span className="bg-live min-w-5 px-1 text-center text-xs leading-5 text-white tabular-nums">
								{inProgressBets}
								<span className="sr-only"> in progress</span>
							</span>
						)}
					</Link>

					<Link
						aria-current={isActive("/portfolio") ? "page" : undefined}
						className={`hover:border-accent hidden min-h-11 items-center border-b-2 px-1 text-sm font-bold tracking-[0.12em] uppercase transition hover:text-white md:flex ${
							isActive("/portfolio")
								? "border-accent text-white"
								: "text-muted border-transparent"
						}`}
						href="/portfolio"
					>
						Portfolio
					</Link>

					{isConnected && (
						<div className="bg-surface hidden px-3 py-1.5 sm:flex">
							<span className="text-sm font-semibold text-white tabular-nums">
								{usdcBalance}
								{!isBalanceError && balance && " USDC"}
							</span>
						</div>
					)}

					<div className="relative">
						{!isConnected ? (
							<button
								className="bg-accent text-page flex min-h-11 cursor-pointer items-center gap-2 px-3 text-sm font-bold tracking-wider uppercase transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60 sm:px-4"
								disabled={!ready || authenticated}
								onClick={login}
								type="button"
							>
								<FiCreditCard size={16} />

								{!ready
									? "Loading..."
									: authenticated
										? "Connecting..."
										: "Connect Wallet"}
							</button>
						) : (
							<>
								<button
									aria-expanded={isOpen}
									className="bg-accent text-page flex min-h-11 cursor-pointer items-center gap-2 px-3 text-sm font-bold tracking-wider uppercase transition hover:bg-white sm:px-4"
									onClick={() => setIsOpen((prev) => !prev)}
									type="button"
								>
									{truncatedAddress}

									<FiChevronDown
										className={`transition-transform ${
											isOpen ? "rotate-180" : ""
										}`}
										size={16}
									/>
								</button>

								{isOpen && (
									<>
										<button
											aria-label="Close wallet menu"
											className="fixed inset-0 z-10 cursor-default"
											onClick={() => setIsOpen(false)}
											type="button"
										/>

										<div className="border-accent bg-surface absolute top-full right-0 z-20 mt-px w-64 overflow-hidden border-t-4">
											<div className="border-line flex flex-col gap-1 border-b p-4">
												<span className="text-muted text-xs font-bold tracking-[0.14em] uppercase">
													Connected Wallet
												</span>
												<div className="flex w-full items-center justify-between">
													<span className="font-display text-xl leading-tight text-white uppercase">
														{truncatedAddress}
													</span>

													<span className="bg-line text-soft px-1.5 py-0.5 text-xs font-bold tracking-wider uppercase">
														Solana
													</span>
												</div>
											</div>

											<div className="border-line flex flex-col gap-3 border-b p-4">
												<span className="text-muted text-xs font-bold tracking-[0.14em] uppercase">
													Wallet Balances
												</span>

												<div className="flex items-center justify-between gap-2">
													<span className="text-soft text-sm">SOL</span>

													<span className="font-display text-lg text-white uppercase tabular-nums">
														{solBalance}
													</span>
												</div>

												<div className="flex items-center justify-between gap-2">
													<span className="text-soft text-sm">Mock USDC</span>

													<span className="font-display text-accent text-lg uppercase tabular-nums">
														{usdcBalance}
													</span>
												</div>
											</div>

											<div className="flex flex-col">
												<button
													className="hover:bg-line flex min-h-11 w-full cursor-pointer items-center gap-2 px-4 text-left text-sm font-bold tracking-wider text-white uppercase transition"
													onClick={handleCopy}
													type="button"
												>
													{copied ? (
														<FiCheck className="text-yes-ink" size={15} />
													) : (
														<FiCopy size={15} />
													)}

													{copied ? "Copied!" : "Copy Address"}
												</button>

												<button
													className="border-line text-live-ink hover:bg-live/15 flex min-h-11 w-full cursor-pointer items-center gap-2 border-t px-4 text-left text-sm font-bold tracking-wider uppercase transition"
													onClick={handleDisconnect}
													type="button"
												>
													<FiLogOut size={15} />
													Disconnect
												</button>
											</div>
										</div>
									</>
								)}
							</>
						)}
					</div>
				</nav>
			</div>
		</header>
	);
};
