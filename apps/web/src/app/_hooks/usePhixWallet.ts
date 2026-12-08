"use client";

import { usePrivy } from "@privy-io/react-auth";
import { useWallets } from "@privy-io/react-auth/solana";

export const usePhixWallet = () => {
	const { ready, authenticated, user, login, logout, connectWallet } =
		usePrivy();

	const { ready: walletsReady, wallets } = useWallets();

	const wallet = authenticated ? (wallets[0] ?? null) : null;

	return {
		ready: ready && walletsReady,
		authenticated,
		user,
		wallet,
		address: wallet?.address ?? null,
		login,
		// Privy's login() does nothing for a signed-in user, so a session whose
		// wallet is gone (e.g. Phantom disconnected) needs the connect modal.
		connect: () => (authenticated ? connectWallet() : login()),
		logout,
		isConnected: authenticated && Boolean(wallet),
	};
};
