import { Suspense } from "react";
import TradingPage from "../../_components/market/TradingPage";

interface Props {
  params: Promise<{ marketPda: string }>;
}

export default async function MarketPage({ params }: Props) {
  const { marketPda } = await params;

  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-zinc-400">Loading market...</div>
      }
    >
      <TradingPage marketPda={marketPda} />
    </Suspense>
  );
}
