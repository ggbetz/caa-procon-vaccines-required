/**
 * `make -C harness/adapters models`: every model declared in the model config
 * in use (models.local.yaml if present, else models.yaml) is
 * served by its provider (`GET <base_url>/models`: OpenAI-compatible `data[].id`,
 * or `models[].name` as vllm-sr lists decision models). The API key comes from the
 * environment (.env via devbox). Exit 1 if a model is missing, 2 if a provider
 * cannot be queried.
 */
import { basename } from "node:path";
import { loadModels, modelsFile } from "./manifest.ts";

const config = loadModels();
console.log(`model config: ${basename(modelsFile())}`);
let code = 0;

for (const [id, p] of Object.entries(config.providers)) {
  const key = (p.api_key ?? "").replace(/\$\{(\w+)\}/g, (_, v) => process.env[v] ?? "");
  if (p.api_key && !key) {
    console.log(`${id}: no API key (${p.api_key} is empty; fill in .env)`);
    code = Math.max(code, 2);
    continue;
  }
  let served: Set<string>;
  try {
    const res = await fetch(`${p.base_url.replace(/\/$/, "")}/models`, { headers: key ? { Authorization: `Bearer ${key}` } : {} });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const listed = (await res.json()) as { data?: { id: string }[]; models?: { name: string }[] };
    served = new Set([...(listed.data ?? []).map((m) => m.id), ...(listed.models ?? []).map((m) => m.name)]);
  } catch (e) {
    console.log(`${id}: cannot list models at ${p.base_url}: ${(e as Error).message}`);
    code = Math.max(code, 2);
    continue;
  }
  for (const [model, x] of Object.entries(p.models)) {
    const upstream = x.model_id ?? model;
    const ok = served.has(upstream);
    if (!ok) code = Math.max(code, 1);
    console.log(`${id}/${model}${upstream === model ? "" : ` (${upstream})`}: ${ok ? "served" : "NOT SERVED"}`);
  }
}
process.exit(code);
