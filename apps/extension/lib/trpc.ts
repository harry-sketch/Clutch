import { createTRPCClient, httpBatchLink, routerType } from "@trpc/client";
import type { AppRouter } from "../../web/src/server/api/root.ts";

export const client = createTRPCClient({
  router: routerType<AppRouter>(),
  links: [
    httpBatchLink({
      url: "http://localhost:3000/api/trpc",
    }),
  ],
});
