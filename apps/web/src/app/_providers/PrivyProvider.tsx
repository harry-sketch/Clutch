"use client";

import { PrivyProvider } from "@privy-io/react-auth";
import { toSolanaWalletConnectors } from "@privy-io/react-auth/solana";
import { createSolanaRpc, createSolanaRpcSubscriptions } from "@solana/kit";
import { env } from "../../env";

interface Props {
	children: React.ReactNode;
}

export const PrivyProviderWrapper = ({ children }: Props) => {
	return (
		<PrivyProvider
			appId={env.NEXT_PUBLIC_PRIVY_APP_ID}
			config={{
				solana: {
					rpcs: {
						"solana:devnet": {
							rpc: createSolanaRpc("https://api.devnet.solana.com"),
							rpcSubscriptions: createSolanaRpcSubscriptions(
								"wss://api.devnet.solana.com",
							),
						},
					},
				},
				embeddedWallets: {
					ethereum: { createOnLogin: "users-without-wallets" },
					solana: { createOnLogin: "users-without-wallets" },
				},

				appearance: {
					walletChainType: "solana-only",
					walletList: ["phantom", "solflare", "detected_solana_wallets"],
				},
				externalWallets: { solana: { connectors: toSolanaWalletConnectors() } },
			}}
		>
			{children}
		</PrivyProvider>
	);
};
