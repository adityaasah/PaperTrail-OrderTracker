import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    globalSetup: "tests/global-setup.ts",
    env: { DATABASE_URL: "file:./test.db" },
    // Test files share one database, so they can't run at the same time.
    fileParallelism: false,
  },
});
