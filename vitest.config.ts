import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    include: ["server/src/**/*.{test,spec}.ts", "common/**/*.{test,spec}.ts"],
  },
});
