import "@web/styles/globals.css";
import { Navbar } from "@web/app/_components/Navbar";
import { TRPCReactProvider } from "@web/trpc/react";
import { HydrateClient } from "@web/trpc/server";
import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { PrivyProviderWrapper } from "./_providers/PrivyProvider";

export const metadata: Metadata = {
	title: "Phix.ai",
	description: "Predict the next moment.",
	icons: [{ rel: "icon", url: "/favicon.ico" }],
};

const geist = Geist({
	subsets: ["latin"],
	variable: "--font-geist-sans",
});

export default function RootLayout({
	children,
}: Readonly<{ children: React.ReactNode }>) {
	return (
		<html className={geist.variable} lang="en">
			<body suppressHydrationWarning>
				<TRPCReactProvider>
					<PrivyProviderWrapper>
						<HydrateClient>
							<div className="flex min-h-screen w-full flex-col bg-[#09090b] text-white">
								<Navbar />

								<div className="flex w-full flex-1 flex-col">{children}</div>
							</div>
						</HydrateClient>
					</PrivyProviderWrapper>
				</TRPCReactProvider>
			</body>
		</html>
	);
}
