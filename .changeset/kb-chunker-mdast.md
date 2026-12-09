---
"knowledge-base-api": minor
---

Chunk markdown from the mdast parser: setext headings cut sections, headings inside HTML, lists or quotes do not, and a blank line inside an HTML block or indented code no longer splits a chunk. A `chunks_version` column re-chunks documents chunked by an older chunker on the next scheduled run; unchanged chunks keep their embeddings.
