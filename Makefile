SHELL := /bin/bash
NODE := node
TESTS := $(wildcard tests/*.test.mjs)

.PHONY: all help check test docs index migrate clean

all: check test docs

help:
	@echo "Available targets:"
	@echo "  check    Validate project layout, article corpus and index.json"
	@echo "  test     Run unit tests"
	@echo "  docs     Regenerate content/CATALOG.md from the validated index"
	@echo "  index    Rebuild content/articles/index.json"
	@echo "  migrate  Move any remaining root markdown files into content/articles"
	@echo "  clean    Remove generated catalog"

check:
	$(NODE) scripts/check.mjs

test: check
	$(NODE) --test $(TESTS)

docs: check
	$(NODE) scripts/docs.mjs

index: check
	$(NODE) -e "import('./src/core/index.ts').then(m => { const r = m.syncIndex(); if (!r.ok) { console.error(r.issues); process.exit(1); } console.log('Index rebuilt.'); })"

migrate:
	$(NODE) scripts/migrate.mjs

clean:
	rm -f content/CATALOG.md
