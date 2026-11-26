// RFC 0015 §13: showcase export on a git repository built from the censorship example.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { UsageError } from "../src/core/diagnostics.ts";
import { paths } from "../src/core/project.ts";
import { exportShowcase, OUT, TARBALL } from "../src/showcase/export.ts";
import { Annotations, Manifest, Verdicts } from "../src/showcase/schema.ts";

const TEMPLATE = process.cwd();
const EXAMPLE = join(TEMPLATE, "method/examples/censorship");
const ARGDOWN_CLI = join(TEMPLATE, "harness/toolkit/node_modules/.bin/argdown");

const SHOWCASE_YAML = `title: Censorship by the state
summary: Annotation, map and reconstruction of the censorship debate.
topics: [free speech, censorship]
language: en
authors: [{ name: Test Principal, role: principal }]
corpus:
  censorship.md:
    citation: 'Trevor Sather (ed.), Pros and Cons: A Debater''s Handbook, 18th edition, Routledge 1999.'
    url: https://argdown.org/guide/a-first-example.html
`;

let repo: string;

function git(...args: string[]): string {
  const r = spawnSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.org", "-c", "commit.gpgsign=false", "-c", "tag.gpgsign=false", ...args], { cwd: repo, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
}

const run = () => exportShowcase({ paths: paths("work"), positionals: [], force: false });
const json = (f: string) => JSON.parse(readFileSync(join(repo, OUT, f), "utf8"));
const tree = (dir: string): string[] =>
  (readdirSync(dir, { recursive: true }) as string[]).filter((f) => statSync(join(dir, f)).isFile()).sort();

beforeAll(() => {
  repo = mkdtempSync(join(tmpdir(), "caa-showcase-"));
  cpSync(join(EXAMPLE, "corpus"), join(repo, "corpus"), { recursive: true });
  cpSync(join(EXAMPLE, "annotations"), join(repo, "work/annotations"), { recursive: true });
  cpSync(join(EXAMPLE, "annotated"), join(repo, "work/annotated"), { recursive: true });
  cpSync(join(EXAMPLE, "reconstructions"), join(repo, "work/reconstructions"), { recursive: true });
  for (const f of readdirSync(join(repo, "work/reconstructions"), { recursive: true }) as string[]) {
    if (!f.endsWith(".argdown")) continue;
    const p = join(repo, "work/reconstructions", f);
    writeFileSync(p, readFileSync(p, "utf8").replaceAll("method/examples/censorship/annotations/", "work/annotations/"));
  }
  cpSync(join(EXAMPLE, "synopsis.md"), join(repo, "work/synopsis.md"));
  cpSync(join(TEMPLATE, "work/spec.md"), join(repo, "work/spec.md"));
  mkdirSync(join(repo, "work/rfcs"));
  writeFileSync(join(repo, "work/rfcs/0001-scope.md"), "# RFC 0001: Scope\n\nApproved.\n");
  mkdirSync(join(repo, "work/tmp"));
  writeFileSync(join(repo, "work/tmp/scratch.md"), "never exported\n");
  mkdirSync(join(repo, "runs"));
  const expected = join(TEMPLATE, "harness/adapters/opencode-v2/tests/expected");
  for (const f of readdirSync(expected)) cpSync(join(expected, f), join(repo, "runs", f));
  writeFileSync(join(repo, "showcase.yaml"), SHOWCASE_YAML);
  writeFileSync(join(repo, "VERSION"), "0.0.0-test\n");
  writeFileSync(join(repo, ".gitignore"), "method\nshowcase/\nshowcase.tar.gz\nwork/tmp/*\n");
  symlinkSync(join(TEMPLATE, "method"), join(repo, "method"));
  git("init", "-q");
  git("add", "-A");
  git("commit", "-qm", "fixture");
  git("tag", "showcase-1");
  git("remote", "add", "origin", "https://github.com/debatelab/caa-censorship.git");
  process.chdir(repo);
});

afterAll(() => {
  process.chdir(TEMPLATE);
  rmSync(repo, { recursive: true, force: true });
});

