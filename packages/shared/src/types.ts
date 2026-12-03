export type TPlatform = "youtube" | "twitch" | "kick";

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

export interface IChatBuffer {
  stream: IStreamContext;
  message: IChatMessage[];
}

export type TAiStreamType = {
  id: string;
  title?: string | null;
  channelName?: string | null;
  platform: TPlatform;
};
