import { execFile } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";

const exec = promisify(execFile);

describe("bin/caa", () => {
  // Regression: the tsx CLI opened an IPC socket under TMPDIR; with long TMPDIR paths
  // (> sun_path limit) parallel runs failed with EADDRINUSE.
  it("runs in parallel with a long TMPDIR", async () => {
    const base = mkdtempSync(join(tmpdir(), "caa-cli-"));
    const tmp = join(base, "x".repeat(60), "y".repeat(60));
    mkdirSync(tmp, { recursive: true });
    try {
      const runs = Array.from({ length: 4 }, () =>
        exec("harness/toolkit/bin/caa", ["corpus", "stats", "--root", "method/examples/censorship"], {
          env: { ...process.env, TMPDIR: tmp },
        }),
      );
      const results = await Promise.allSettled(runs);
      expect(results.map((r) => (r.status === "rejected" ? String(r.reason) : "ok"))).toEqual(["ok", "ok", "ok", "ok"]);
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  });

  it("accepts command options only for their own command", async () => {
    const err = await exec("harness/toolkit/bin/caa", ["corpus", "stats", "--limit", "3"]).catch((e) => e);
    expect(err.code).toBe(2);
    expect(err.stderr).toContain("--limit is not an option of corpus stats");
  });

  // Regression: qmd's update() checks and inserts outside one transaction, so processes
  // indexing the same collection at once failed with "constraint failed" (e2e run 2026-11-17).
  it("runs parallel searches on a fresh index", async () => {
    const root = mkdtempSync(join(tmpdir(), "caa-cli-")); // index lands in <root>/.cache/qmd
    try {
      const runs = ["alignment", "grounding", "charity", "relations"].map((q) =>
        exec("harness/toolkit/bin/caa", ["search", "method", "--root", root, q]).then(() => "ok", (e) => String(e.stderr || e.message)),
      );
      expect(await Promise.all(runs)).toEqual(["ok", "ok", "ok", "ok"]);
      expect(existsSync(join(root, ".cache/qmd/method.sqlite.lock"))).toBe(false);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("passes negated terms after --", async () => {
    const root = mkdtempSync(join(tmpdir(), "caa-cli-")); // index lands in <root>/.cache/qmd
    try {
      const { stdout } = await exec("harness/toolkit/bin/caa", ["search", "method", "--root", root, "--", "charitable", "-principle"]);
      expect(stdout).toContain("method/profiles/exegetic.md");
      expect(stdout).not.toContain("Section-IV_D_ACCURACY.md");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
