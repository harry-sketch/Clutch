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
  streamId?: string;
}

export type TAiStreamType = {
  id: string;
  title?: string | null;
  channelName?: string | null;
  platform: TPlatform;
};

export interface IAnalysis {
  summary: string;
  sentiment: "positive" | "negative" | "neutral";
  trendingTopics: string[];
  detectedEvents: string[];
}

export interface IMarket {
  question: string;
  resolutionCriteria: string;
  resolutionSource: string;
  expiresAt: string;
  onChainName: string;
}

export interface IInsights {
  analysis: IAnalysis;
  markets: IMarket[];
}
