import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],

  dev: {
    server: {
      port: 3001,
    },
  },

  vite: () => ({
    plugins: [tailwindcss()],
  }),

  alias: {
    "@web": "../web/src",
  },

  manifest: {
    name: "Clutch",
    description:
      "AI-powered prediction markets for livestreams. Watch, predict, and participate.",
    action: {
      default_title: "Open Clutch",
    },
    host_permissions: [
      "*://*.youtube.com/*",
      "*://*.twitch.tv/*",
      "*://*.kick.com/*",
      "https://phix.up.railway.app/*",
    ],
  },
});
