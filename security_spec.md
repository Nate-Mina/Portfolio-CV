# Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Identity & Email Verification**: Every read and write operation across `/formConfigs`, `/consultations`, and `/hireInquiries` requires an authenticated user with `request.auth.token.email_verified == true`.
2. **Ownership Binding & Anti-Spoofing**:
   - On `create`, `request.resource.data.userId` MUST strictly match `request.auth.uid` and conform to `^[a-zA-Z0-9_\-]+$`.
   - On `update` and `delete`, `resource.data.userId == request.auth.uid`, and `userId` is immutable (`request.resource.data.userId == resource.data.userId`).
3. **Strict Schema & No Shadow Fields**:
   - Every collection uses `hasAll(requiredKeys) && hasOnly(allowedKeys)` on writes plus field-level `affectedKeys().hasOnly(...)` action gates on `update`.
   - Every string field enforces a `maxLength` matching `firebase-blueprint.json` verbatim.
4. **Immutable Temporal Integrity**:
   - On `create`, `createdAt == request.time`.
   - On `update`, `createdAt == resource.data.createdAt` and `updatedAt == request.time`.
5. **Terminal State Locking**:
   - `consultations` cannot be modified once `status == 'Completed'`.
   - `hireInquiries` cannot be modified once `status == 'Archived'`.
6. **PII Isolation & Query Enforcement**:
   - Documents contain visitor PII (`email`, `phone`, `userEmail`, `createdByEmail`). Both `allow get` and `allow list` strictly require `resource.data.userId == request.auth.uid`.
7. **Path Variable Hardening**:
   - All single-document operations (`get`, `create`, `update`, `delete`) validate `isValidId(docId)` (`<= 128` chars matching `^[a-zA-Z0-9_\-]+$`).

---

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Fail with `PERMISSION_DENIED`)

1. **Unauthenticated Write**: `request.auth == null` creating `/consultations/ticket_01`.
2. **Unverified Email Spoof**: `request.auth.uid == 'user_1'` with `email_verified: false` creating `/formConfigs/user_1_pure_computers`.
3. **Cross-Tenant Identity Spoofing**: Authenticated `user_1` creating `/hireInquiries/inq_01` with `userId: 'victim_user'`.
4. **Shadow Field ("Ghost Key") Injection**: `user_1` creating `/consultations/ticket_02` with extra key `isAdminApproved: true`.
5. **Client-Forged Timestamp**: `user_1` creating `/consultations/ticket_03` with `createdAt: Timestamp.fromDate(new Date('2020-01-01'))` instead of `serverTimestamp()`.
6. **String Resource Exhaustion (DoW)**: `user_1` creating `/hireInquiries/inq_02` with `message` exceeding 4,000 characters.
7. **Invalid Enum Injection**: `user_1` creating `/formConfigs/cfg_01` with `scope: 'admin_override'` instead of `'pure_computers'` or `'hire_me'`.
8. **Path ID Poisoning**: `user_1` creating `/consultations/bad$id..injection!` failing `^[a-zA-Z0-9_\-]+$`.
9. **Unauthorized PII Get / List**: `user_2` calling `getDoc` or unfiltered `getDocs(collection(db, 'consultations'))` reading `user_1`'s PII.
10. **Immutable `userId` Hijack on Update**: `user_1` updating their own `/consultations/ticket_01` to reassign `userId: 'user_2'`.
11. **Value Poisoning on Allowed Update Field**: `user_1` updating `/consultations/ticket_01` with `status: 999` (wrong type) or unallowlisted status string.
12. **Terminal State Mutation**: `user_1` attempting to update `/consultations/ticket_done` whose existing `status` is `'Completed'`, or `/hireInquiries/inq_arch` whose existing `status` is `'Archived'`.
