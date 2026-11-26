# toolkit

The `caa` CLI behind the [recipes](../docs/recipes.md). TypeScript, run with tsx; no build step.

```sh
caa --help
caa map validate --root method/examples/censorship --json
```

## Layout

| Path | Contents |
|---|---|
| `src/cli.ts` | Argument parsing, `--root`, `--json`, exit codes |
| `src/<artifact>.ts` | Commands per artifact: `corpus`, `synopsis`, `annotation`, `map`, `reconstruction` (incl. formalization), `alignment`, `spec`, `all`, `env`, `templates`, `file` |
| `src/search.ts` | Keyword search over `corpus/`, `method/`, `work/` with [qmd](https://github.com/tobi/qmd) (library); one index per collection in `.cache/qmd/` |
| `src/modules.ts` | Registers the modules; order = order in `caa --help` |
| `src/core/` | Report format (`diagnostics.ts`), project paths and loaders (`project.ts`), CUE (`cue.ts`), annotation files: resolve, check, render (`standoff.ts`) |
| `src/lib/` | Argdown validator, Z3 wrapper, qmd's FTS5 query translation (port; keep in sync with the pinned qmd) |
| `argdown-plugins/` | Argdown plugins for syntax, inference trees, validity and relevance |
| `tests/` | vitest; `fixtures/` holds small valid and invalid Argdown files |

## Adding a check

1. Add a command to the artifact's module: `usage`, `help`, `run` returning `report(artifact, check, results)`. Set `writes: true` if it creates or changes project files (a derived cache under `.cache/` does not count).
2. Give each result a rule `id` (`<area>.<problem>`). To include the check in `all-evaluate`, list it under its attribute in `method/attributes.yaml`.
3. Command-specific options (`--limit N`): list them in `options`; the CLI rejects them for other commands.
4. Throw `UsageError` for wrong arguments or missing tools (exit 2).
5. Add a recipe to the `justfile` (see [contributing](../docs/contributing.md)).
6. Test it against the censorship example and a broken copy (see `tests/all.test.ts`).

```sh
npm run typecheck --prefix harness/toolkit   # tsc, strict, no emit
npm test --prefix harness/toolkit
```

Tests run from the repository root.
