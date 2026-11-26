# opencode v2 adapter

Generates `opencode.jsonc` and `.opencode/` (gitignored) from `harness/agents/`, `harness/skills/` and `models.yaml` (or `models.local.yaml`), and pins opencode v2 (`package.json`). `bin/opencode` keeps opencode's state in `.devbox/opencode-home/`.

```sh
make generate     # write the config
make probe        # regenerate, check the permissions opencode resolves
make probe-live   # plus live sessions (needs .env)
make e2e          # end-to-end run in a fresh clone (e2e.sh; needs .env)
```

See [docs/adapters.md](../../docs/adapters.md).