describe("showcase export", () => {
  it("writes a bundle that validates against the schema", async () => {
    const r = await run();
    expect(r.passed).toBe(true);
    const m = Manifest.parse(json("manifest.json"));
    expect(m.id).toBe("debatelab/caa-censorship@showcase-1");
    expect(Object.entries(m.checks.checks).filter(([, o]) => o === "FAILED")).toEqual([]);
    expect(m.checks.all_validate).toBe(true);
    expect(m.corpus).toHaveLength(1);
    expect(m.corpus[0].words).toBeGreaterThan(0);
    expect(m.runs.runs).toBe(2);
    expect(m.template.commit).toBe(git("rev-parse", "HEAD"));
    Verdicts.parse(json("checks/verdicts.json"));
    Annotations.parse(json("annotations/censorship.json"));
    expect(json("schema.json").manifest).toBeTruthy();
    expect(statSync(join(repo, TARBALL)).size).toBeGreaterThan(0);
  });

  it("contains exactly the allow-listed files", () => {
    expect(tree(join(repo, OUT))).toEqual([
      "annotations/censorship.json",
      "checks/evaluate.json",
      "checks/stats.json",
      "checks/validate.json",
      "checks/verdicts.json",
      "manifest.json",
      "process/rfcs/0001-scope.md",
      ...readdirSync(join(repo, "runs")).filter((f) => !f.endsWith(".events.jsonl")).map((f) => `process/runs/${f}`),
      "process/runs/stats.json",
      "process/spec.md",
      ...tree(join(repo, "work/reconstructions")).map((f) => `reconstructions/${f}`),
      "schema.json",
      "synopsis.md",
    ].sort());
  });

  it("has a verdict for every reconstructed argument", () => {
    const v = Verdicts.parse(json("checks/verdicts.json"));
    expect(Object.keys(v.arguments).sort()).toEqual(["Argument from Freedom of Speech", "Argument from racial hatred", "No-Harm trumps Freedom-of-Speech"]);
    expect(v.arguments["Argument from Freedom of Speech"]).toMatchObject({ formalized: true, validity: "pass", relevance: "pass", relations: "pass" });
    expect(v.global.relations).toBe("pass");
    expect(v.edges.filter((e) => e.grounded === "pass").length).toBeGreaterThan(0);
  });

  it("carries spans only, each matching the corpus at its lines", () => {
    const a = Annotations.parse(json("annotations/censorship.json"));
    expect(a.url).toBe("https://github.com/debatelab/caa-censorship/blob/showcase-1/corpus/censorship.md");
    const lines = readFileSync(join(repo, "corpus/censorship.md"), "utf8").split("\n");
    expect(a.items.length).toBeGreaterThan(0);
    for (const it of a.items) {
      if (it.kind === "section") expect(it.text).toBeUndefined();
      else expect(lines.slice(it.lines[0] - 1, it.lines[1]).join("\n")).toContain(it.text!.replace(/\n+$/, ""));
    }
    const files = tree(join(repo, OUT));
    expect(files.some((f) => f.startsWith("corpus/") || f.startsWith("annotated/"))).toBe(false);
  });

  it("parses with plain Argdown (no harness plugins)", () => {
    const r = spawnSync(ARGDOWN_CLI, ["json", "--stdout", "--silent", join(OUT, "reconstructions/main.argdown")], { encoding: "utf8" });
    expect(r.status).toBe(0);
    const model = JSON.parse(r.stdout);
    expect(Object.keys(model.arguments)).toHaveLength(Manifest.parse(json("manifest.json")).stats.arguments);
  });

  it("is deterministic up to the build time", async () => {
    const first = Object.fromEntries(tree(join(repo, OUT)).map((f) => [f, readFileSync(join(repo, OUT, f), "utf8")]));
    await run();
    const second = Object.fromEntries(tree(join(repo, OUT)).map((f) => [f, readFileSync(join(repo, OUT, f), "utf8")]));
    const unbuilt = (s: string) => { const m = JSON.parse(s); delete m.built; return m; };
    expect(unbuilt(second["manifest.json"])).toEqual(unbuilt(first["manifest.json"]));
    delete first["manifest.json"];
    delete second["manifest.json"];
    expect(second).toEqual(first);
  });

  it("refuses uncommitted changes", async () => {
    writeFileSync(join(repo, "work/synopsis.md"), "changed\n");
    await expect(run()).rejects.toThrow(UsageError);
    git("checkout", "--", "work/synopsis.md");
    writeFileSync(join(repo, "corpus/new.md"), "uncommitted\n");
    await expect(run()).rejects.toThrow(/uncommitted/);
    rmSync(join(repo, "corpus/new.md"));
  });

  it("refuses without exactly one showcase tag at HEAD", async () => {
    git("tag", "showcase-2");
    await expect(run()).rejects.toThrow(/several showcase tags/);
    git("tag", "-d", "showcase-2", "showcase-1");
    await expect(run()).rejects.toThrow(/tag HEAD first/);
    git("tag", "showcase-1");
  });

  it("refuses a corpus file without an entry in showcase.yaml", async () => {
    writeFileSync(join(repo, "showcase.yaml"), SHOWCASE_YAML.replace(/corpus:[\s\S]*/, "corpus: {}\n"));
    git("commit", "-qam", "drop corpus entry");
    git("tag", "-f", "showcase-1");
    await expect(run()).rejects.toThrow(/no corpus entry for censorship\.md/);
  });
});

