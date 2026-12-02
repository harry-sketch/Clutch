import "./src/env.js";
import path from "node:path";

const monorepoRoot = path.resolve(import.meta.dirname, "../..");

/** @type {import("next").NextConfig} */
const config = {
  outputFileTracingRoot: monorepoRoot,

  turbopack: {
    root: monorepoRoot,
  },
};

export default config;
