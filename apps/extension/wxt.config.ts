import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

// See https://wxt.dev/api/reference/wxt/interfaces/inlineconfig.html
export default defineConfig({
  modules: ["@wxt-dev/module-react"],

  vite: () => ({
    plugins: [tailwindcss()],
  }),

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
    ],
  },
});
