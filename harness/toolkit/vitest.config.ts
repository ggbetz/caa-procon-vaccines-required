import { defineConfig } from "vitest/config";

// Tests run from the repository root: fixtures and annotation_ids are repo-relative.
export default defineConfig({ test: { setupFiles: ["tests/setup.ts"], testTimeout: 60_000 } });
