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
    name: "Phix",
    description:
      "Real-time livestream insights and simulated prediction markets.",
    action: {
      default_title: "Open Phix",
    },
    host_permissions: [
      "*://*.youtube.com/*",
      "*://*.twitch.tv/*",
      "*://*.kick.com/*",
      "https://phix.up.railway.app/*",
    ],
  },
});
