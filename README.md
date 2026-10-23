# Article Corpus Project

A structured, validated repository for a Chinese-language markdown article corpus (500 migrated articles) with a deterministic index and zero runtime dependencies.

## Layout

```
.
├── Makefile                 # check, test, docs, index, migrate
├── README.md
├── CHANGELOG.md
├── content/
│   ├── articles/            # migrated article corpus
│   │   └── index.json       # generated metadata index
│   └── CATALOG.md           # generated article catalog (make docs)
├── src/
│   ├── content/             # corpus reading and search API
│   │   ├── corpus.ts
│   │   └── index.ts
│   └── core/                # paths, types, index builder, validation
│       ├── index.ts
│       ├── paths.ts
│       ├── types.ts
│       └── validation.ts
├── scripts/
│   ├── check.mjs            # layout + corpus + index validation
│   ├── docs.mjs             # generate content/CATALOG.md
│   └── migrate.mjs          # migrate root markdown files (--dry-run supported)
└── tests/                   # node --test unit tests
```

## Requirements

- Node.js 22+ (native TypeScript execution and `node --test`, no npm install needed)
- GNU Make (for `make` targets)

## Usage

```bash
make check    # validate directory layout, article integrity, and index.json
make test     # run unit tests (node --test tests/*.test.mjs)
make docs     # regenerate content/CATALOG.md from the index
make index    # rebuild content/articles/index.json
make help     # list available targets
```

Every target validates its prerequisites first: `check`, `test`, and `docs` all fail fast with a clear diagnostic when the layout, corpus, or index is inconsistent.

Direct script usage is also supported:

```bash
node scripts/check.mjs
node scripts/migrate.mjs --dry-run
node scripts/docs.mjs
```

## Index Format

`content/articles/index.json` contains a versioned, deterministically sorted list of articles:

```json
{
  "version": 1,
  "count": 500,
  "articles": [
    {
      "filename": "{2026百科速览：633彩票网登录入口-哔哩农业.md",
      "title": "{2026百科速览",
      "topic": "633彩票网登录入口-哔哩农业",
      "source": "哔哩农业",
      "bytes": 1234,
      "lines": 42
    }
  ]
}
```

## Programmatic API

```ts
import { listArticleNames, loadArticle, findByTitle, loadIndex } from './src/content/index.ts';

const names = listArticleNames();
const { entry, body } = loadArticle(names[0]);
const matches = findByTitle('彩票');
const index = loadIndex();
```

Invalid file names, path traversal attempts, missing articles, and malformed indexes raise `ValidationError` with a structured `issues` array.

## Documentation

- See `content/CATALOG.md` for the generated full article listing.
- See `CHANGELOG.md` for version history.
