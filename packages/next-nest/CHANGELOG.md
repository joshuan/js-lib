# @joshuan/next-nest

## 0.2.0

### Minor Changes

- 93587b6: Add `bodyParsers.answerErrors`, which answers malformed and oversized API bodies with a JSON envelope right behind the parsers, and `deadlineMs` and `onFailure` for `installSignalShutdown`. A failed `close()` is now reported and ends the process with code 1 instead of becoming an unhandled rejection.
- 1708fd3: Accept `quiet` in `bootstrapNextNest` and pass it to the Next server, so an application that reports page errors itself can turn off Next's own text output.

### Patch Changes

- Updated dependencies [3628f9f]
  - @joshuan/http@0.2.0

## 0.1.1

### Patch Changes

- @joshuan/http@0.1.1

## 0.1.0

### Minor Changes

- Publish the initial shared infrastructure packages extracted from the Legere family of services.

### Patch Changes

- Updated dependencies
  - @joshuan/http@0.1.0
