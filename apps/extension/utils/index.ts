import type { IStreamContext, TPlatform } from "@/types";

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

export const broadcastStreamContext = async (stream: IStreamContext | null) => {
  try {
    await browser.runtime.sendMessage({
      type: "GET_STREAM_CONTEXT",
      payload: stream,
    });
  } catch (error) {
    console.log(error);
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
