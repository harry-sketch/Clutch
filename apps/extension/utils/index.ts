import type {
  IChatMessage,
  IInsights,
  IStreamContext,
  IVideoObservationBatch,
  TPlatform,
} from "@phix/shared";
import {
  BASE_URL,
  GET_MARKETS,
  GET_STREAM_CONTEXT,
  GET_STREAM_METADATA,
  NEW_CHAT_MESSAGE,
  NEW_VIDEO_BATCH,
  PLATFORMS,
  type TMarketView,
  type TMessageResponse,
  type TStreamKey,
} from "@/types";
import { client } from "../lib/trpc";

export const detectPlatform = (url: string): TPlatform | null => {
  try {
    const hostname = new URL(url).hostname.replace(/^www\./, "");

    if (hostname === "youtube.com") {
      return "youtube";
    }

    if (hostname === "twitch.tv") {
      return "twitch";
    }

    if (hostname === "kick.com") {
      return "kick";
    }

    return null;
  } catch {
    return null;
  }
};

export const isStreamKey = (value: unknown): value is TStreamKey => {
  if (typeof value !== "object" || value === null) return false;

  const { platform, identifier } = value as Record<string, unknown>;

  return (
    typeof identifier === "string" &&
    identifier.length > 0 &&
    PLATFORMS.includes(platform as TPlatform)
  );
};

export const getStreamKey = (stream: TStreamKey | null | undefined) =>
  stream ? `${stream.platform}:${stream.identifier}` : null;

export const isYouTubeMetadataReady = (videoId: string): boolean => {
  const domVideoId = document
    .querySelector("ytd-watch-metadata")
    ?.getAttribute("video-id");

  if (domVideoId === videoId) {
    return true;
  }

  return false;
};

export const extractYouTubeVideoId = (url: string): string | null => {
  const parsedUrl = new URL(url);

  if (parsedUrl.pathname !== "/watch") return null;

  const videoId = parsedUrl.searchParams.get("v");

  return videoId;
};

export const extractChannelName = (url: string): string | null => {
  const paredUrl = new URL(url);
  return paredUrl.pathname.split("/")[1] || null;
};

export const getStreamContext = (url: string): IStreamContext | null => {
  const platform = detectPlatform(url);

  let identifier: string | null = null;

  if (platform === "youtube") {
    identifier = extractYouTubeVideoId(url);
  }

  if (platform === "kick" || platform === "twitch") {
    identifier = extractChannelName(url);
  }

  if (!platform || !identifier) return null;

  return {
    platform,
    identifier,
    url,
  };
};

export const isSameStream = (
  a: TStreamKey | null | undefined,
  b: TStreamKey | null | undefined,
) => !!a && !!b && a.platform === b.platform && a.identifier === b.identifier;

export const isPhixPage = (url: string): boolean => {
  try {
    return new URL(url).origin === BASE_URL;
  } catch {
    return false;
  }
};

export const broadcastStreamContext = async (
  stream: IStreamContext | null,
  windowId?: number,
  isPhixPage: boolean = false,
) => {
  try {
    if (typeof document === "undefined") {
      const contexts = await browser.runtime.getContexts({
        contextTypes: ["SIDE_PANEL"],
      });

      if (contexts.length === 0) return;
    }

    await browser.runtime.sendMessage({
      type: GET_STREAM_CONTEXT,
      payload: stream,
      windowId,
      isPhixPage,
    });
  } catch (error) {
    console.error(error);
  }
};

export const extractYouTubeVideoTitle = (): string | null => {
  const title = document
    .querySelector("ytd-watch-metadata #title h1 yt-formatted-string")
    ?.textContent?.trim();

  if (!title) return null;

  return title;
};

export const extractYouTubeViewerCount = () => {
  const label = document
    .querySelector("#view-count")
    ?.getAttribute("aria-label");

  if (!label?.includes("watching now")) return null;

  const value = label.replace("watching now", "").replace(/,/g, "").trim();

  if (!value) return null;

  const count = Number(value);

  return Number.isFinite(count) && count >= 0 ? count : null;
};

let activeTitleObserver: MutationObserver | null = null;

