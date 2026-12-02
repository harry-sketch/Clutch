export type TPlatform = "youtube" | "twitch" | "kick";

export const GET_STREAM_CONTEXT = "GET_STREAM_CONTEXT";
export const GET_STREAM_METADATA = "GET_STREAM_METADATA";

export interface IStreamContext {
  url: string;
  platform: TPlatform;
  identifier: string;
  title?: string | null;
  viewerCount?: number | null;
  channelName?: string | null;
  isLive?: boolean | null;
  duration?: string | null;
}
