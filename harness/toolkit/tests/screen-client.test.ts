import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { BackendError, connect, probe, target } from "../src/screen/client.ts";
import { UsageError } from "../src/core/diagnostics.ts";
import { answerAll, startStub, type Listing, type Reply, type Stub } from "./screen-stub.ts";

// Each test writes its own model config and reads no .env, so local files do not interfere.
const NO_ENV = "tests/fixtures/no-such.env";
const VARS = ["SCREEN_CACHE_DIR", "TEST_DECISION_KEY"];
const saved = Object.fromEntries(VARS.map((v) => [v, process.env[v]]));
const cleanup: (() => unknown)[] = [];

afterEach(async () => {
  for (const f of cleanup.splice(0)) await f();
  for (const v of VARS) saved[v] === undefined ? delete process.env[v] : (process.env[v] = saved[v]);
});

/** A model config whose `screening` is `decision/m` on `base`; returns its path. */
function models(base: string, provider: Record<string, unknown> = {}, model: Record<string, unknown> = {}): string {
  const dir = mkdtempSync(join(tmpdir(), "caa-screen-"));
  cleanup.push(() => rmSync(dir, { recursive: true, force: true }));
  process.env.SCREEN_CACHE_DIR = join(dir, "cache");
  process.env.TEST_DECISION_KEY = "secret";
  const config = {
    default: "chat/x",
    screening: "decision/m",
    providers: {
      chat: { name: "Chat", base_url: "http://127.0.0.1:1/v1", api_key: "${NONE}", models: { x: {} } },
      decision: { name: "Decision", api: "systemone", base_url: base, api_key: "${TEST_DECISION_KEY}", ...provider, models: { m: { model_id: "stub-model", ...model } } },
    },
  };
  const file = join(dir, "models.yaml");
  writeFileSync(file, JSON.stringify(config)); // JSON is YAML
  return file;
}

async function stub(answer: (body: any) => Reply = answerAll, listing?: Listing): Promise<Stub> {
  const s = await startStub(answer, listing);
  cleanup.push(() => s.close());
  return s;
}

const Q = { q: { type: "noul" as const, instructions: "Is A true?" } };

describe("screen client", () => {
  it("reads the model from the config, sends the key, caches answers", async () => {
    const s = await stub();
    const b = await connect(models(s.url, {}, { revision: "r1" }), NO_ENV);
    expect(b).toMatchObject({ model: "stub-model", revision: "r1" });
    expect(await b.ask("A: x", Q)).toEqual({ q: { type: "noul", noul: 0.95 } });
    expect(s.requests[0].headers.authorization).toBe("Bearer secret");
    expect(s.requests[0].body).toEqual({ model: "stub-model", state: "A: x", questions: Q });
    await b.ask("A: x", Q);
    expect(s.requests).toHaveLength(1);
    expect(b).toMatchObject({ asked: 1, cached: 1 });
  });

  it("works with an OpenAI-style model listing (vLLM, llama.cpp, LM Studio) and without a listing", async () => {
    for (const listing of ["openai", "none"] as const) {
      const s = await stub(answerAll, listing);
      const b = await connect(models(s.url), NO_ENV);
      expect(await b.ask("A: x", Q)).toEqual({ q: { type: "noul", noul: 0.95 } });
    }
  });

  it("sends no Authorization header for a provider without api_key", async () => {
    const s = await stub(answerAll, "openai");
    const file = models(s.url);
    const config = JSON.parse(readFileSync(file, "utf8"));
    delete config.providers.decision.api_key;
    writeFileSync(file, JSON.stringify(config));
    await (await connect(file, NO_ENV)).ask("A: x", Q);
    expect(s.requests[0].headers.authorization).toBeUndefined();
  });

  it("skips every item if the server does not list the model", async () => {
    const s = await stub();
    const b = await connect(models(s.url, {}, { model_id: "missing-model" }), NO_ENV);
    await expect(b.ask("A: x", Q)).rejects.toThrow(/does not serve missing-model/);
    expect(s.requests).toHaveLength(0);
  });

  it("reads a yes/no answer given as probabilities", async () => {
    const s = await stub(() => ({ json: { answers: { q: { type: "noul", probabilities: { yes: 0.3, no: 0.7 }, confidence: 0.4 } }, diagnostics: {} } }));
    expect(await (await connect(models(s.url), NO_ENV)).ask("A: x", Q)).toEqual({ q: { type: "noul", noul: 0.3 } });
  });

  it("turns a server error into a BackendError", async () => {
    const s = await stub(() => ({ status: 500, json: { error: "boom" } }));
    const b = await connect(models(s.url), NO_ENV);
    await expect(b.ask("A: x", Q)).rejects.toThrow(BackendError);
    await expect(b.ask("A: x", Q)).rejects.toThrow(/500.*boom/);
  });

  it("rejects an answer that misses a question", async () => {
    const s = await stub(() => ({ json: { answers: {} } }));
    await expect((await connect(models(s.url), NO_ENV)).ask("A: x", Q)).rejects.toThrow(/no answer for q/);
  });

  it("turns a rejected key into a UsageError", async () => {
    const s = await stub(() => ({ status: 401 }));
    await expect((await connect(models(s.url), NO_ENV)).ask("A: x", Q)).rejects.toThrow(UsageError);
  });

  it("is unavailable without a screening model or with an empty key; misconfiguration is a UsageError", async () => {
    const file = models("http://127.0.0.1:1/v1");
    delete process.env.TEST_DECISION_KEY;
    expect(target(file, NO_ENV)).toEqual({ unavailable: expect.stringMatching(/TEST_DECISION_KEY.*empty/) });
    await expect(connect(file, NO_ENV)).rejects.toThrow(UsageError);
    const config = JSON.parse(readFileSync(file, "utf8"));
    writeFileSync(file, JSON.stringify({ ...config, screening: undefined }));
    expect(target(file, NO_ENV)).toEqual({ unavailable: expect.stringMatching(/no screening model/) });
    writeFileSync(file, JSON.stringify({ ...config, screening: "chat/x" }));
    expect(() => target(file, NO_ENV)).toThrow(/api: systemone/);
  });

  it("connects to a server that is down, then skips every item", async () => {
    const s = await startStub(answerAll);
    await s.close();
    const b = await connect(models(s.url), NO_ENV);
    await expect(b.ask("A: x", Q)).rejects.toThrow(/unreachable/);
  });

  it("keeps at most `concurrency` requests in flight", async () => {
    const s = await stub();
    const b = await connect(models(s.url, { concurrency: 2 }), NO_ENV);
    await Promise.all([1, 2, 3, 4, 5, 6].map((i) => b.ask(`A: ${i}`, Q)));
    expect(s.requests).toHaveLength(6);
    expect(s.maxInFlight).toBe(2);
  });

  it("probe reports ok, not configured, key rejected, unreachable", async () => {
    const s = await stub(answerAll, "openai");
    expect(await probe(models(s.url), NO_ENV)).toBe("ok (stub-model)");
    const rejected = await stub(() => ({ status: 401 }));
    expect(await probe(models(rejected.url), NO_ENV)).toBe("key rejected");
    const down = await startStub(answerAll);
    await down.close();
    expect(await probe(models(down.url), NO_ENV)).toMatch(/^server unreachable/);
    const file = models(s.url);
    delete process.env.TEST_DECISION_KEY;
    expect(await probe(file, NO_ENV)).toMatch(/^not configured: /);
  });
});
