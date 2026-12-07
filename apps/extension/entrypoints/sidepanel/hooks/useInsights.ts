import type { IInsights, IStreamContext } from "@phix/shared";
import { type RefObject, useEffect, useRef, useState } from "react";
import {
  GENERATE_INSIGHTS,
  GET_STREAM_INSIGHTS,
  type TStreamData,
  type TStreamKey,
} from "@/types";
import { getStreamKey, isInsights, sendBackgroundRequest } from "@/utils";

const INSIGHTS_REFRESH_INTERVAL = 30_000;

export const useInsights = (
  activeStream: IStreamContext | null,
  streamKeyRef: RefObject<string | null>,
  fetchMarkets: (stream: TStreamKey) => Promise<void>,
) => {
  const [streamInsights, setStreamInsights] =
    useState<TStreamData<IInsights | null> | null>(null);

  const [streamError, setStreamError] = useState<TStreamData<string> | null>(
    null,
  );

  const [loadingKey, setLoadingKey] = useState<string | null>(null);

  const insightsRequestId = useRef(0);

  const fetchingKeyRef = useRef<string | null>(null);

  const generatingKeysRef = useRef(new Set<string>());

  const [generatingKeys, setGeneratingKeys] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  const streamKey = getStreamKey(activeStream);

  const platform = activeStream?.platform;
  const identifier = activeStream?.identifier;

  const activeStreamInsights =
    streamInsights?.streamKey === streamKey ? streamInsights.data : null;

  const errorMessage =
    streamError?.streamKey === streamKey ? streamError.data : null;

  const isGenerating = streamKey !== null && generatingKeys.has(streamKey);

  const isInsightsLoading =
    streamKey !== null &&
    !isGenerating &&
    (loadingKey === streamKey ||
      (streamInsights?.streamKey !== streamKey &&
        streamError?.streamKey !== streamKey));

  useEffect(() => {
    if (!platform || !identifier || !streamKey) return;

    const fetchInsights = async (silent = false) => {
      if (streamKey !== streamKeyRef.current) return;

      if (generatingKeysRef.current.has(streamKey)) return;

      if (fetchingKeyRef.current === streamKey) return;

      const requestId = ++insightsRequestId.current;

      fetchingKeyRef.current = streamKey;

      if (!silent) {
        setLoadingKey(streamKey);
        setStreamError(null);
      }

      const isCurrentRequest = () =>
        requestId === insightsRequestId.current &&
        streamKey === streamKeyRef.current;

      const handleError = (message: string) => {
        if (silent) {
          console.error("Failed to refresh insights:", message);
          return;
        }

        setStreamError({
          streamKey,
          data: message,
        });
      };

      try {
        const response = await sendBackgroundRequest<
          IInsights["analysis"] | null
        >({
          type: GET_STREAM_INSIGHTS,
          stream: { platform, identifier },
        });

        if (!isCurrentRequest()) return;

        if (!response.ok) {
          handleError(response.error);
          return;
        }

        if (response.data === null) {
          setStreamInsights({
            streamKey,
            data: null,
          });

          setStreamError(null);
          return;
        }

        const insights = {
          analysis: response.data,
          markets: [],
        };

        if (!isInsights(insights)) {
          handleError("Received malformed saved insights");
          return;
        }

        setStreamInsights({
          streamKey,
          data: insights,
        });

        setStreamError(null);
      } catch (error) {
        if (!isCurrentRequest()) return;

        handleError(
          error instanceof Error
            ? error.message
            : "Unable to load saved insights",
        );
      } finally {
        if (isCurrentRequest()) {
          fetchingKeyRef.current = null;
          setLoadingKey(null);
        }
      }
    };

    void fetchInsights();

    const interval = setInterval(() => {
      void fetchInsights(true);
    }, INSIGHTS_REFRESH_INTERVAL);

    return () => {
      clearInterval(interval);
      insightsRequestId.current++;
      fetchingKeyRef.current = null;
    };
  }, [platform, identifier, streamKey, streamKeyRef]);

  const handleGenerateInsights = async () => {
    if (!activeStream || !streamKey) return;

    if (streamKey !== streamKeyRef.current) return;

    if (generatingKeysRef.current.has(streamKey)) return;

    const stream: TStreamKey = {
      platform: activeStream.platform,
      identifier: activeStream.identifier,
    };

    insightsRequestId.current++;

    fetchingKeyRef.current = null;

    setLoadingKey(null);

    generatingKeysRef.current.add(streamKey);

    setGeneratingKeys((prev) => new Set(prev).add(streamKey));

    setStreamError(null);

    try {
      const response = await sendBackgroundRequest<IInsights>({
        type: GENERATE_INSIGHTS,
        stream,
      });

      if (streamKey !== streamKeyRef.current) return;

      if (!response.ok) {
        setStreamError({
          streamKey,
          data: response.error,
        });

        return;
      }

      if (!isInsights(response.data)) {
        setStreamError({
          streamKey,
          data: "Received a malformed response",
        });

        return;
      }

      setStreamInsights({
        streamKey,
        data: response.data,
      });

      setStreamError(null);

      await fetchMarkets(stream);
    } catch (error) {
      if (streamKey !== streamKeyRef.current) return;

      setStreamError({
        streamKey,
        data:
          error instanceof Error
            ? error.message
            : "Unable to generate insights",
      });
    } finally {
      generatingKeysRef.current.delete(streamKey);

      setGeneratingKeys((prev) => {
        const next = new Set(prev);
        next.delete(streamKey);
        return next;
      });
    }
  };

  return {
    activeStreamInsights,
    isInsightsLoading,
    isGenerating,
    errorMessage,
    handleGenerateInsights,
  };
};
