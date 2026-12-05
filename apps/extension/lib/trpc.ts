import { createTRPCClient, httpBatchLink, routerType } from "@trpc/client";
import superjson from "superjson";
import type { AppRouter } from "../../web/src/server/api/root.ts";
import { BASE_URL } from "../types/index.ts";

export const client = createTRPCClient({
  router: routerType<AppRouter>(),
  links: [
    httpBatchLink({
      url: `${BASE_URL}/api/trpc`,
      transformer: superjson,
    }),
  ],
});
