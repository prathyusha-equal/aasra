import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "./",
  build: { target: "es2022", sourcemap: true },
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.ts"],
    coverage: { include: ["src/domain/**", "src/assistant/**", "src/services/store/**"] },
  },
});
