import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@mgm/sdk": fileURLToPath(
        new URL("./packages/mgm-sdk/src/index.ts", import.meta.url),
      ),
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },
  test: {
    include: [
      "components/**/*.test.tsx",
      "features/**/*.test.ts",
      "lib/**/*.test.ts",
      "packages/**/*.test.ts",
    ],
    setupFiles: ["./test/setup.ts"],
  },
});
