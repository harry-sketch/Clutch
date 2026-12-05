"use client";

import { PrivyProvider } from "@privy-io/react-auth";
import { toSolanaWalletConnectors } from "@privy-io/react-auth/solana";
import { env } from "../../env";

interface Props {
	children: React.ReactNode;
}

export const PrivyProviderWrapper = ({ children }: Props) => {
	return (
		<PrivyProvider
			appId={env.NEXT_PUBLIC_PRIVY_APP_ID}
			config={{
				embeddedWallets: {
					ethereum: { createOnLogin: "users-without-wallets" },
					solana: { createOnLogin: "users-without-wallets" },
				},
				appearance: { walletChainType: "solana-only" },
				externalWallets: { solana: { connectors: toSolanaWalletConnectors() } },
			}}
		>
			{children}
		</PrivyProvider>
	);
};
