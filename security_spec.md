# KROMAX Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **No PII in Public Collections**: Leaderboard collections (`/leaderboard_campaign`, `/leaderboard_daily`, `/leaderboard_endless`) store only public game nicknames (`playerName`) and gameplay metrics. Email addresses, phone numbers, and private metadata are never stored.
2. **Ownership & Verified Identity**: Creating or updating a leaderboard entry requires a verified Firebase Auth user (`request.auth != null && request.auth.token.email_verified == true`), and `uid` MUST match `request.auth.uid`.
3. **Deterministic Document ID Binding**:
   - In `/leaderboard_campaign/{entryId}` and `/leaderboard_endless/{entryId}`, `entryId` MUST equal `request.auth.uid` (preventing score spam).
   - In `/leaderboard_daily/{entryId}`, `entryId` MUST equal `request.auth.uid + '_' + incoming().dateKey` (one entry per player per day).
4. **Strict Schema & Bounds**: Exact keys required (`hasAll` + `hasOnly`), `playerName` 2–24 chars matching `^[a-zA-Z0-9çğıöşüÇĞİÖŞÜ ._\\-]+$`, `score` integer `0..10000000`, `stage` `1..999`, `maxCombo` `0..500`, `bestSingleMove` `0..10000000`, `linesCleared` `0..10000`.
5. **Temporal Integrity & Immutability**: `createdAt == request.time` on create and immutable on update (`incoming().createdAt == existing().createdAt`). `updatedAt == request.time` on create and update. `uid`, `mode`, and `dateKey` are immutable after create.
6. **Monotonic Score Protection**: Updates are only permitted for the record owner and only when `incoming().score >= existing().score` (or updating `playerName` while preserving/improving score).
7. **Query-Enforced List Access**: `allow list` explicitly evaluates `existing().score >= 0 && existing().score <= 10000000`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Create**: Create `/leaderboard_campaign/userA` with `request.auth == null`.
2. **Unverified Email Create**: Create with `request.auth.token.email_verified == false`.
3. **UID Spoofing**: Authenticated as `userA`, attempt to create `/leaderboard_campaign/userB` with `uid: "userB"`.
4. **Cross-ID Mismatch**: Authenticated as `userA`, attempt to create `/leaderboard_campaign/userA_extra` with `uid: "userA"`.
5. **Shadow / Ghost Field Injection**: Include extra field `isAdmin: true` or `verified: true` on create.
6. **Mode Mismatch**: Create document in `/leaderboard_campaign/userA` with `mode: "endless"`.
7. **Score Overflow / Negative Poisoning**: Create with `score: 999999999` or `score: -50`.
8. **Oversized Player Name (DoW)**: Create with `playerName` of 500 characters.
9. **Client Timestamp Forgery**: Create with hardcoded `createdAt` not equal to `request.time`.
10. **Immutable Field Tampering on Update**: Attempt to modify `createdAt`, `uid`, `mode`, or `dateKey` on update.
11. **Shadow Update / Score Downgrade**: Attempt to overwrite another user's entry or downgrade score on update.
12. **Arbitrary Delete / Unknown Collection Write**: Attempt to delete another user's record or write to `/admins/userA`.
