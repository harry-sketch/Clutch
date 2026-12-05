import type { TPlatform } from "@phix/shared";
import PredictionSidebar from "@web/app/_components/market/PredictionSidebar";
import StreamDetails from "@web/app/_components/stream/StreamDetails";
import StreamInsights from "@web/app/_components/stream/StreamInsights";
import StreamPlayer from "@web/app/_components/stream/StreamPlayer";

interface Props {
  params: Promise<{ platform: TPlatform; identifier: string }>;
}

export default async function StreamPage({ params }: Props) {
  const { identifier, platform } = await params;

  return (
    <div className="flex min-h-0 w-full flex-col text-zinc-100 lg:h-[calc(100dvh-64px)] lg:overflow-hidden">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col p-3 sm:p-5 lg:overflow-hidden">
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6 lg:overflow-hidden xl:grid-cols-[minmax(0,1fr)_400px]">
          <section className="flex min-h-0 min-w-0 flex-col gap-4 lg:scrollbar-thin lg:gap-5 lg:overflow-y-auto">
            <StreamPlayer identifier={identifier} platform={platform} />
            <StreamDetails />
            <StreamInsights />
          </section>

          <PredictionSidebar />
        </div>
      </div>
    </div>
  );
}
