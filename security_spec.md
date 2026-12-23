# Security Spec — Malak Love Story 2027 (Firestore)

## Data Invariants
1. `/settings/main` holds non-PII surprise copy and state. Anyone may read it so Malak opens straight into the surprise without a login wall.
2. Only a verified admin (`isAdmin()`) may create, delete, or edit copy/settings fields in `/settings/main`.
3. Non-admin visitors may perform exactly one terminal transition on `/settings/main`: changing `questionAnswer` from `""` to `"yes"` with server timestamps (`request.time`).
4. `/memories/{memoryId}` holds public Polaroid entries (`visibility == "public"`). Only `isAdmin()` may create, update, or delete memories.
5. `/messages/{messageId}` allows public `create` with strict schema (`mood`, `body`, `createdAt == request.time`), but ONLY `isAdmin()` may `get`, `list`, or `delete`. Messages are immutable (`update: if false`).
6. `/admins/{uid}` is strictly read-by-self and never writable by client SDKs.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated `GET /messages/msg1` → `PERMISSION_DENIED`
2. Unauthenticated `LIST /messages` → `PERMISSION_DENIED`
3. Unauthenticated `DELETE /messages/msg1` → `PERMISSION_DENIED`
4. Non-admin `UPDATE /settings/main` with `letterBody: "hacked"` → `PERMISSION_DENIED`
5. Non-admin `UPDATE /settings/main` resetting `questionAnswer` from `"yes"` back to `""` → `PERMISSION_DENIED`
6. Non-admin `CREATE /messages/msg1` with extra shadow field `isAdmin: true` → `PERMISSION_DENIED`
7. Non-admin `CREATE /messages/msg1` with client-spoofed `createdAt` (`!= request.time`) → `PERMISSION_DENIED`
8. Non-admin `CREATE /messages/msg1` with 5KB `body` (`> 2000` chars) → `PERMISSION_DENIED`
9. Non-admin `CREATE /memories/m1` → `PERMISSION_DENIED`
10. Spoofed unverified admin email (`email_verified: false`) writing `/settings/main` → `PERMISSION_DENIED`
11. Resource poisoning ID (`/memories/` + 500 chars) → `PERMISSION_DENIED`
12. Client `CREATE /admins/attacker` with `{ role: "admin" }` → `PERMISSION_DENIED`
