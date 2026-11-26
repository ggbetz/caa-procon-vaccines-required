# Boilerplate maintenance (docs/adapters.md): lint the neutral agent
# definitions (harness/agents/manifest.yaml, harness/agents/roles/, harness/skills/) and the model
# config (models.yaml), and keep the recipe table in docs/recipes.md current.
# Framework adapters live in subdirectories with their own Makefiles.

.PHONY: lint docs models

lint: node_modules
	node_modules/.bin/tsx lint.ts
	node_modules/.bin/tsx docs.ts --check

# Rewrite the recipe table in docs/recipes.md (after changing the justfile or the manifest).
docs: node_modules
	node_modules/.bin/tsx docs.ts

node_modules: package.json
	npm install --no-audit --no-fund
	touch node_modules

# Model IDs in models.yaml vs. the provider's model list (needs the key in .env).
models: node_modules
	node_modules/.bin/tsx models.ts
