import "@web/styles/globals.css";
import type { Metadata } from "next";
import { Geist } from "next/font/google";

import { TRPCReactProvider } from "@web/trpc/react";
import { HydrateClient } from "@web/trpc/server";

export const metadata: Metadata = {
  title: "Clutch",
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
    <html className={`${geist.variable}`} lang="en">
      <body>
        <TRPCReactProvider>
          <HydrateClient>
            <main className="flex min-h-screen flex-col items-center justify-center bg-linear-to-b from-[#2e026d] to-[#15162c] text-white">
              {children}
            </main>
          </HydrateClient>
        </TRPCReactProvider>
      </body>
    </html>
  );
}
