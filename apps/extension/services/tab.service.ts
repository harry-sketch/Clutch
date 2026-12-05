import type { IChatBuffer } from "@phix/shared";
import {
  broadcastStreamContext,
  getStreamContext,
  isPhixPage,
  isSameStream,
  resolveTabStreamContext,
} from "@/utils";

interface ITabServiceOptions {
  getExistingBuffer: (tabId: number) => IChatBuffer | undefined;
  releaseBuffer: (tabId: number) => void;
}

export const registerTabListeners = ({
  getExistingBuffer,
  releaseBuffer,
}: ITabServiceOptions) => {
  browser.tabs.onActivated.addListener(async ({ tabId, windowId }) => {
    const tab = await browser.tabs.get(tabId).catch(() => null);

    console.log("Phix Detection Debug:", {
      url: tab?.url,
      isPhixPage: isPhixPage(tab?.url ?? ""),
    });

    const stream = tab?.url
      ? await resolveTabStreamContext(tabId, tab.url)
      : null;

    await broadcastStreamContext(stream, windowId, isPhixPage(tab?.url ?? ""));
  });

  browser.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
    if (!changeInfo.url) return;

    const buffer = getExistingBuffer(tabId);

    if (
      buffer &&
      !isSameStream(buffer.stream, getStreamContext(changeInfo.url))
    ) {
      releaseBuffer(tabId);
    }

    if (!tab.active) return;

    const stream = await resolveTabStreamContext(tabId, changeInfo.url);

    await broadcastStreamContext(
      stream,
      tab.windowId,
      isPhixPage(tab?.url ?? ""),
    );
  });

  browser.tabs.onRemoved.addListener((tabId) => {
    releaseBuffer(tabId);
  });
};
