---
'@joshuan/tooling': minor
---

Add `forbidServerImports` to the ESLint preset, which keeps server code out of browser code also with `fsd: false`, and `webEnvironment` to the Vitest presets. Declare `jsdom`, the default web test environment, as an optional peer dependency and accept Vitest 5.
