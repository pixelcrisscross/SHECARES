# SheCares Firestore Security Specification (Phase 0)

## 1. Relationship Mapping & Master Source of Truth
- **Users (`/users/{userId}`)**: Master identity document keyed by `request.auth.uid`. Strictly private (contains PII `email` and `phone`). No cross-user reads and no `list` queries are permitted.
- **Daily Wellness Logs (`/users/{userId}/wellness/{dateId}`)**: Child subcollection of `/users/{userId}` keyed by ISO date `YYYY-MM-DD`. Access requires owning `{userId}` AND parent document existence/ownership via the Master Gate `get()` check on single-document operations.
- **All Other Paths**: Denied by default via the root catch-all rule `match /{document=**} { allow read, write: if false; }`.

## 2. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read or mutated by the authenticated user whose `request.auth.uid == userId`.
2. Writes require either a verified email account (`request.auth.token.email_verified == true`) or a Firebase Email/Password provider session (`request.auth.token.firebase.sign_in_provider == 'password'`) because SheCares accounts use Name + Password with deterministic internal identifiers.
3. `UserProfile.uid` must always equal `request.auth.uid` and `userId`, and is immutable after creation.
4. `UserProfile.role` must always be `"member"` on creation and is immutable on update (blocks self-assigned privilege escalation).
5. `UserProfile.email` must match `request.auth.token.email` and is immutable after creation.
6. `UserProfile.phone` is required on creation, is a string of length `7..20`, and matches `^\+?[0-9\s\-()]{7,20}$`.
7. `UserProfile.preferredLanguage` is required on creation and must be one of `['en', 'hi', 'kn', 'mr', 'ta', 'te', 'bn']`.
8. `UserProfile.careFocus` must be one of `['pregnancy', 'period', 'mental', 'safety', 'caretaker', 'food']`.
9. `UserProfile.displayName` is a string with length `1..80`; optional `photoURL` is a string with length `0..1000` (empty or `https://`).
10. `UserProfile.createdAt` equals `request.time` on create and is immutable; `updatedAt` equals `request.time` on create and update.
11. A `WellnessLog` at `/users/{userId}/wellness/{dateId}` cannot be written unless the parent `/users/{userId}` exists with `uid == request.auth.uid`.
12. `WellnessLog.dateKey` must match `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`, equal `dateId`, and remain immutable after creation.
13. `WellnessLog.glasses` is `0..8`; `mood` is `1..10`; `energy` is `1..10` (all integers).
14. No unknown/shadow fields are allowed on create (`hasOnly`) or update (`diff().affectedKeys().hasOnly()`).

## 3. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: `GET /users/alice` with `auth = null`.
2. **Cross-User PII Read**: `GET /users/alice` authenticated as `bob` (`password` provider).
3. **Collection Scrape (`list`)**: `LIST /users` authenticated as `alice`.
4. **Unverified Non-Password Provider Write**: `CREATE /users/alice` with `email_verified = false` and `sign_in_provider = 'google.com'`.
5. **Identity Spoofing on Create**: `CREATE /users/bob` as `bob` with `{ uid: "alice", ... }`.
6. **Privilege Escalation (Self-Assigned Role)**: `CREATE /users/bob` with `{ role: "admin", ... }`.
7. **Shadow Field Injection on Create**: `CREATE /users/bob` with extra field `{ isVerified: true }`.
8. **Invalid Mobile Number Format**: `CREATE /users/bob` with `{ phone: "abc-invalid" }` or `{ phone: "123" }`.
9. **Invalid Preferred Language Code**: `CREATE /users/bob` with `{ preferredLanguage: "xx" }`.
10. **Invalid Care Focus Enum / Client-Forged Timestamp**: `CREATE /users/bob` with `{ careFocus: "superadmin" }` or forged `createdAt`.
11. **Immutable Field Tampering & Oversized Name on Update**: `UPDATE /users/alice` changing `role`/`uid`/`email`/`createdAt`, or `displayName` > 80 chars.
12. **Out-of-Range / Orphaned Wellness Log**: `CREATE /users/orphan/wellness/2026-12-17` when `/users/orphan` does not exist, or `glasses: 99`.
