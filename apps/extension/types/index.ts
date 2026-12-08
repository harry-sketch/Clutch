import type { IPersistedMarket, IStreamContext, TPlatform } from "@phix/shared";

export const GET_STREAM_CONTEXT = "GET_STREAM_CONTEXT";
export const GET_STREAM_METADATA = "GET_STREAM_METADATA";
export const NEW_CHAT_MESSAGE = "NEW_CHAT_MESSAGE";
export const GET_MARKETS = "GET_MARKETS";
export const GENERATE_INSIGHTS = "GENERATE_INSIGHTS";
export const CHAT_BATCH_SIZE = 50;
export const CHAT_FLUSH_INTERVAL = 30_000;
export const NEW_VIDEO_BATCH = "NEW_VIDEO_BATCH";
export const GET_STREAM_INSIGHTS = "GET_STREAM_INSIGHTS";
export const BASE_URL = import.meta.env.DEV
  ? "http://localhost:3000"
  : "https://phix.up.railway.app";

export type TStreamKey = Pick<IStreamContext, "platform" | "identifier">;

export type TStreamData<T> = {
  streamKey: string;
  data: T;
};

export type TMessageResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type TMarketView = Omit<
  IPersistedMarket,
  "expiresAt" | "resolvedAt" | "createdAt" | "updatedAt"
> & {
  expiresAt: string;
  // Checkpoint markets: the moment the market is decided (after trading closes).
  observeAt?: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export const PLATFORMS: readonly TPlatform[] = ["youtube", "twitch", "kick"];

export type TMessageListener = Parameters<
  typeof browser.runtime.onMessage.addListener
>[0];
