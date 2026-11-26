import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { paths } from "../src/core/project.ts";
import { commands } from "../src/screen/index.ts";
import { startStub, type Stub } from "./screen-stub.ts";

const root = "method/examples/censorship";
const run = (name: string, positionals: string[] = []) => commands[name].run({ paths: paths(root), positionals, force: false });

// Every yes/no question answered with P(yes) 0.02, every choice with `reason_for`;
// with `agree`, formalizations agree (same 0.98, different 0.02).
let agree = false;
const answer = (body: any) => agree ? { json: { answers: { same: { type: "noul", noul: 0.98 }, different: { type: "noul", noul: 0.02 } } } } : ({
  json: {
    answers: Object.fromEntries(Object.entries<any>(body.questions).map(([k, q]) =>
      [k, q.type === "noul" ? { type: "noul", noul: 0.02 } : { type: "choice", choice: "reason_for", probabilities: { reason_for: 0.97 } }])),
  },
});

/** A model config with the stub as screening model; `screening` absent if `base` is empty. JSON is YAML. */
const modelConfig = (base: string) => JSON.stringify({
  default: "chat/x",
  ...(base && { screening: "decision/m" }),
  providers: { decision: { name: "Stub", api: "systemone", base_url: base || "http://127.0.0.1:1/v1", models: { m: { model_id: "stub-model" } } } },
});

let stub: Stub;
let dir: string;
const saved = { ...process.env };

beforeAll(async () => {
  stub = await startStub(answer);
  dir = mkdtempSync(join(tmpdir(), "caa-screen-"));
  writeFileSync(join(dir, "models.yaml"), modelConfig(stub.url));
  Object.assign(process.env, { CAA_MODELS_FILE: join(dir, "models.yaml"), SCREEN_CACHE_DIR: dir });
});

afterAll(async () => {
  await stub.close();
  rmSync(dir, { recursive: true, force: true });
  process.env = saved;
});

describe("screen commands", () => {
  it("reconstruction screen routes every item and never fails", async () => {
    const r = await run("reconstruction screen");
    expect(r.passed).toBe(true);
    expect(r.check).toBe("screen");
    expect(r.results.every((x) => x.severity !== "error")).toBe(true);
    // P(same) 0.02 with P(different) 0.02 is incoherent; the -> pair "both true? no / impossible? no" too.
    expect(r.stats).toEqual({
      model: "stub-model",
      counts: { formalization: { screened: 9, flagged: 9, skipped: 0 }, relation: { screened: 1, flagged: 1, skipped: 0 } },
    });
    expect(stub.requests).toHaveLength(10);
  });

  it("answers come from the cache on a rerun", async () => {
    const before = stub.requests.length;
    await run("reconstruction screen");
    expect(stub.requests.length).toBe(before);
  });

  it("map screen lists flags only; agreeing items are counted, not listed", async () => {
    const r = await run("map screen");
    // support: E1 disagrees, E2 and E3 agree -> unclear; attack: E1 agrees, E2 and E3 disagree -> suspect
    expect(r.stats?.counts).toEqual({ edge: { screened: 7, flagged: 7, skipped: 0 } });
    expect(new Set(r.results.map((x) => x.id))).toEqual(new Set(["screen.edge-unclear", "screen.edge-suspect"]));
  });

  it("agreeing items are not listed", async () => {
    agree = true;
    process.env.SCREEN_CACHE_DIR = join(dir, "agree"); // not the answers cached above
    const r = await run("reconstruction screen", ["Argument from racial hatred"]);
    process.env.SCREEN_CACHE_DIR = dir;
    agree = false;
    expect(r.stats?.counts).toEqual({ formalization: { screened: 5, flagged: 0, skipped: 0 }, relation: { screened: 0, flagged: 0, skipped: 0 } });
    expect(r.results).toEqual([]);
  });

  it("all screen does nothing while the spec does not enable screening", async () => {
    const before = stub.requests.length;
    const r = await run("all screen");
    expect(r.results.map((x) => x.id)).toEqual(["screen.disabled"]);
    expect(stub.requests.length).toBe(before);
  });

  it("all screen with screening enabled runs only if the model config names a screening model", async () => {
    const enabled = join(dir, "enabled");
    cpSync(root, enabled, { recursive: true });
    writeFileSync(join(enabled, "spec.md"), "---\nscreening: {enabled: true, screens: [relation]}\n---\n");
    const all = () => commands["all screen"].run({ paths: paths(enabled), positionals: [], force: false });

    writeFileSync(join(dir, "models.yaml"), modelConfig(""));
    expect((await all()).results.map((x) => x.id)).toEqual(["screen.unavailable"]);
    writeFileSync(join(dir, "models.yaml"), modelConfig(stub.url));
    expect((await all()).stats?.counts).toEqual({ relation: { screened: 1, flagged: 1, skipped: 0 } });
  });
});
