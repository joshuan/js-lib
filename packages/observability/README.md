# @joshuan/observability

Request logging follows an allow-list model: route-shaped URLs and selected request/response headers
are retained; query strings, path identifiers, cookies, authorization, locations and set-cookie are
dropped by omission.

By default a path segment is kept when it looks like a route word (lowercase letters and dashes, up
to 24 characters), so an identifier of that shape, such as a user name, stays in the log. An
application with such identifiers lists the literal segments of its routes; everything else becomes
`:x`:

```ts
buildPinoHttpOptions({
  level: 'info',
  routeSegments: ['api', 'users', 'health'],
  quietPaths: ['/api/health'],
  levelForStatus: (status) => (status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info'),
});
```

`quietPaths` are full paths whose answers below 400 are not logged; a failing health check still is.
`levelForStatus` sets the level of a request's line, which is `info` for any status by default.

The request correlation context is also usable by background jobs and outgoing HTTP adapters.
