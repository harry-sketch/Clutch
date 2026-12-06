"use client";

import Link from "next/link";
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
    <header className="sticky top-0 z-50 w-full shrink-0 border-b border-zinc-800 bg-[#09090b]">
      <div className="flex h-14 items-center justify-between px-4 sm:h-16 sm:px-6">
        <Link
          className="text-xl font-black tracking-tight text-emerald-400 sm:text-2xl"
          href="/"
        >
          PHIX.ai
        </Link>

        <nav className="flex items-center gap-3 sm:gap-6">
          <Link
            className="hidden cursor-pointer text-sm text-emerald-400 transition hover:text-white md:block border-b border-emerald-400"
            href="/portfolio"
          >
            Portfolio
          </Link>

          {isConnected && (
            <div className="hidden rounded-lg border border-emerald-400 bg-zinc-900/50 px-3 py-1.5 sm:flex">
              <span className="text-sm font-semibold text-emerald-400 tabular-nums">
                {usdcBalance}
                {!isBalanceError && balance && " USDC"}
              </span>
            </div>
          )}

          <div className="relative">
            {!isConnected ? (
              <button
                className="flex cursor-pointer items-center gap-2 rounded-lg bg-emerald-400 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60 sm:px-4 sm:text-sm"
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
                  className="flex cursor-pointer items-center gap-2 rounded-lg border-2 border-emerald-400 bg-emerald-400 px-3 py-1.5 text-xs font-semibold text-emerald-950 transition hover:bg-emerald-300 sm:px-4 sm:text-sm"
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

                    <div className="absolute top-full right-0 z-20 mt-2 w-64 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 shadow-xl">
                      <div className="flex flex-col gap-1 border-b border-zinc-800 p-4">
                        <span className="text-xs text-zinc-200">
                          Connected Wallet
                        </span>
                        <div className="flex w-full items-center justify-between">
                          <span className="text-sm font-semibold text-zinc-200">
                            {truncatedAddress}
                          </span>

                          <span className="text-xs text-emerald-400">
                            Solana
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3 border-b border-zinc-800 p-4">
                        <span className="text-xs font-medium text-zinc-200">
                          Wallet Balances
                        </span>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-emerald-400">SOL</span>

                          <span className="text-sm font-medium text-emerald-400 tabular-nums">
                            {solBalance}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-emerald-400">
                            Mock USDC
                          </span>

                          <span className="text-sm font-semibold text-emerald-400 tabular-nums">
                            {usdcBalance}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1 p-1.5">
                        <button
                          className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm text-zinc-300 transition hover:bg-zinc-800"
                          onClick={handleCopy}
                          type="button"
                        >
                          {copied ? (
                            <FiCheck className="text-emerald-400" size={15} />
                          ) : (
                            <FiCopy size={15} />
                          )}

                          {copied ? "Copied!" : "Copy Address"}
                        </button>

                        <button
                          className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm text-red-400 transition hover:bg-red-400/10"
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
