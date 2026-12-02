export type TPlatform = "youtube" | "twitch" | "kick";

export interface IStreamContext {
  url: string;
  platform: TPlatform;
  identifier: string;
}
