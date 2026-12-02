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

export const observeYouTubeViewerCount = (stream: IStreamContext | null) => {
  if (!stream) return;

  let previousCount = extractYouTubeViewerCount();

  void broadcastStreamContext({
    ...stream,
    viewerCount: previousCount,
  });

  const observer = new MutationObserver(() => {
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
  const stream = getStreamContext(url);

  if (stream?.platform !== "youtube") return;

  const title = extractYouTubeVideoTitle();

  if (title) {
    observeYouTubeViewerCount({ ...stream, title });

    return;
  }

  const observer = new MutationObserver(() => {
    const title = extractYouTubeVideoTitle();

    if (title) {
      observeYouTubeViewerCount({ ...stream, title });
      observer.disconnect();
      clearTimeout(timeoutId);
    }
  });

  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
  });

  const timeoutId = setTimeout(() => {
    observer.disconnect();
  }, 10000);
};
