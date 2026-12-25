---
"knowledge-base-api": minor
---

Documents are parsed in a child process with a time and a memory limit (`parser.timeoutMs`, `parser.maxHeapMb`). A write of a document that takes too long to parse is refused with `400`, an index run skips it and goes on.
