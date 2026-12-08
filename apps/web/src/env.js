import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
	/**
	 * Specify your server-side environment variables schema here. This way you can ensure the app
	 * isn't built with invalid env vars.
	 */
	server: {
		PHIX_AUTO_INSIGHTS_ENABLED: z.enum(["true", "false"]).default("false"),
		PHIX_AUTO_RESOLUTION_ENABLED: z.enum(["true", "false"]).default("false"),
		// Automatic back-to-back checkpoint market rounds for tracked streams.
		// On by default; "false" turns it fully off (behaviour as before rounds).
		// When on, rounds create automatic markets and the chat-gated
		// PHIX_AUTO_INSIGHTS_ENABLED path only refreshes chat insights.
		PHIX_AUTO_ROUNDS_ENABLED: z.enum(["true", "false"]).default("true"),
		SOLANA_PRIVATE_KEY: z.string(),
		OPENAI_API_KEY: z.string(),
		DATABASE_URL: z.string().url(),
		PRIVY_APP_SECRET: z.string().min(1),
		PHIX_ADMIN_USER_ID: z.string().optional(),
		// Optional. Enables viewer-count checkpoint markets (YouTube Data API v3).
		YOUTUBE_API_KEY: z.string().optional(),
		// Optional overrides for the capture binaries (default: found on PATH).
		YT_DLP_PATH: z.string().optional(),
		FFMPEG_PATH: z.string().optional(),
		NODE_ENV: z
			.enum(["development", "test", "production"])
			.default("development"),
	},

	/**
	 * Specify your client-side environment variables schema here. This way you can ensure the app
	 * isn't built with invalid env vars. To expose them to the client, prefix them with
	 * `NEXT_PUBLIC_`.
	 */
	client: {
		NEXT_PUBLIC_PRIVY_APP_ID: z.string(),
	},

	/**
	 * You can't destruct `process.env` as a regular object in the Next.js edge runtimes (e.g.
	 * middlewares) or client-side so we need to destruct manually.
	 */
	runtimeEnv: {
		PHIX_AUTO_INSIGHTS_ENABLED: process.env.PHIX_AUTO_INSIGHTS_ENABLED,
		PHIX_AUTO_RESOLUTION_ENABLED: process.env.PHIX_AUTO_RESOLUTION_ENABLED,
		PHIX_AUTO_ROUNDS_ENABLED: process.env.PHIX_AUTO_ROUNDS_ENABLED,
		PRIVY_APP_SECRET: process.env.PRIVY_APP_SECRET,
		PHIX_ADMIN_USER_ID: process.env.PHIX_ADMIN_USER_ID,
		YOUTUBE_API_KEY: process.env.YOUTUBE_API_KEY,
		YT_DLP_PATH: process.env.YT_DLP_PATH,
		FFMPEG_PATH: process.env.FFMPEG_PATH,
		NEXT_PUBLIC_PRIVY_APP_ID: process.env.NEXT_PUBLIC_PRIVY_APP_ID,
		SOLANA_PRIVATE_KEY: process.env.SOLANA_PRIVATE_KEY,
		OPENAI_API_KEY: process.env.OPENAI_API_KEY,
		DATABASE_URL: process.env.DATABASE_URL,
		NODE_ENV: process.env.NODE_ENV,
		// NEXT_PUBLIC_CLIENTVAR: process.env.NEXT_PUBLIC_CLIENTVAR,
	},
	/**
	 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially
	 * useful for Docker builds.
	 */
	skipValidation: !!process.env.SKIP_ENV_VALIDATION,
	/**
	 * Makes it so that empty strings are treated as undefined. `SOME_VAR: z.string()` and
	 * `SOME_VAR=''` will throw an error.
	 */
	emptyStringAsUndefined: true,
});
