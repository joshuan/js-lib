# @joshuan/http

Stable API envelopes plus secure Express and Nest adapters. Product error codes remain strings
owned by the consuming application.

Subpath exports keep framework dependencies optional:

- `@joshuan/http` — envelopes and structural validation contracts;
- `@joshuan/http/express` — CSRF, cookie and security-header middleware;
- `@joshuan/http/nest` — validation pipes and the exception filter.

The Express subpath also serializes equivalent `Set-Cookie` headers for Next Pages API responses.

`securityHeaders({ page: { strict: true } })` adds `default-src 'self'` and
`style-src 'self' 'unsafe-inline'` to the page policy and turns `object-src` into `'none'` unless
`objectOrigins` is set. By default frames, fonts, media, workers and styles are not restricted and
same-origin objects are allowed. Check that the pages load nothing else from other origins before
turning it on.

`DomainExceptionFilter` logs an exception nobody mapped through the Nest logger, with the identifier
of the request (`request.id`, set by `pino-http`) in the text; Nest writes the text and the exception
as two entries. Pass `report` to write one entry of the application's own instead:

```ts
new DomainExceptionFilter(mapper, {
  report: ({ exception, request }) => request.log.error({ err: exception }, 'Unhandled exception'),
});
```
