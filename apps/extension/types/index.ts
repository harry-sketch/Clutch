export type TPlatform = "youtube" | "twitch" | "kick";

export const GET_STREAM_CONTEXT = "GET_STREAM_CONTEXT";

export interface IStreamContext {
  url: string;
  platform: TPlatform;
  identifier: string;
  title?: string | null;
  viewerCount?: number | null;
}
