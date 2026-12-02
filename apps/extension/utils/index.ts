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
