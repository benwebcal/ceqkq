# Changelog

All notable changes to this project are documented here. Dates follow the Asia/Shanghai (UTC+8) calendar.

## [0.1.0] - 2026-10-23

### Added

- Established the `src/content`, `src/core`, `scripts`, and `tests` project layout.
- Migrated all 500 root-level markdown articles into `content/articles/` without altering their contents.
- Added `content/articles/index.json` with deterministic metadata (title, topic, source, byte size, line count) for every article.
- Added core modules for canonical paths, shared types, index building/loading, and corpus/layout validation with structured error reporting.
- Added the content API (`listArticleNames`, `loadArticle`, `loadIndex`, `findByTitle`) with path-traversal and input guards.
- Added `scripts/check.mjs`, `scripts/migrate.mjs`, and `scripts/docs.mjs`.
- Added a `Makefile` with validated `check`, `test`, `docs`, `index`, and `help` targets.
- Added unit tests covering metadata parsing, path safety, name/content/index validation, and corpus integrity.
- Added baseline `README.md`, `CHANGELOG.md`, and generated `content/CATALOG.md`.
