# @joshuan/next-nest

Runs Next and Nest on one Express instance and one port. The bootstrap fixes the ordering that is
easy to get subtly wrong while leaving product middleware and worker startup behind typed hooks.

The application supplies root middleware (security headers and CSRF), API middleware (logging,
cookies, bearer policy), raw-body routes, Nest configuration, and a `beforeListen` worker hook.

`quiet: true` is passed to the Next server, which then stops printing page errors as multi-line
text. Report them from `onRequestError` in the application's `instrumentation.ts` instead, otherwise
they are lost.
