---
'@joshuan/observability': minor
---

Add `routeSegments`, `quietPaths` and `levelForStatus` to `buildPinoHttpOptions`: list the literal route segments so that word-shaped identifiers never reach the request log, leave out successful health checks, and take the level of a line from the response status. The defaults are unchanged.
