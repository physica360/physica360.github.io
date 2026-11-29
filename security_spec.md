# KINETIX 3D Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Owner-Only PII Isolation**: `/users/{userId}` stores email and quota info; only the owning user (`request.auth.uid == userId`) or a verified admin may `get` it. Collection `list` on `/users` is strictly denied.
2. **No Self-Upgrade / Quota Bypass**: Users creating `/users/{userId}` must initialize `plan == 'free'`, `buildsUsed == 0`, and `maxFreeBuilds == 2`. Users may only increment `buildsUsed` by `+1` per write up to `maxFreeBuilds` (2) while on the `free` plan, and may never decrement `buildsUsed` or mutate `plan` directly.
3. **Master Gate Relational Sync**: `/users/{userId}/savedModels/{modelId}` can only be created when parent `/users/{userId}` exists and `ownerId == request.auth.uid`.
4. **Immutable Audit & Ownership Fields**: `uid`, `ownerId`, `userId`, `createdBy`, and `createdAt` can never change after creation, and `createdAt`/`updatedAt` must equal `request.time`.
5. **Terminal Status Locking**: `/upgradeIntents/{intentId}` must start with `status == 'pending'`. Once `status == 'completed'`, non-admin writes are blocked and terminal transitions are locked.
6. **Exact-Key Shared Cache**: `/cachedModels/{promptKey}` permits single-document `get` by authenticated users for credit-saving cache hits, with `list` disabled to prevent scraping.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Assigned Pro Plan on Signup**: `create /users/u1` with `{ plan: "pro", buildsUsed: 0, ... }`
2. **Quota Reset Attack**: `update /users/u1` setting `buildsUsed: 0` when existing `buildsUsed == 2`
3. **Exceed Free Build Cap**: `update /users/u1` setting `buildsUsed: 3` while `plan == "free"`
4. **Ghost Field Shadow Injection**: `update /users/u1` adding `{ isAdmin: true, buildsUsed: 1 }`
5. **Cross-User PII Snooping**: `get /users/u2` authenticated as `u1`
6. **Blanket User Enumeration**: `list /users` authenticated as `u1`
7. **ID Poisoning (>128 chars or special chars)**: `create /users/u1/savedModels/bad$id..`
8. **Spoofed Owner on Saved Model**: `create /users/u1/savedModels/m1` with `ownerId: "u2"`
9. **Client-Forged Timestamp**: `create /users/u1/savedModels/m1` with `createdAt: Timestamp(2020-01-01)`
10. **Unverified Admin Email Spoof**: `update /users/u2` with `email: "dmpmig21@gmail.com"` and `email_verified: false`
11. **Cache Overwrite Attack**: `update /cachedModels/mars_3d` as a standard non-admin user
12. **Upgrade Intent Forged Completed Status**: `create /upgradeIntents/i1` with `status: "completed"`
