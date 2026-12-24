# @joshuan/auth-core

## 0.1.2

### Patch Changes

- f175ae3: Do not remember a refused dummy hash in `LoginService` and `Argon2PasswordHasher.dummyVerify`. One full hashing queue used to make every later login with an unknown address fail as unavailable until a restart, which also told unknown addresses from known ones.

## 0.1.1

## 0.1.0

### Minor Changes

- Publish the initial shared infrastructure packages extracted from the Legere family of services.
