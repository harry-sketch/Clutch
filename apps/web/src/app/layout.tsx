import "@web/styles/globals.css";
import { Navbar } from "@web/app/_components/Navbar";
import { TRPCReactProvider } from "@web/trpc/react";
import { HydrateClient } from "@web/trpc/server";
import type { Metadata } from "next";
import { Anton, Barlow_Condensed } from "next/font/google";
import { PrivyProviderWrapper } from "./_providers/PrivyProvider";

export const metadata: Metadata = {
	applicationName: "Clutch",
	title: "Clutch — Predict What Happens Next",
	description:
		"AI-powered prediction markets for livestreams. Watch, predict, and participate.",
	icons: [
		{ rel: "icon", url: "/favicon.ico", sizes: "48x48" },
		{ rel: "icon", url: "/logo.svg", type: "image/svg+xml" },
	],
};

const anton = Anton({
	subsets: ["latin"],
	weight: "400",
	variable: "--font-anton",
});

const barlowCondensed = Barlow_Condensed({
	subsets: ["latin"],
	weight: ["500", "600", "700"],
	variable: "--font-barlow-condensed",
});

export default function RootLayout({
	children,
}: Readonly<{ children: React.ReactNode }>) {
	return (
		<html className={`${anton.variable} ${barlowCondensed.variable}`} lang="en">
			<body className="font-sans font-medium" suppressHydrationWarning>
				<TRPCReactProvider>
					<PrivyProviderWrapper>
						<HydrateClient>
							<div className="bg-page flex min-h-screen w-full flex-col text-white">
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
