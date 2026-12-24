---
'@joshuan/auth-adapters': patch
---

Reject `Argon2PasswordHasher.verify` with `AuthUnavailableError` when the hashing queue is full instead of reporting a correct password as wrong, which consumed login attempts under load.
