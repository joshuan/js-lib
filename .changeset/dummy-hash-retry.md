---
'@joshuan/auth-core': patch
'@joshuan/auth-adapters': patch
---

Do not remember a refused dummy hash in `LoginService` and `Argon2PasswordHasher.dummyVerify`. One full hashing queue used to make every later login with an unknown address fail as unavailable until a restart, which also told unknown addresses from known ones.
