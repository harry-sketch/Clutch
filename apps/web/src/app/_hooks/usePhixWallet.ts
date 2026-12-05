"use client";

import { usePrivy } from "@privy-io/react-auth";
import { useWallets } from "@privy-io/react-auth/solana";

export const usePhixWallet = () => {
	const { ready, authenticated, user, login, logout } = usePrivy();

	const { ready: walletsReady, wallets } = useWallets();

	const wallet = authenticated ? (wallets[0] ?? null) : null;

	return {
		ready: ready && walletsReady,
		authenticated,
		user,
		wallet,
		address: wallet?.address ?? null,
		login,
		logout,
		isConnected: authenticated && Boolean(wallet),
	};
};
