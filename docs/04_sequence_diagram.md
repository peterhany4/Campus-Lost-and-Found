# Campus Lost & Found (CLF) — Sequence Diagram (`SD-01`)

Diagrams: [04_sequence_diagram.png](../diagrams/04_sequence_diagram.png) | [04_sequence_diagram.zargo](../diagrams/04_sequence_diagram.zargo)

End-to-end interaction diagram (`SD-01: Report Item, Submit Claim, and Admin Review`) covering `UC-05`, `UC-07`, and `UC-08`. Every lifeline maps directly to a class defined in [02_class_diagram.md](02_class_diagram.md), and every method call, parameter list, and return type matches [02_class_diagram.zargo](../diagrams/02_class_diagram.zargo) verbatim.

---

## Lifeline-to-Class Traceability Table

| # | Lifeline Instance | Class ID | Base Class (`02_class_diagram.md`) | Role in `SD-01` |
| :-: | :--- | :---: | :--- | :--- |
| 1 | `student: User` | **C-01** | `User` | Authenticated Student reporting a found item and submitting an ownership claim. |
| 2 | `admin: User` | **C-01** | `User` | Authenticated Admin reviewing a pending ownership claim and issuing a decision. |
| 3 | `controller: LostFoundController` | **C-04** | `LostFoundController` | Coordinates image storage, item creation, claim validation, role authorization, and approve/reject updates. |
| 4 | `storage: ImageStorage` | **C-05** | `ImageStorage` | Validates and persists the optional uploaded photo (`JPEG`/`PNG`/`WebP`, max 5 MB), returning `imageUrl`. |
| 5 | `item: Item` | **C-02** | `Item` | Persists the `ACTIVE` item, verifies claim eligibility (`isClaimableBy`), and marks itself `RECOVERED` on claim approval. |
| 6 | `claim: Claim` | **C-03** | `Claim` | Creates the `PENDING` claim and executes `approve(adminId)` or `reject(adminId)` inside the Admin review flow. |

---

## 22-Message Walkthrough

### Phase 1 — Report Found Item with Optional Photo (`UC-05`)

| # | Sender → Receiver | Type | Message Signature | Description |
| :-: | :--- | :---: | :--- | :--- |
| 1 | `student` → `controller` | Call | `reportItem(userId, title, description, type, category, location, imageFile)` | Student submits the found-item report form with an optional photo. |
| 2 | `controller` → `storage` | Call | `saveImage(imageFile)` | Controller delegates file validation (`JPEG`/`PNG`/`WebP`, `<= 5 MB`) and storage. |
| 3 | `storage` → `controller` | Return | `imageUrl: String` | Storage returns the saved image URL (or `null` when no file is uploaded). |
| 4 | `controller` → `item` | Call | `createItem(title, description, type, category, location, imageUrl)` | Controller creates and persists a new `items` record with `status = 'ACTIVE'`. |
| 5 | `item` → `controller` | Return | `item: Item` | Returns the persisted `Item` entity. |
| 6 | `controller` → `student` | Return | `item: Item` | Sends the created item back to the Student client. |

### Phase 2 — Submit Ownership Claim (`UC-07`)

| # | Sender → Receiver | Type | Message Signature | Description |
| :-: | :--- | :---: | :--- | :--- |
| 7 | `student` → `controller` | Call | `submitClaim(claimantId, itemId, proofDescription)` | Student submits ownership proof on another student's `ACTIVE` `found` item. |
| 8 | `controller` → `item` | Call | `isClaimableBy(claimantId)` | Controller checks item eligibility (`type = 'found'`, `status = 'ACTIVE'`, `userId != claimantId`). |
| 9 | `item` → `controller` | Return | `true: boolean` | Confirms the item can receive a claim from this student. |
| 10 | `controller` → `claim` | Call | `submitClaim(itemId, claimantId, proofDescription)` | Controller inserts a new `claims` record with `status = 'PENDING'`. |
| 11 | `claim` → `controller` | Return | `claim: Claim` | Returns the newly created `PENDING` `Claim`. |
| 12 | `controller` → `student` | Return | `claim: Claim` | Confirms claim submission back to the Student client. |

### Phase 3 — Admin Reviews Claim (`UC-08`)

| # | Sender → Receiver | Type | Message Signature | Description |
| :-: | :--- | :---: | :--- | :--- |
| 13 | `admin` → `controller` | Call | `reviewClaim(adminId, claimId, decision)` | Admin submits an `APPROVED` or `REJECTED` decision for a `PENDING` claim. |
| 14 | `controller` → `admin` | Call | `isAdmin()` | Controller verifies that the caller holds `role = 'admin'`. |
| 15 | `admin` → `controller` | Return | `true: boolean` | Confirms Admin authorization. |
| 16 | `controller` → `claim` | Call *(alt)* | `[decision == "APPROVED"] approve(adminId)` | **Approved branch:** updates `claims.status` to `'APPROVED'`. |
| 17 | `claim` → `controller` | Return *(alt)* | `claim: Claim` | Returns the approved `Claim` entity. |
| 18 | `controller` → `item` | Call *(alt)* | `markRecovered()` | Updates the associated item's `items.status` to `'RECOVERED'` (same DB transaction, no triggers). |
| 19 | `item` → `controller` | Return *(alt)* | `void` | Confirms item status update completed. |
| 20 | `controller` → `claim` | Call *(alt)* | `[decision == "REJECTED"] reject(adminId)` | **Rejected branch:** updates `claims.status` to `'REJECTED'` while leaving the item `ACTIVE`. |
| 21 | `claim` → `controller` | Return *(alt)* | `claim: Claim` | Returns the rejected `Claim` entity. |
| 22 | `controller` → `admin` | Return | `claim: Claim` | Sends the final processed `Claim` back to the Admin client. |
