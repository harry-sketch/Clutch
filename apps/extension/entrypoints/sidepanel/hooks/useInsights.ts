import type { IInsights, IStreamContext } from "@phix/shared";
import { type RefObject, useState } from "react";
import { GENERATE_INSIGHTS, type TStreamData, type TStreamKey } from "@/types";
import { getStreamKey, isInsights, sendBackgroundRequest } from "@/utils";

export const useInsights = (
  activeStream: IStreamContext | null,
  streamKeyRef: RefObject<string | null>,
  fetchMarkets: (stream: TStreamKey) => Promise<void>,
) => {
  const [streamInsights, setStreamInsights] =
    useState<TStreamData<IInsights> | null>(null);

  const [streamError, setStreamError] = useState<TStreamData<string> | null>(
    null,
  );

  const [generatingKeys, setGeneratingKeys] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  const streamKey = getStreamKey(activeStream);

  const activeStreamInsights =
    streamInsights?.streamKey === streamKey ? streamInsights?.data : null;

  const errorMessage =
    streamError?.streamKey === streamKey ? streamError.data : null;

  const isGenerating = streamKey !== null && generatingKeys.has(streamKey);

  const handleGenerateInsights = async () => {
    if (!activeStream || !streamKey) return;

    const { identifier, platform } = activeStream;

    const stream: TStreamKey = {
      platform,
      identifier,
    };

    setGeneratingKeys((prev) => new Set(prev).add(streamKey));
    setStreamError(null);

    try {
      const response = await sendBackgroundRequest<IInsights>({
        type: GENERATE_INSIGHTS,
        stream,
      });

      if (streamKey !== streamKeyRef.current) return;

      if (!response.ok) {
        setStreamError({ streamKey, data: response.error });
        return;
      }

      if (!isInsights(response.data)) {
        setStreamError({
          streamKey,
          data: "Received a malformed response",
        });
        return;
      }

      setStreamInsights({ streamKey, data: response.data });

      await fetchMarkets(stream);
    } finally {
      setGeneratingKeys((prev) => {
        const next = new Set(prev);
        next.delete(streamKey);
        return next;
      });
    }
  };

  return {
    activeStreamInsights,
    isGenerating,
    errorMessage,
    handleGenerateInsights,
  };
};
