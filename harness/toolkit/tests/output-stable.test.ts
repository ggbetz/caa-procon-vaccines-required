// RFC 0015 §4.5: the showcase export must not change what agent recipes print.
import { rmSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { commands as alignment } from "../src/alignment.ts";
import { commands as all } from "../src/all.ts";
import { commands as reconstruction } from "../src/reconstruction.ts";
import { formatText } from "../src/core/diagnostics.ts";
import { paths } from "../src/core/project.ts";

const CENSORSHIP = "method/examples/censorship";
afterAll(() => rmSync(join(CENSORSHIP, "tmp"), { recursive: true, force: true }));

const cases: [string, Record<string, any>, string][] = [
  ["formalization-validate", reconstruction, "formalization validate"],
  ["reconstruction-validate", reconstruction, "reconstruction validate"],
  ["alignment-validate", alignment, "alignment validate"],
  ["all-validate", all, "all validate"],
  ["all-evaluate", all, "all evaluate"],
  ["all-stats", all, "all stats"],
];

describe("recipe text output on the censorship example", () => {
  for (const [name, cmds, key] of cases) {
    it(name, async () => {
      const r = await cmds[key].run({ paths: paths(CENSORSHIP), positionals: [], force: false });
      await expect(formatText(r)).toMatchFileSnapshot(`expected-output/${name}.txt`);
    });
  }
});
