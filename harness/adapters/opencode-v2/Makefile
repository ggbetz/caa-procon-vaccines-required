# opencode v2 adapter (RFC 0004 D8): renders opencode.jsonc and .opencode/
# from harness/agents/manifest.yaml, harness/agents/roles/, harness/skills/ and models.yaml
# (models.local.yaml if present). Run inside devbox (needs `just` and node).
# The output is gitignored; the launcher renders it before each session.
#
#   make generate   render the config
#   make probe      permission matrix: expected (manifest) vs. opencode's resolved rules
#   make probe-live live probes with the configured model (needs the provider key in .env)
#   make test       run-log mapping, export, stats, launcher and lint tests (tests/)
#   make e2e        end-to-end run in a fresh clone (see e2e.sh; costs LLM requests)

TSX := ../node_modules/.bin/tsx

.PHONY: generate probe probe-live test e2e

generate: node_modules ../node_modules
	$(TSX) generate.ts

probe: node_modules ../node_modules generate
	$(TSX) probe.ts

probe-live: node_modules ../node_modules generate
	$(TSX) probe.ts --live

node_modules: package.json
	npm install --no-audit --no-fund
	touch node_modules

../node_modules:
	$(MAKE) -C .. node_modules

test: ../node_modules
	$(TSX) --test --test-reporter=dot tests/*.test.ts

e2e:
	./e2e.sh
