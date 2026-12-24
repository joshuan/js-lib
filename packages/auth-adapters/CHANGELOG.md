# @joshuan/auth-adapters

## 0.1.3

### Patch Changes

- 9b6d414: Reject `Argon2PasswordHasher.verify` with `AuthUnavailableError` when the hashing queue is full instead of reporting a correct password as wrong, which consumed login attempts under load.
- f175ae3: Do not remember a refused dummy hash in `LoginService` and `Argon2PasswordHasher.dummyVerify`. One full hashing queue used to make every later login with an unknown address fail as unavailable until a restart, which also told unknown addresses from known ones.
- Updated dependencies [f175ae3]
  - @joshuan/auth-core@0.1.2

## 0.1.2

### Patch Changes

- Upgrade Nodemailer to the maintained 9.x line containing fixes for the published SMTP and message normalization advisories.

## 0.1.1

### Patch Changes

- Expose single-user adapter types to TypeScript projects using classic Node module resolution.
  - @joshuan/auth-core@0.1.1

## 0.1.0

### Minor Changes

- Publish the initial shared infrastructure packages extracted from the Legere family of services.

### Patch Changes

- Updated dependencies
  - @joshuan/auth-core@0.1.0
