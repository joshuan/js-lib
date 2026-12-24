# @joshuan/observability

## 0.2.0

### Minor Changes

- 1750ae3: Add `routeSegments`, `quietPaths` and `levelForStatus` to `buildPinoHttpOptions`: list the literal route segments so that word-shaped identifiers never reach the request log, leave out successful health checks, and take the level of a line from the response status. The defaults are unchanged.

## 0.1.1

## 0.1.0

### Minor Changes

- Publish the initial shared infrastructure packages extracted from the Legere family of services.
