import type { IStreamContext } from "@phix/shared";
import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  GET_MARKETS,
  type TMarketView,
  type TStreamData,
  type TStreamKey,
} from "@/types";
import { getStreamKey, sendBackgroundRequest, toMarkets } from "@/utils";

export const useMarkets = (
  activeStream: IStreamContext | null,
  streamKeyRef: RefObject<string | null>,
) => {
  const marketRequestId = useRef<number>(0);

  const [streamMarkets, setStreamMarkets] = useState<TStreamData<
    TMarketView[]
  > | null>(null);

  const fetchMarkets = useCallback(
    async (stream: TStreamKey) => {
      const key = getStreamKey(stream);

      const nextMarketRequestId = ++marketRequestId.current;

      const response = await sendBackgroundRequest<TMarketView[]>({
        type: GET_MARKETS,
        stream: { platform: stream.platform, identifier: stream.identifier },
      });

      if (nextMarketRequestId !== marketRequestId.current) return;

      if (!key || key !== streamKeyRef.current) return;

      if (!response.ok) {
        console.error("Failed to load markets:", response.error);
        return;
      }

      setStreamMarkets({ streamKey: key, data: toMarkets(response.data) });
    },
    [streamKeyRef],
  );

  useEffect(() => {
    if (!activeStream?.platform || !activeStream.identifier) return;

    void fetchMarkets({
      platform: activeStream.platform,
      identifier: activeStream.identifier,
    });
  }, [activeStream?.platform, activeStream?.identifier, fetchMarkets]);

  const streamKey = getStreamKey(activeStream);

  const activeStreamMarkets =
    streamMarkets?.streamKey === streamKey ? streamMarkets.data : [];

  return { activeStreamMarkets, fetchMarkets };
};