let activeTitleTimeout: ReturnType<typeof setTimeout> | null = null;

let viewerCountCleanup: (() => void) | undefined;

const cleanupTitleObserver = (): void => {
  activeTitleObserver?.disconnect();
  activeTitleObserver = null;

  if (activeTitleTimeout !== null) {
    clearTimeout(activeTitleTimeout);
    activeTitleTimeout = null;
  }
};

const cleanupStreamObservers = (): void => {
  cleanupTitleObserver();

  viewerCountCleanup?.();
  viewerCountCleanup = undefined;
};

export const extractYouTubeLiveStatus = (): boolean | null => {
  const element = document.querySelector(".ytp-time-display");

  if (!element) return null;

  return element.classList.contains("ytp-live");
};

export const extractYouTubeChatMessage = (
  element: Element,
): IChatMessage | null => {
  const messageId = element.id;
  const author = element.querySelector("#author-name")?.textContent.trim();
  const message = element.querySelector("#message")?.textContent.trim();
  const timestamp = element.querySelector("#timestamp")?.textContent.trim();

  if (!messageId || !author || !message || !timestamp) return null;

  return {
    id: messageId,
    author,
    message,
    timestamp,
  };
};

export const extractYouTubeChatMessages = (): IChatMessage[] | null => {
  const chatMessage: IChatMessage[] = [];

  const elements = document.querySelectorAll(
    "yt-live-chat-text-message-renderer",
  );

  for (const ele of elements) {
    const chat = extractYouTubeChatMessage(ele);

    if (!chat) continue;

    chatMessage.push(chat);
  }

  return chatMessage;
};

export const observeYouTubeChatMessages = () => {
  const container = document.querySelector(
    "yt-live-chat-item-list-renderer #items",
  );

  if (!container) return;

  const processedIds = new Set<string>();

  const existingMessages = extractYouTubeChatMessages();

  for (const chat of existingMessages ?? []) {
    if (processedIds.has(chat.id)) continue;

    processedIds.add(chat.id);

    void browser.runtime
      .sendMessage({
        type: NEW_CHAT_MESSAGE,
        payload: chat,
      })
      .catch(console.error);
  }

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (!(node instanceof Element)) continue;

        if (!node.matches("yt-live-chat-text-message-renderer")) continue;

        const chat = extractYouTubeChatMessage(node);

        if (!chat || processedIds.has(chat.id)) continue;

        processedIds.add(chat.id);

        void browser.runtime
          .sendMessage({
            type: NEW_CHAT_MESSAGE,
            payload: chat,
          })
          .catch(console.error);
      }
    }
  });

  observer.observe(container, {
    childList: true,
    subtree: true,
  });

  return () => {
    observer.disconnect();
    processedIds.clear();
  };
};

export const extractYouTubeStreamDuration = (): string | null => {
  const text = document
    .querySelector("ytd-watch-info-text #info")
    ?.textContent?.trim();

  if (!text?.startsWith("Started streaming")) return null;

  return text.replace("Started streaming", "").replace("ago", "").trim();
};

export const extractYouTubeChannelName = (): string | null => {
  const channelName = document
    .querySelector("ytd-video-owner-renderer #channel-name a")
    ?.textContent?.trim();

  return channelName || null;
};

export const observeYouTubeViewerCount = (stream: IStreamContext | null) => {
  if (!stream) return;

  const isValidStream = (): boolean => {
    const currentVideoId = extractYouTubeVideoId(window.location.href);

    return (
      currentVideoId === stream.identifier &&
      isYouTubeMetadataReady(stream.identifier)
    );
  };

  if (!isValidStream()) return;

  let previousCount = extractYouTubeViewerCount();

  void broadcastStreamContext({
    ...stream,
    viewerCount: previousCount,
  });

  const observer = new MutationObserver(() => {
    if (!isValidStream()) return;

    const viewerCount = extractYouTubeViewerCount();

    if (viewerCount === previousCount) return;

    previousCount = viewerCount;

    void broadcastStreamContext({
      ...stream,
      viewerCount,
    });
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["aria-label"],
  });

  return () => observer.disconnect();
};

