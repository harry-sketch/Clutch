import z from "zod";

export const createChatMessageSchema = z.object({
  id: z.string().min(1),
  author: z.string().min(1),
  message: z.string(),
  timestamp: z.string(),
});

export type TChatMessage = z.infer<typeof createChatMessageSchema>;

export const createChatIngestionSchema = z.object({
  platform: z.enum(["youtube", "twitch", "kick"]),
  identifier: z.string().min(1),
  channelName: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  messages: z.array(createChatMessageSchema).min(1).max(50),
});

export type TChatIngestion = z.infer<typeof createChatIngestionSchema>;
