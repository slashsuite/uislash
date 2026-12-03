import { defineConfig } from "vitest/config";

// One worker per test file spent half the run building a fresh jsdom for each jsdom file. Workers
// are reused across files instead, and vitest.setup.ts gives each file the empty page a fresh
// worker would have.
export default defineConfig({
  test: {
    isolate: false,
    setupFiles: ["./vitest.setup.ts"],
  },
});
