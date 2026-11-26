/**
 * Client of the decision server (RFC 0012, §5.5–5.6): the model is `screening` in the
 * model config (RFC 0013), on a provider with `api: systemone`. Posts one request per
 * item to `<base_url>/systemone`, caches answers in `.cache/screen/`, caps requests in flight.
 * Servers: vllm-sr, vLLM, llama.cpp `llama-server` and LM Studio with a systemone model.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { UsageError } from "../core/diagnostics.ts";
import { expandKey, loadModelConfig, modelsFile } from "../core/models.ts";
import type { Answer, Answers, Question } from "./core.ts";

export interface Backend {
  model: string;
  revision: string;
  asked: number; // requests sent
  cached: number; // answers read from the cache
  ask(state: string, questions: Record<string, Question>): Promise<Answers>;
}

/** The server failed on one item: the item is skipped, the run goes on. */
export class BackendError extends Error {}

/** The decision model to ask, resolved from the model config. */
export interface Target {
  ref: string; // `<provider>/<model>` in the model config
  model: string; // ID sent to the server
  revision: string;
  base: string; // base_url without trailing slash
  key: string; // empty: no Authorization header
  concurrency: number;
}

const TIMEOUT = 60_000;

/** The screening target, or why there is none. `.env` fills unset variables. */
export function target(file = modelsFile(), envFile = ".env"): Target | { unavailable: string } {
  if (existsSync(envFile)) process.loadEnvFile(envFile); // keeps variables already set
  const name = basename(file);
  if (!existsSync(file)) return { unavailable: `${name} missing` };
  const config = loadModelConfig(file);
  const ref = config.screening;
  if (!ref) return { unavailable: `no screening model in ${name}` };
  const [pid, ...rest] = ref.split("/");
  const mid = rest.join("/");
  const p = config.providers?.[pid];
  if (!p || !p.models || !(mid in p.models)) throw new UsageError(`${name}: screening ${ref} is not declared under providers`);
  if (p.api !== "systemone") throw new UsageError(`${name}: screening ${ref}: provider ${pid} needs api: systemone`);
  if (!p.base_url) throw new UsageError(`${name}: provider ${pid} has no base_url`);
  const key = p.api_key ? expandKey(p.api_key) : "";
  if (p.api_key && !key) return { unavailable: `${p.api_key} is empty (provider ${pid}): fill in .env` };
  const m = p.models[mid] ?? {};
  return {
    ref,
    model: m.model_id ?? mid,
    revision: m.revision ?? "",
    base: p.base_url.replace(/\/$/, ""),
    key,
    concurrency: p.concurrency ?? 8,
  };
}

/** A yes/no answer as `noul`, also from servers that give `probabilities` for yes/true. */
function normalize(a: any): Answer | undefined {
  if (a?.type === "noul" && typeof a.noul !== "number") {
    const p = a.probabilities?.yes ?? a.probabilities?.true;
    return typeof p === "number" ? { type: "noul", noul: p } : undefined;
  }
  if (a?.type === "noul") return { type: "noul", noul: a.noul };
  if (a?.type === "choice") return { type: "choice", choice: a.choice, probabilities: a.probabilities, ...(a.confidence !== undefined && { confidence: a.confidence }) };
  return undefined;
}

const unavailable = (t: Target, reason: string): Backend => ({
  model: t.model, revision: t.revision, asked: 0, cached: 0,
  ask: async () => { throw new BackendError(reason); },
});

/**
 * Connects to the screening model of the model config. `GET <base_url>/models` must list it
 * (OpenAI `data[].id` or vllm-sr `models[].name`); a server without that listing is asked anyway.
 */
