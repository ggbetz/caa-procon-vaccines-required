/** caa — CAA toolkit CLI: `caa <artifact> <function> [args] [--root DIR] [--json]`. */
import { parseArgs } from "node:util";
import { formatText, UsageError } from "./core/diagnostics.ts";
import { paths, type Command } from "./core/project.ts";
import * as modules from "./modules.ts";

const commands: Record<string, Command> = Object.assign({}, ...Object.values(modules).map((m) => m.commands));
// Command-specific string options (e.g. `search method --limit N`); each command accepts only its own.
const commandOptions = [...new Set(Object.values(commands).flatMap((c) => c.options ?? []))];

function usage(): string {
  const width = Math.max(...Object.values(commands).map((c) => c.usage.length));
  return [
    "Usage: caa <artifact> <function> [args] [--root DIR] [--json]",
    "",
    ...Object.values(commands).map((c) => `  caa ${c.usage.padEnd(width)}  ${c.help}`),
    "",
    "Options:",
    "  --root DIR  project root (default: work; e.g. method/examples/censorship)",
    "  --json      print the report as JSON",
    "Exit codes: 0 pass, 1 validation failure, 2 usage or environment error",
  ].join("\n");
}

async function main(argv: string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      root: { type: "string", default: "work" },
      json: { type: "boolean", default: false },
      force: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
      ...Object.fromEntries(commandOptions.map((o) => [o, { type: "string" as const }])),
    },
  });
  if (values.help || positionals.length < 2) {
    console.log(usage());
    return values.help ? 0 : 2;
  }
  const command = commands[`${positionals[0]} ${positionals[1]}`];
  if (!command) throw new UsageError(`unknown command: ${positionals.slice(0, 2).join(" ")}\n\n${usage()}`);
  // Writing commands only act on the project itself, never on another root.
  if (command.writes && values.root !== "work") throw new UsageError("--root is only allowed for read-only commands");
  const options: Record<string, string | undefined> = {};
  for (const o of commandOptions) {
    const v = (values as Record<string, unknown>)[o];
    if (v === undefined) continue;
    if (!command.options?.includes(o)) throw new UsageError(`--${o} is not an option of ${command.usage.split(" ").slice(0, 2).join(" ")}`);
    options[o] = v as string;
  }
  const report = await command.run({ paths: paths(values.root), positionals: positionals.slice(2), force: values.force, options });
  console.log(values.json ? JSON.stringify(report, null, 2) : formatText(report));
  return report.passed ? 0 : 1;
}

main(process.argv.slice(2)).then(
  (code) => (process.exitCode = code),
  (err) => {
    console.error(`caa: ${err.message}`);
    process.exitCode = 2;
  },
);
