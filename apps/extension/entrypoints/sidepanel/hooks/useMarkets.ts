import type { IStreamContext } from "@phix/shared";
import {
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  GET_MARKETS,
  type TMarketView,
  type TStreamData,
  type TStreamKey,
} from "@/types";
import {
  getNextMarketExpiry,
  getStreamKey,
  sendBackgroundRequest,
  sortMarkets,
  toMarkets,
} from "@/utils";

const MARKET_REFRESH_INTERVAL = 30_000;

export const useMarkets = (
  activeStream: IStreamContext | null,
  streamKeyRef: RefObject<string | null>,
) => {
  const marketRequestId = useRef<number>(0);

  const fetchingKeyRef = useRef<string | null>(null);

  const [streamMarkets, setStreamMarkets] = useState<TStreamData<
    TMarketView[]
  > | null>(null);

  const [loadingKey, setLoadingKey] = useState<string | null>(null);

  const [streamError, setStreamError] = useState<TStreamData<string> | null>(
    null,
  );

  const fetchMarkets = useCallback(
    async (stream: TStreamKey, silent = false) => {
      const key = getStreamKey(stream);

      if (!key || key !== streamKeyRef.current) return;

      if (silent && fetchingKeyRef.current === key) return;

      const nextMarketRequestId = ++marketRequestId.current;

      fetchingKeyRef.current = key;

      if (!silent) {
        setLoadingKey(key);
        setStreamError(null);
      }

      const isCurrentRequest = () =>
        nextMarketRequestId === marketRequestId.current &&
        key === streamKeyRef.current;

      try {
        const response = await sendBackgroundRequest<TMarketView[]>({
          type: GET_MARKETS,
          stream: {
            platform: stream.platform,
            identifier: stream.identifier,
          },
        });

        if (!isCurrentRequest()) return;

        if (!response.ok) {
          if (silent) {
            console.error("Failed to refresh markets:", response.error);

            return;
          }

          setStreamError({
            streamKey: key,
            data: response.error,
          });

          return;
        }

        setStreamMarkets({
          streamKey: key,
          data: toMarkets(response.data),
        });

        setStreamError(null);
      } catch (error) {
        if (!isCurrentRequest()) return;

        if (silent) {
          console.error("Failed to refresh markets:", error);
          return;
        }

        setStreamError({
          streamKey: key,
          data:
            error instanceof Error
              ? error.message
              : "Unable to load prediction markets",
        });
      } finally {
        if (isCurrentRequest()) {
          fetchingKeyRef.current = null;
          setLoadingKey(null);
        }
      }
    },
    [streamKeyRef],
  );

  useEffect(() => {
    if (!activeStream?.platform || !activeStream.identifier) {
      return;
    }

    const stream: TStreamKey = {
      platform: activeStream.platform,
      identifier: activeStream.identifier,
    };

    void fetchMarkets(stream);

    const interval = setInterval(() => {
      void fetchMarkets(stream, true);
    }, MARKET_REFRESH_INTERVAL);

    return () => {
      clearInterval(interval);

      marketRequestId.current++;

      fetchingKeyRef.current = null;
    };
  }, [activeStream?.platform, activeStream?.identifier, fetchMarkets]);

  const streamKey = getStreamKey(activeStream);

  const [now, setNow] = useState(() => Date.now());

  const activeStreamMarkets = useMemo(
    () =>
      streamMarkets?.streamKey === streamKey
        ? sortMarkets(streamMarkets.data, now)
        : [],
    [streamMarkets, streamKey, now],
  );

  useEffect(() => {
    const nextExpiry = getNextMarketExpiry(activeStreamMarkets);

    if (nextExpiry === null) return;

    const timeout = setTimeout(
      () => setNow(Date.now()),
      Math.max(0, nextExpiry - Date.now()) + 50,
    );

    return () => clearTimeout(timeout);
  }, [activeStreamMarkets]);

  const marketsError =
    streamError?.streamKey === streamKey ? streamError.data : null;

  const isMarketsLoading =
    streamKey !== null &&
    (loadingKey === streamKey ||
      (streamMarkets?.streamKey !== streamKey &&
        streamError?.streamKey !== streamKey));

  return {
    activeStreamMarkets,
    fetchMarkets,
    isMarketsLoading,
    marketsError,
  };
};
