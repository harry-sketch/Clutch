import type { IStreamContext } from "@phix/shared";
import { useEffect, useRef, useState } from "react";
import { GET_STREAM_CONTEXT, type TMessageListener } from "@/types";
import {
  isRecord,
  isStreamKey,
  mergeStreamContext,
  sendBackgroundRequest,
} from "@/utils";

export const useActiveStream = () => {
  const [isPhixPage, setIsPhixPage] = useState(false);

  const [isLoading, setIsLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const windowIdRef = useRef<number | undefined>(undefined);

  const contextRequestId = useRef<number>(0);

  const [activeStream, setActiveStream] = useState<IStreamContext | null>(null);

  useEffect(() => {
    const nextRequestId = ++contextRequestId.current;

    const fetchContext = async () => {
      try {
        const currentWindow = await browser.windows
          .getCurrent()
          .catch(() => null);

        if (nextRequestId !== contextRequestId.current) return;

        windowIdRef.current = currentWindow?.id;

        const response = await sendBackgroundRequest<{
          stream: IStreamContext | null;
          isPhixPage: boolean;
        }>({
          type: GET_STREAM_CONTEXT,
          windowId: currentWindow?.id,
        });

        if (nextRequestId !== contextRequestId.current) return;

        if (!response.ok) {
          setError(response.error);
          return;
        }

        const context = isStreamKey(response.data.stream)
          ? response.data.stream
          : null;

        setIsPhixPage(response.data.isPhixPage === true);

        setActiveStream((prev) => mergeStreamContext(prev, context));

        setError(null);
      } catch (error) {
        if (nextRequestId !== contextRequestId.current) return;

        setError(
          error instanceof Error
            ? error.message
            : "Unable to detect active stream",
        );
      } finally {
        if (nextRequestId === contextRequestId.current) {
          setIsLoading(false);
        }
      }
    };

    void fetchContext();

    return () => {
      contextRequestId.current++;
    };
  }, []);

  useEffect(() => {
    const handleMsg: TMessageListener = (message, sender) => {
      if (!isRecord(message) || message.type !== GET_STREAM_CONTEXT) {
        return;
      }

      if (!("payload" in message)) return;

      const payload = message.payload;

      if (payload !== null && !isStreamKey(payload)) return;

      if (sender.tab && !sender.tab.active) return;

      const sourceWindowId = sender.tab?.windowId ?? message.windowId;

      if (
        windowIdRef.current !== undefined &&
        typeof sourceWindowId === "number" &&
        sourceWindowId !== windowIdRef.current
      ) {
        return;
      }

      contextRequestId.current++;

      if (!sender.tab) {
        setIsPhixPage(message.isPhixPage === true);
      }

      setActiveStream((prev) =>
        mergeStreamContext(prev, payload as IStreamContext | null),
      );

      setError(null);
      setIsLoading(false);
    };

    browser.runtime.onMessage.addListener(handleMsg);

    return () => {
      browser.runtime.onMessage.removeListener(handleMsg);
    };
  }, []);

  return {
    activeStream,
    isPhixPage,
    isLoading,
    error,
  };
};
