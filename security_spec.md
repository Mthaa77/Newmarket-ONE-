# Security Specification — NEWMARKET ONE Firestore Rules

## 1. Data Invariants
1. **Owner & Admin PII Isolation (`/users/{userId}`)**: A user profile contains verified email PII and may only be read by `request.auth.uid == userId` or a verified Centre Admin (`isAdmin()`). On creation, non-admin users may only create their own profile with `assignedRole == 'store_manager'`, verified email matching `request.auth.token.email`, and `createdAt == request.time`.
2. **Admin Grant Authority (`/admins/{userId}`)**: Admin grants are exclusively managed and readable by existing verified Centre Admins (`isAdmin()`). Non-admins cannot read, list, create, update, or delete admin grant records.
3. **Workspace Ownership (`/workspaces/{workspaceId}`)**: Every workspace must be owned by an authenticated, email-verified user (`ownerId == request.auth.uid`), with `id == workspaceId`, strict field allowlists (`hasAll` / `hasOnly`), and terminal status locking once `status == 'archived'` (unless overridden by `isAdmin()`).
4. **Master Gate & Atomicity on Operations (`/workspaces/{workspaceId}/operations/{operationId}`)**: An operation document cannot exist without a valid parent workspace whose `ownerId` matches `request.auth.uid` (verified via `existsAfter`/`getAfter` or parent `get()`), must preserve immutable `id`, `workspaceId`, `ownerId`, and `createdAt`, and cannot be modified by non-admins once `status == 'archived'`.
5. **Query & Size Enforcement**: All `allow list` rules explicitly check `resource.data` against `request.auth.uid` or `isAdmin()` without performing `get()` calls inside list rules. Every string and array enforces strict size and regex bounds matching `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection (User Create)**: `{ uid, email, displayName, assignedRole: "store_manager", preferredPropertyId, createdAt, updatedAt, isSuperUser: true }` -> Denied by `hasOnly`.
2. **Role Self-Escalation (User Create)**: Non-admin sets `assignedRole: "centre_manager"` on registration -> Denied by `isAdmin() || incoming().assignedRole == 'store_manager'`.
3. **Role Privilege Escalation (User Update)**: Non-admin attempts `affectedKeys().hasOnly(['assignedRole', 'updatedAt'])` -> Denied by Tier 2 update allowlist (`['displayName', 'photoURL', 'preferredPropertyId', 'updatedAt']`).
4. **Unverified Email Spoofing**: Request with `request.auth.token.email == 'tshepisokadiaka83@gmail.com'` and `email_verified == false` -> Denied by `request.auth.token.email_verified == true`.
5. **Cross-User PII Read**: Authenticated User B reads `/users/userA` -> Denied by `isOwner(userId) || isAdmin()`.
6. **Blanket User List Scrape**: Authenticated User B runs `list` on `/users` -> Denied (`allow list: if isAdmin()`).
7. **ID Poisoning (1.5KB Junk ID)**: Write to `/workspaces/<1500_chars>` or `/workspaces/ws1/operations/bad$id!` -> Denied by `isValidId()`.
8. **Orphaned Operation Write**: Create `/workspaces/nonexistent_ws/operations/op1` -> Denied by Master Gate `getAfter(/databases/.../workspaces/nonexistent_ws)`.
9. **Owner Spoofing on Workspace Create**: User A sets `ownerId: "userB"` -> Denied by `incoming().ownerId == request.auth.uid`.
10. **Client Timestamp Forgery**: Create or update with backdated `createdAt` or `updatedAt != request.time` -> Denied by strict temporal integrity check.
11. **Terminal State Mutation**: Non-admin attempts to edit an `archived` workspace or operation -> Denied by `existing().status != 'archived'`.
12. **Unbounded Array / Oversized String Exhaustion**: Operation with `tags.size() == 25` or `summary.size() == 20000` -> Denied by `tags.size() <= 6` and `summary.size() <= 500`.
