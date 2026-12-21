# Campus Lost & Found (CLF) — Class Diagram Documentation

Diagrams: [02_class_diagram.png](../diagrams/02_class_diagram.png) | [02_class_diagram.zargo](../diagrams/02_class_diagram.zargo)

Aligned 1:1 with the 8 use cases in [01_use_cases.md](01_use_cases.md) and the 3-table PostgreSQL schema (`users`, `items`, `claims`, no triggers).

---

## Class Description Table

| Class ID | Class Name | Description |
| :--- | :--- | :--- |
| **C-01** | `User` | Core domain entity mapped 1:1 to the `users` table (`id`, `name`, `email`, `password_hash`, `role`, `created_at`). Represents both `Student` (`role = 'student'`) and `Admin` (`role = 'admin'`) accounts, supporting registration (`UC-01`), login credential verification (`UC-04`), and role checking via `isAdmin()`. |
| **C-02** | `Item` | Core domain entity mapped 1:1 to the `items` table (`id`, `title`, `description`, `type`, `category`, `location`, `image_url`, `status`, `user_id`, `created_at`). Represents a lost or found campus listing (`ACTIVE` or `RECOVERED`) with an optional photo URL, supporting creation (`UC-05`), editing/recovery/deletion (`UC-06`), and claim eligibility checks (`isClaimableBy`) for `UC-07`. |
| **C-03** | `Claim` | Core domain entity mapped 1:1 to the `claims` table (`id`, `item_id`, `claimant_id`, `proof_description`, `status`, `created_at`). Tracks a student's ownership claim (`PENDING`, `APPROVED`, or `REJECTED`) submitted against another student's `ACTIVE` `found` item (`UC-07`), and supports Admin approval/rejection decisions (`UC-08`). |
| **C-04** | `LostFoundController` | Central application controller coordinating all 8 use cases (`UC-01`–`UC-08`). Manages JWT signing/verification via `jwtSecret`, exposes handlers for registration, login, browsing/filtering items, viewing item details, reporting items with optional photo upload, submitting ownership claims, and reviewing claims inside a database transaction (marking the associated item `RECOVERED` on approval). |
| **C-05** | `ImageStorage` | Utility service encapsulating local file storage for optional item photos (`JPEG`, `PNG`, or `WebP`, up to `maxFileSizeMB = 5` MB inside `uploadDir`). Validates and persists uploaded files via `saveImage(file)` returning the stored `image_url`, and cleans up removed/replaced files via `deleteImage(imageUrl)` (`UC-05`, `UC-06`). |

---

## Relationships & Multiplicities Summary

| Source Class | Multiplicity | Relationship Type | Relationship Name | Multiplicity | Target Class | Purpose |
| :--- | :---: | :--- | :--- | :---: | :--- | :--- |
| `User` | `1` | Association | **reports** | `0..*` | `Item` | A user may report zero or more lost/found items (`items.user_id` -> `users.id`). |
| `User` | `1` | Association | **submits** | `0..*` | `Claim` | A user may submit zero or more ownership claims (`claims.claimant_id` -> `users.id`). |
| `Item` | `1` | Composition (`◆—`) | **receives** | `0..*` | `Claim` | An item may receive zero or more claims (`claims.item_id` -> `items.id`); deleting an item deletes its claims. |
| `LostFoundController` | `1` | Association | **stores photos via** | `1` | `ImageStorage` | Controller delegates optional photo validation, storage, and deletion to a single storage service. |
| `LostFoundController` | `1` | Association | **authenticates** | `0..*` | `User` | Controller registers, authenticates, and authorizes user accounts using JWTs. |
| `LostFoundController` | `1` | Association | **manages** | `0..*` | `Item` | Controller handles listing queries, item details, creation, updates, recovery, and deletion. |
| `LostFoundController` | `1` | Association | **processes** | `0..*` | `Claim` | Controller validates claim submissions and executes Admin approve/reject decisions transactionally. |
