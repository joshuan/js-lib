---
'@joshuan/http': minor
---

Name the request in the `DomainExceptionFilter` record of an unhandled exception and accept `report` to replace that record with a single entry of the application's own. Add the `strict` page policy to `securityHeaders`: `default-src 'self'`, inline styles allowed by name, and `object-src 'none'` unless object origins are listed. The default page policy is unchanged.
