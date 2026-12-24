---
'@joshuan/next-nest': minor
---

Add `bodyParsers.answerErrors`, which answers malformed and oversized API bodies with a JSON envelope right behind the parsers, and `deadlineMs` and `onFailure` for `installSignalShutdown`. A failed `close()` is now reported and ends the process with code 1 instead of becoming an unhandled rejection.
