/**
 * Role-prompt placeholders (manifest.ts expandPrompt): skill lists and the
 * "Who may run what" table come from the manifest.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { expandPrompt, loadManifest } from "../../manifest.ts";

const m = loadManifest();

describe("role-prompt placeholders", () => {
  it("fills a role's skills from the manifest", () => {
    const want = m.roles["research-assistant"].skills.map((s) => `\`${s}\``).join(", ");
    assert.equal(expandPrompt("skills: {{skills:research-assistant}}", m, "project-manager"), `skills: ${want}`);
  });

  it("tables the recipes of the role, its delegates and the principal", () => {
    const table = expandPrompt("{{permissions}}", m, "project-manager");
    assert.match(table, /^### Who may run what/);
    assert.match(table, /^\| project-manager \(you\) \| `all-\*`/m);
    assert.match(table, /^\| review-lead \| `all-\*`/m);
    assert.match(table, /^\| research-assistant \| `\*-stats`, `\*-inspect`, `search-corpus`/m);
    assert.match(table, /^\| principal only \| `env-setup`/m);
    assert.doesNotMatch(table, /^\| onboarding /m); // not a delegate
  });

  it("rejects unknown placeholders and roles", () => {
    assert.throws(() => expandPrompt("{{skills:nobody}}", m, "project-manager"), /no role nobody/);
    assert.throws(() => expandPrompt("{{recipes}}", m, "project-manager"), /unknown placeholder/);
  });
});
