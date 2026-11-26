/**
 * `screen` commands (RFC 0012): ask the decision server about declarations
 * that no formal check reaches. Flags are indicative: results are warnings
 * or infos, never errors, so a screen never fails a run.
 */
import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { report, UsageError, type Report, type Result } from "../core/diagnostics.ts";
import { loadSpec, type Args, type Command } from "../core/project.ts";
import { reconstructionFiles, select } from "../reconstruction.ts";
import { modelsFile } from "../core/models.ts";
import { connect, target, type Backend } from "./client.ts";
import { toResult, type Item, type Limits, type ScreenId } from "./core.ts";
import * as edge from "./edge.ts";
import * as formalization from "./formalization.ts";
import * as relation from "./relation.ts";

const ROUTE = { formalization: formalization.route, relation: relation.route, edge: edge.route };

/** Items of the screens `ids`; `input` (argument title or file name) limits the reconstruction screens. */
async function collect(ids: ScreenId[], args: Args, input?: string): Promise<Item[]> {
  const p = args.paths;
  const { files, argument } = input ? await select(args, input) : { files: reconstructionFiles(args), argument: undefined };
  const map = join(p.root, "reconstructions", "map.argdown");
  return [
    ...(ids.includes("formalization") ? await formalization.items(files, p.entrypoint, argument) : []),
    ...(ids.includes("relation") ? await relation.items(files, p.entrypoint, argument) : []),
    ...(ids.includes("edge") && existsSync(map) ? await edge.items(map, p.entrypoint) : []),
  ];
}

/** Asks about every screenable item; a failed request skips its item. */
async function screen(items: Item[], backend: Backend, limits: Limits): Promise<Result[]> {
  return Promise.all(items.map(async (item) => {
    if (item.skip) return toResult(item, "skipped");
    try {
      const answers = await backend.ask(item.state, item.questions);
      return toResult(item, ROUTE[item.screen](item, answers, limits));
    } catch (e) {
      if (e instanceof UsageError) throw e;
      return toResult(item, "skipped", (e as Error).message);
    }
  }));
}

async function run(artifact: string, ids: ScreenId[], args: Args, argument?: string): Promise<Report> {
  const items = await collect(ids, args, argument);
  const backend = await connect();
  const results = await screen(items, backend, loadSpec(args.paths).screening);
  // Only problems are listed: flags and skipped items; agreeing items are counted as screened.
  const counts = Object.fromEntries(ids.map((id) => [id, { screened: 0, flagged: 0, skipped: 0 }]));
  for (const r of results) {
    const [, id, verdict] = /^screen\.(\w+)-(\w+)$/.exec(r.id)!;
    if (verdict === "skipped") counts[id].skipped++;
    else counts[id].screened++;
    if (verdict === "suspect" || verdict === "unclear") counts[id].flagged++;
  }
  return report(artifact, "screen", results.filter((r) => !r.id.endsWith("-agrees")), { model: backend.model, counts });
}

export const commands: Record<string, Command> = {
  "reconstruction screen": {
    usage: "reconstruction screen [ARG]",
    help: "Screen formalizations and relations with an unformalized side on the decision server (RFC 0012)",
    run: (args) => run("reconstruction", ["formalization", "relation"], args, args.positionals[0]),
  },
  "map screen": {
    usage: "map screen",
    help: "Screen support and attack edges of the map on the decision server (RFC 0012)",
    run: (args) => run("map", ["edge"], args),
  },
  "all screen": {
    usage: "all screen",
    help: "Run the screens the spec enables (`screening`, RFC 0012) if the model config names a screening model",
    async run(args) {
      const s = loadSpec(args.paths).screening;
      if (!s.enabled) {
        return report("all", "screen", [{ id: "screen.disabled", file: args.paths.spec, severity: "info", message: "screening is not enabled in the spec" }]);
      }
      const t = target();
      if ("unavailable" in t) {
        return report("all", "screen", [{ id: "screen.unavailable", file: basename(modelsFile()), severity: "info", message: `${t.unavailable}: no screens ran` }]);
      }
      return run("all", s.screens as ScreenId[], args);
    },
  },
};