export const handleYouTubeNavigation = (url: string): void => {
  cleanupStreamObservers();

  const stream = getStreamContext(url);

  if (stream?.platform !== "youtube") return;

  const title = isYouTubeMetadataReady(stream?.identifier)
    ? extractYouTubeVideoTitle()
    : null;

  if (title) {
    const channelName = extractYouTubeChannelName();
    const isLive = extractYouTubeLiveStatus();
    const duration = extractYouTubeStreamDuration();

    viewerCountCleanup = observeYouTubeViewerCount({
      ...stream,
      title,
      isLive,
      channelName,
      duration,
    });

    return;
  }

  activeTitleObserver = new MutationObserver(() => {
    if (!isYouTubeMetadataReady(stream.identifier)) return;

    const title = extractYouTubeVideoTitle();

    if (title) {
      cleanupTitleObserver();
      const channelName = extractYouTubeChannelName();
      const isLive = extractYouTubeLiveStatus();
      const duration = extractYouTubeStreamDuration();

      viewerCountCleanup = observeYouTubeViewerCount({
        ...stream,
        isLive,
        title,
        channelName,
        duration,
      });
    }
  });

  activeTitleObserver.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
  });

  activeTitleTimeout = setTimeout(() => {
    cleanupTitleObserver();
  }, 10000);
};

export const getYouTubeStreamMetadata = (
  url: string,
): IStreamContext | null => {
  const stream = getStreamContext(url);

  if (stream?.platform !== "youtube") return null;

  const isReady = isYouTubeMetadataReady(stream.identifier);

  if (!isReady) return null;

  const title = extractYouTubeVideoTitle();
  const channelName = extractYouTubeChannelName();
  const viewerCount = extractYouTubeViewerCount();
  const isLive = extractYouTubeLiveStatus();
  const duration = extractYouTubeStreamDuration();

  const obj: IStreamContext = {
    ...stream,
    title,
    viewerCount,
    channelName,
    isLive,
    duration,
  };

  return obj;
};

export const processChatBatch = async (
  stream: IStreamContext,
  messages: IChatMessage[],
): Promise<string> => {
  const result = await client.chat.ingest.mutate({
    identifier: stream.identifier,
    messages,
    platform: stream.platform,
    channelName: stream.channelName,
    title: stream.title,
  });

  return result.streamId;
};

export const processVideoBatch = async (batch: IVideoObservationBatch) => {
  return client.video.ingest.mutate(batch);
};

export const getStreamMetadata = async (
  tabId: number,
): Promise<IStreamContext | null> => {
  try {
    const metadata = await browser.tabs.sendMessage(
      tabId,
      { type: GET_STREAM_METADATA },
      { frameId: 0 },
    );

    return metadata ?? null;
  } catch (error) {
    console.error("Failed to retrieve stream metadata:", error);
    return null;
  }
};

export const resolveTabStreamContext = async (
  tabId: number,
  url: string,
): Promise<IStreamContext | null> => {
  const stream = getStreamContext(url);

  if (stream?.platform !== "youtube") return stream;

  const metadata = await getStreamMetadata(tabId);

  return metadata && isSameStream(metadata, stream) ? metadata : stream;
};

export const generateInsights = async ({
  platform,
  identifier,
}: TStreamKey) => {
  const { analysis, markets } = await client.ai.generateInsights.mutate({
    platform,
    identifier,
  });

  return {
    analysis,
    markets: markets.map(
      ({
        question,
        resolutionCriteria,
        resolutionSource,
        expiresAt,
        onChainName,
      }) => ({
        question,
        resolutionCriteria,
        resolutionSource,
        expiresAt,
        onChainName,
      }),
    ),
  };
};

export const getStreamInsightsByKey = async ({
  platform,
  identifier,
}: TStreamKey) => {
  return client.ai.getStreamInsightsByKey.query({
    platform,
    identifier,
  });
};

export const getMarketsByStream = async ({
  platform,
  identifier,
}: TStreamKey): Promise<TMarketView[]> => {
  const markets = await client.market.getByStream.query({
    platform,
    identifier,
  });

  return markets.map((market) => ({
    ...market,
    expiresAt: market.expiresAt.toISOString(),
    observeAt: market.observeAt?.toISOString() ?? null,
    resolvedAt: market.resolvedAt?.toISOString() ?? null,
    createdAt: market.createdAt.toISOString(),
    updatedAt: market.updatedAt.toISOString(),
  }));
};

