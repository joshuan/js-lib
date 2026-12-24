# @joshuan/http

## 0.2.0

### Minor Changes

- 3628f9f: Name the request in the `DomainExceptionFilter` record of an unhandled exception and accept `report` to replace that record with a single entry of the application's own. Add the `strict` page policy to `securityHeaders`: `default-src 'self'`, inline styles allowed by name, and `object-src 'none'` unless object origins are listed. The default page policy is unchanged.

## 0.1.1

## 0.1.0

### Minor Changes

- Publish the initial shared infrastructure packages extracted from the Legere family of services.