export async function connect(file = modelsFile(), envFile = ".env"): Promise<Backend> {
  const t = target(file, envFile);
  if ("unavailable" in t) throw new UsageError(`screens unavailable: ${t.unavailable}`);
  const auth: Record<string, string> = t.key ? { Authorization: `Bearer ${t.key}` } : {};
  const dir = process.env.SCREEN_CACHE_DIR || join(".cache", "screen");

  try {
    const res = await fetch(`${t.base}/models`, { headers: auth, signal: AbortSignal.timeout(TIMEOUT) });
    if (res.status === 401 || res.status === 403) throw new UsageError(`API key of ${t.ref} rejected by ${t.base}`);
    if (res.ok) {
      const listed = (await res.json()) as { data?: { id: string }[]; models?: { name: string }[] };
      const ids = [...(listed.data ?? []).map((m) => m.id), ...(listed.models ?? []).map((m) => m.name)];
      if (!ids.includes(t.model)) return unavailable(t, `decision server at ${t.base} does not serve ${t.model}`);
    }
  } catch (e) {
    if (e instanceof UsageError) throw e;
    return unavailable(t, `decision server unreachable: ${(e as Error).message}`);
  }

  // At most `concurrency` requests in flight; the others wait in line.
  let inFlight = 0;
  const waiting: (() => void)[] = [];
  const acquire = async () => {
    while (inFlight >= t.concurrency) await new Promise<void>((r) => waiting.push(r));
    inFlight++;
  };
  const release = () => {
    inFlight--;
    waiting.shift()?.();
  };

  const backend: Backend = {
    model: t.model,
    revision: t.revision,
    asked: 0,
    cached: 0,
    async ask(state, questions) {
      const body = JSON.stringify({ model: t.model, state, questions });
      const hash = createHash("sha256").update(`${t.model}\0${t.revision}\0${body}`).digest("hex");
      const file = join(dir, `${hash}.json`);
      if (existsSync(file)) {
        backend.cached++;
        return JSON.parse(readFileSync(file, "utf8"));
      }
      await acquire();
      let res: Response, text: string;
      try {
        res = await fetch(`${t.base}/systemone`, {
          method: "POST",
          headers: { ...auth, "Content-Type": "application/json" },
          body,
          signal: AbortSignal.timeout(TIMEOUT),
        });
        text = await res.text();
      } catch (e) {
        throw new BackendError(`decision server unreachable: ${(e as Error).message}`);
      } finally {
        release();
      }
      if (res.status === 401 || res.status === 403) throw new UsageError(`API key of ${t.ref} rejected by ${t.base}`);
      if (!res.ok) throw new BackendError(`decision server: ${res.status} ${text.slice(0, 200)}`);
      let raw: Record<string, unknown>;
      try {
        raw = JSON.parse(text).answers ?? {};
      } catch {
        throw new BackendError(`decision server: invalid JSON ${text.slice(0, 200)}`);
      }
      const answers: Answers = {};
      for (const k of Object.keys(questions)) {
        const a = normalize(raw[k]);
        if (a) answers[k] = a;
      }
      const missing = Object.keys(questions).filter((k) => !answers[k]);
      if (missing.length) throw new BackendError(`decision server: no answer for ${missing.join(", ")}`);
      mkdirSync(dir, { recursive: true });
      writeFileSync(file, JSON.stringify(answers));
      backend.asked++;
      return answers;
    },
  };
  return backend;
}

/** One-line status for launchers (e2e): "ok (<model>)", "not configured: …", "key rejected" or "server unreachable (…)". */
export async function probe(file = modelsFile(), envFile = ".env"): Promise<string> {
  let t;
  try {
    t = target(file, envFile);
  } catch (e) {
    return `not configured: ${(e as Error).message}`;
  }
  if ("unavailable" in t) return `not configured: ${t.unavailable}`;
  try {
    const b = await connect(file, envFile);
    await b.ask("A: The sky is blue.", { probe: { type: "noul", instructions: "Is A a statement?" } });
    return `ok (${t.model})`;
  } catch (e) {
    if (e instanceof UsageError && /rejected/.test(e.message)) return "key rejected";
    return `server unreachable (${(e as Error).message})`;
  }
}