export const toErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

export const sendBackgroundRequest = async <T>(
  message: Record<string, unknown>,
): Promise<TMessageResponse<T>> => {
  try {
    const response: unknown = await browser.runtime.sendMessage(message);

    if (
      typeof response === "object" &&
      response !== null &&
      "ok" in response &&
      (response.ok === true ? "data" in response : "error" in response)
    ) {
      return response as TMessageResponse<T>;
    }

    return { ok: false, error: "Invalid response from background" };
  } catch (error) {
    return { ok: false, error: toErrorMessage(error) };
  }
};

export const getDisplayStatus = ({ status, expiresAt }: TMarketView) =>
  status === "active" && Date.parse(expiresAt) <= Date.now()
    ? "expired"
    : status;

const isOpenMarket = ({ status, expiresAt }: TMarketView, now: number) =>
  status === "active" && Date.parse(expiresAt) > now;

export const sortMarkets = (markets: TMarketView[], now = Date.now()) =>
  [...markets].sort(
    (a, b) => Number(isOpenMarket(b, now)) - Number(isOpenMarket(a, now)),
  );

export const getNextMarketExpiry = (markets: TMarketView[], now = Date.now()) =>
  markets.reduce<number | null>((next, market) => {
    if (!isOpenMarket(market, now)) return next;

    const expiry = Date.parse(market.expiresAt);

    return next === null || expiry < next ? expiry : next;
  }, null);

export const mergeStreamContext = (
  prev: IStreamContext | null,
  next: IStreamContext | null,
): IStreamContext | null => {
  if (!next) return null;

  if (!prev || !isSameStream(prev, next)) return next;

  return {
    ...next,
    title: next.title ?? prev.title,
    channelName: next.channelName ?? prev.channelName,
    isLive: next.isLive ?? prev.isLive,
    duration: next.duration ?? prev.duration,
    viewerCount: next.viewerCount ?? prev.viewerCount,
  };
};

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

export const isInsights = (value: unknown): value is IInsights =>
  isRecord(value) &&
  isRecord(value.analysis) &&
  typeof value.analysis.summary === "string" &&
  typeof value.analysis.sentiment === "string" &&
  Array.isArray(value.analysis.trendingTopics) &&
  Array.isArray(value.analysis.detectedEvents) &&
  Array.isArray(value.markets);

export const toMarkets = (value: unknown): TMarketView[] =>
  Array.isArray(value)
    ? value.filter(
        (market): market is TMarketView =>
          isRecord(market) &&
          typeof market.id === "string" &&
          typeof market.question === "string",
      )
    : [];

export const sendVideoBatch = async (batch: IVideoObservationBatch) => {
  const response = await sendBackgroundRequest<
    Awaited<ReturnType<typeof processVideoBatch>>
  >({
    type: NEW_VIDEO_BATCH,
    payload: batch,
  });

  if (!response.ok) {
    console.error("[Phix] Video ingestion failed", {
      batchId: batch.batchId,
      error: response.error,
    });

  }
};

// Evidence window (20s) plus slack for the 5s capture interval.
const CHECKPOINT_CAPTURE_TAIL_MS = 30_000;

export const hasActiveMarkets = async (
  stream: TStreamKey,
): Promise<boolean> => {
  const response = await sendBackgroundRequest<TMarketView[]>({
    type: GET_MARKETS,
    stream,
  });

  if (!response.ok) {
    throw new Error(response.error);
  }

  // Checkpoint markets are decided from frames captured in a short window
  // after observeAt, which is later than the trading close (expiresAt), so
  // capture must keep running until that window has passed.
  return response.data.some(
    (market) =>
      market.status === "active" &&
      (market.observeAt
        ? Date.parse(market.observeAt) + CHECKPOINT_CAPTURE_TAIL_MS
        : Date.parse(market.expiresAt)) > Date.now(),
  );
};
