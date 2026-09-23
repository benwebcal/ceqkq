/** Public entry point for the content module. */

export { buildIndex, readIndex, writeIndex, syncIndex, parseArticleMetadata, INDEX_VERSION } from '../core/index.ts';
export { listArticleNames, loadArticle, loadIndex, findByTitle } from './corpus.ts';
export type { ArticleEntry, ArticleIndex, ValidationResult } from '../core/types.ts';
