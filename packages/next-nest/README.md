# @joshuan/next-nest

Runs Next and Nest on one Express instance and one port. The bootstrap fixes the ordering that is
easy to get subtly wrong while leaving product middleware and worker startup behind typed hooks.

The application supplies root middleware (security headers and CSRF), API middleware (logging,
cookies, bearer policy), raw-body routes, Nest configuration, and a `beforeListen` worker hook.

`quiet: true` is passed to the Next server, which then stops printing page errors as multi-line
text. Report them from `onRequestError` in the application's `instrumentation.ts` instead, otherwise
they are lost.

`bodyParsers: { answerErrors: true }` answers a body that cannot be read right behind the parsers:
413 `PAYLOAD_TOO_LARGE` or 400 `MALFORMED_BODY`, without a log line, because the parser's message
quotes the body. By default such an error reaches Nest: malformed JSON becomes a `BadRequestException`
and an oversized body an unknown exception, which `DomainExceptionFilter` answers with 500 unless
the application's mapper knows it. `errorMiddleware` sees neither.

`installSignalShutdown(application, { deadlineMs, onFailure })` closes the application on `SIGINT`
or `SIGTERM`. When closing fails, or the process is still alive `deadlineMs` after the signal,
`onFailure` reports it (by default as text in stderr) and the process exits with code 1. Set the
deadline below the grace period of the container runtime. There is no deadline by default.
