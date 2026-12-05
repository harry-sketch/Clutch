import type { IMarketView, TPlatform } from "@phix/shared";
import PredictionSidebar from "@web/app/_components/market/PredictionSidebar";
import StreamDetails from "@web/app/_components/stream/StreamDetails";
import StreamInsights from "@web/app/_components/stream/StreamInsights";
import StreamPlayer from "@web/app/_components/stream/StreamPlayer";
import { getMarketsByStreamId } from "@web/server/modules/market/market.repository";
import { findStream } from "@web/server/modules/stream/stream.repository";
import { notFound } from "next/navigation";

interface Props {
  params: Promise<{ platform: TPlatform; identifier: string }>;
}

export default async function StreamPage({ params }: Props) {
  const { identifier, platform } = await params;

  const stream = await findStream(platform, identifier);

  if (!stream) notFound();

  const markets = await getMarketsByStreamId(stream?.id);

  const marketView: IMarketView[] = markets.map((m) => ({
    id: m.id,
    marketPda: m.marketPda,
    outcome: m.outcome,
    question: m.question,
    status: m.status,
    streamId: m.streamId,
    expiresAt: m.expiresAt,
    resolutionCriteria: m.resolutionCriteria,
    resolutionSource: m.resolutionSource,
  }));

  return (
    <div className="flex min-h-0 w-full flex-col text-zinc-100 lg:h-[calc(100dvh-64px)] lg:overflow-hidden">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col p-3 sm:p-5 lg:overflow-hidden">
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6 lg:overflow-hidden xl:grid-cols-[minmax(0,1fr)_400px]">
          <section className="flex min-h-0 min-w-0 flex-col gap-4 lg:scrollbar-thin lg:gap-5 lg:overflow-y-auto">
            <StreamPlayer identifier={identifier} platform={platform} />
            <StreamDetails stream={stream} />
            <StreamInsights />
          </section>

          <PredictionSidebar marketView={marketView} />
        </div>
      </div>
    </div>
  );
}
