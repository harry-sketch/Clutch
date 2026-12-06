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

export interface IPersistedMarket {
  id: string;
  streamId: string;
  question: string;
  onChainName: string;
  resolutionCriteria: string;
  resolutionSource: string;
  marketId: string;
  marketPda: string;
  signature: string;
  status: "active" | "expired" | "resolved";
  outcome: "yes" | "no" | "invalid" | null;
  expiresAt: Date;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type TVideoGapReason =
  | "ad"
  | "paused"
  | "behind_live_edge"
  | "not_live"
  | "not_ready"
  | "capture_failed"
  | "buffer_full"
  | "payload_limit";

export interface IVideoGap {
  startedAt: string;
  endedAt: string;
  reason: TVideoGapReason;
}

export interface IVideoFrame {
  index: number;
  dataUrl: string;
  width: number;
  height: number;
  byteLength: number;
  capturedAt: string;
}

export interface IVideoObservationBatch {
  batchId: string;
  sessionId: string;
  platform: TPlatform;
  identifier: string;
  windowStart: string;
  windowEnd: string;
  expectedFrames: number;
  frames: IVideoFrame[];
  gaps: IVideoGap[];
}

export interface IStream {
  id: string;
  platform: "youtube" | "twitch" | "kick";
  identifier: string;
  title: string | null;
  channelName: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMarketView {
  id: string;
  streamId: string;
  question: string;
  marketPda: string;
  resolutionCriteria: string;
  resolutionSource: string;
  status: "active" | "expired" | "resolved";
  outcome: "yes" | "no" | "invalid" | null;
  expiresAt: Date;
}

export type TPeriod = "5M" | "15M" | "1H" | "ALL";

export type TStatus = "active" | "expired" | "resolved";
