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
  const windowIdRef = useRef<number | undefined>(undefined);
  const contextRequestId = useRef<number>(0);

  const [activeStream, setActiveStream] = useState<IStreamContext | null>(null);

  useEffect(() => {
    const nextRequestId = ++contextRequestId.current;

    const fetchContext = async () => {
      const currentWindow = await browser.windows
        .getCurrent()
        .catch(() => null);

      windowIdRef.current = currentWindow?.id;

      if (nextRequestId !== contextRequestId.current) return;

      const response = await sendBackgroundRequest<IStreamContext | null>({
        type: GET_STREAM_CONTEXT,
        windowId: currentWindow?.id,
      });

      if (nextRequestId !== contextRequestId.current) return;

      if (!response.ok) {
        console.error(response.error);
        return;
      }

      const context = isStreamKey(response.data) ? response.data : null;

      setActiveStream((prev) => mergeStreamContext(prev, context));
    };

    void fetchContext();

    return () => {
      if (nextRequestId === contextRequestId.current) {
        contextRequestId.current++;
      }
    };
  }, []);

  useEffect(() => {
    const handleMsg: TMessageListener = (message, sender) => {
      if (!isRecord(message) || message.type !== GET_STREAM_CONTEXT) return;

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
      setActiveStream((prev) =>
        mergeStreamContext(prev, payload as IStreamContext | null),
      );
    };

    browser.runtime.onMessage.addListener(handleMsg);

    return () => {
      browser.runtime.onMessage.removeListener(handleMsg);
    };
  }, []);

  return { activeStream };
};
