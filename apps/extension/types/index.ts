export type TPlatform = "youtube" | "twitch" | "kick";

export const GET_STREAM_CONTEXT = "GET_STREAM_CONTEXT";
export const GET_STREAM_METADATA = "GET_STREAM_METADATA";
export const NEW_CHAT_MESSAGE = "NEW_CHAT_MESSAGE";

export const CHAT_BATCH_SIZE = 50;
export const CHAT_FLUSH_INTERVAL = 30_000;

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

export interface IChatMessage {
  id: string;
  author: string;
  message: string;
  timestamp: string;
}
