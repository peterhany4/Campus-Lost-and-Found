# Campus Lost & Found (CLF) — Use Case Descriptions

## System Overview

1. **Application:** Campus Lost & Found (CLF), a simplified PERN-stack web application (PostgreSQL, Express, React, Node.js).
2. **Purpose:** Enable campus members to report lost/found items, browse listings, and verify ownership claims cleanly.
3. **Actors (3):** `Guest` (unauthenticated visitor), `Student` (authenticated campus user), and `Admin` (authenticated claim reviewer).
4. **Database Schema (3 tables, no triggers):**
5. `users` (`id`, `name`, `email`, `password_hash`, `role` [`student` | `admin`], `created_at`).
6. `items` (`id`, `title`, `description`, `type` [`lost` | `found`], `category` [`Electronics`, `IDs & Cards`, `Keys`, `Bags`, `Books`, `Other`], `location`, `image_url` [nullable], `status` [`ACTIVE` | `RECOVERED`], `user_id` FK -> `users.id`, `created_at`).
7. `claims` (`id`, `item_id` FK -> `items.id`, `claimant_id` FK -> `users.id`, `proof_description`, `status` [`PENDING` | `APPROVED` | `REJECTED`], `created_at`).
8. **Authentication:** JWT-based login (`UC-04`) with client-side logout (token discarded in browser); role enforced on protected API routes.
9. **File Uploads:** Optional single image upload per item (`JPEG`, `PNG`, or `WebP`, max `5 MB`), stored and referenced via `items.image_url`.
10. **Functional Scope (8 Use Cases):** `UC-01` through `UC-08`, depicted in [01_use_case_diagram.png](../diagrams/01_use_case_diagram.png) and [01_use_case_diagram.zargo](../diagrams/01_use_case_diagram.zargo).

---

## UC-01: Register Account

| Field | Description |
| :--- | :--- |
| **Use Case Number** | UC-01 |
| **Use Case Name** | Register Account |
| **Actors** | Guest |
| **Overview** | Allows an unauthenticated campus visitor to create a new Student account so they can log in, report items, and submit ownership claims. |
| **Related use cases** | UC-04: Log In |
| **Event(Stimulus)** | Guest selects the **Register** option from the navigation bar or login page. |

| User Action | System Action |
| :--- | :--- |
| 1- Guest navigates to the registration page. | 2- System displays the registration form (`name`, `email`, `password`). |
| 3- Guest enters full name, email address, and password, then submits the form. | 4- System validates that all required fields are present, email format is valid, and password meets minimum length rules. |
| | 5- System checks the `users` table to ensure the email address is not already registered. |
| | 6- System hashes the password (`password_hash`), inserts a new row into `users` with `role = 'student'` and `created_at`, and returns a success confirmation. |
| 7- Guest proceeds to log in with the newly created account. | 8- System redirects the Guest to the Login page (or confirms account creation with a link to Log In). |

| Field | Description |
| :--- | :--- |
| **Exceptions** | **E1 — Missing or invalid fields:** System returns a validation error highlighting invalid or empty fields and keeps the user on the form.<br>**E2 — Duplicate email:** If `email` already exists in `users`, system rejects registration with a conflict message (`409`).<br>**E3 — Server/database error:** System displays a generic error message without creating a partial record. |
| **Comments** | Self-registration always assigns `role = 'student'`. Admin accounts cannot be created via public registration and are provisioned separately (e.g., seeded directly in `users`). |

---

## UC-02: Browse & Filter Items

| Field | Description |
| :--- | :--- |
| **Use Case Number** | UC-02 |
| **Use Case Name** | Browse & Filter Items |
| **Actors** | Guest, Student, Admin |
| **Overview** | Allows any user to browse campus lost and found item listings and narrow results by keyword, type, category, and status. |
| **Related use cases** | UC-03: View Item Details |
| **Event(Stimulus)** | User opens the home/listings page or changes any search or filter control. |

| User Action | System Action |
| :--- | :--- |
| 1- User opens the Browse Items page. | 2- System queries the `items` table ordered by newest first (`created_at DESC`) and renders the item list along with search and filter controls. |
| 3- User optionally enters a keyword and/or selects filters for `type` (`lost` / `found`), `category` (`Electronics`, `IDs & Cards`, `Keys`, `Bags`, `Books`, `Other`), and `status` (`ACTIVE` / `RECOVERED`). | 4- System sends the query parameters to the backend API and filters matching records from `items`. |
| | 5- System updates the displayed grid/list with matching item cards (thumbnail if `image_url` is set, title, type badge, category, location, status, and date). |
| 6- User optionally selects **Clear Filters** to reset criteria. | 7- System resets all filters and reloads the unfiltered item list. |

| Field | Description |
| :--- | :--- |
| **Exceptions** | **E1 — No matching items:** System displays an empty-state message (e.g., "No items match your filters") with an option to clear filters.<br>**E2 — Network/database error:** System displays an error banner allowing the user to retry loading listings. |
| **Comments** | Publicly accessible endpoint (no authentication required). Keyword search matches against item `title`, `description`, and `location`. |

---

## UC-03: View Item Details

| Field | Description |
| :--- | :--- |
| **Use Case Number** | UC-03 |
| **Use Case Name** | View Item Details |
| **Actors** | Guest, Student, Admin |
| **Overview** | Displays complete details for a single lost or found item, including its full description, uploaded photo (if present), location, category, and current status. |
| **Related use cases** | UC-02: Browse & Filter Items; UC-06: Manage Own Items; UC-07: Submit Ownership Claim *(included by `UC-07` via `«include»`)* |
| **Event(Stimulus)** | User clicks an item card from the listings page or navigates directly to an item's URL. |

| User Action | System Action |
| :--- | :--- |
| 1- User selects an item from the Browse Items list (or opens `/items/:id`). | 2- System fetches the item record from `items` by `id` (joined with reporter display `name` from `users` as needed). |
| | 3- System renders the item details page showing `title`, `description`, `type`, `category`, `location`, `status` (`ACTIVE` or `RECOVERED`), `created_at`, and the uploaded image if `image_url` is non-null. |
| | 4- System conditionally shows context-appropriate action buttons: Edit/Mark Recovered/Delete for the item's owner (Student), or Submit Ownership Claim for another Student when `type = 'found'` and `status = 'ACTIVE'`. |

| Field | Description |
| :--- | :--- |
| **Exceptions** | **E1 — Item not found:** If `id` does not exist or is invalid, system returns `404` and displays a "Listing not found" page with a link back to Browse Items.<br>**E2 — Image failed to load:** If `image_url` cannot be loaded, system displays a clean placeholder box without hiding the text details.<br>**E3 — Server/database error:** System displays an error message with a retry option. |
| **Comments** | Publicly accessible view; sensitive account fields such as reporter `email` and `password_hash` are never exposed on this page. |

---

## UC-04: Log In

| Field | Description |
| :--- | :--- |
| **Use Case Number** | UC-04 |
| **Use Case Name** | Log In |
| **Actors** | Student, Admin |
| **Overview** | Authenticates an existing Student or Admin using email and password and issues a signed JWT for accessing protected features. Logging out is handled client-side by discarding the JWT. |
| **Related use cases** | UC-01: Register Account; UC-05: Report Lost/Found Item; UC-06: Manage Own Items; UC-07: Submit Ownership Claim; UC-08: Review Ownership Claims |
| **Event(Stimulus)** | User navigates to the Login page and submits credentials. |

| User Action | System Action |
| :--- | :--- |
| 1- User navigates to the Login page. | 2- System displays the login form (`email`, `password`). |
| 3- User enters email and password and clicks **Log In**. | 4- System validates that both `email` and `password` are provided. |
| | 5- System looks up the user by `email` in `users` and verifies the password against the stored `password_hash`. |
| | 6- System signs and returns a JWT containing the user's `id`, `name`, and `role` (`student` or `admin`). |
| | 7- Client stores the JWT, updates navigation state to reflect the authenticated user's role, and redirects to the main view (or Admin Claims queue for Admins). |

| Field | Description |
| :--- | :--- |
| **Exceptions** | **E1 — Missing fields:** System prompts the user to enter both email and password.<br>**E2 — Invalid credentials:** If the email does not exist or password does not match, system returns `401` with a generic message ("Invalid email or password") without revealing which field failed.<br>**E3 — Server/database error:** System displays a generic error message and does not issue a token. |
| **Comments** | Logout is strictly client-side (no token revocation table or server session state): clicking **Log Out** removes the stored JWT in the browser and returns the user to `Guest` view. |

---

## UC-05: Report Lost/Found Item

| Field | Description |
| :--- | :--- |
| **Use Case Number** | UC-05 |
| **Use Case Name** | Report Lost/Found Item |
| **Actors** | Student |
| **Overview** | Allows an authenticated Student to publish a new lost or found item listing with an `ACTIVE` status and optionally attach one uploaded photo (JPEG, PNG, or WebP, max 5 MB). |
| **Related use cases** | UC-04: Log In; UC-03: View Item Details; UC-06: Manage Own Items; `Upload Item Photo` *(optional extension via `«extend»`)* |
| **Event(Stimulus)** | Authenticated Student clicks **Report Item**. |

| User Action | System Action |
| :--- | :--- |
| 1- Student opens the Report Item page. | 2- System verifies the valid Student JWT and displays the item submission form (`title`, `description`, `type`, `category`, `location`, optional `image` file picker). |
| 3- Student fills in item details, chooses `type` (`lost` or `found`) and `category` (`Electronics`, `IDs & Cards`, `Keys`, `Bags`, `Books`, or `Other`), and optionally selects 1 image file. | 4- Client performs basic required-field and file-type/size checks before submitting as `multipart/form-data`. |
| 5- Student clicks **Submit Report**. | 6- Server authenticates the JWT, validates all required fields and allowed enum values (`type`, `category`), and validates the uploaded file if provided (`JPEG`/`PNG`/`WebP`, size `<= 5 MB`). |
| | 7- If an image is included, server saves the image file and stores its accessible path/URL as `image_url`; otherwise sets `image_url = NULL`. |
| | 8- System inserts the new record into `items` with `status = 'ACTIVE'`, `user_id = current user id`, and `created_at`, then redirects the Student to the newly created Item Details page (`UC-03`). |

| Field | Description |
| :--- | :--- |
| **Exceptions** | **E1 — Unauthenticated request:** Missing or expired JWT returns `401` and prompts the user to log in.<br>**E2 — Invalid form fields:** Missing required fields or invalid `type`/`category` values return `400` with field-level validation messages.<br>**E3 — Invalid image file:** Unsupported MIME type/extension (not JPEG/PNG/WebP) or file larger than `5 MB` returns `400` and rejects the upload without creating the item.<br>**E4 — Storage/database error:** System aborts the insert, cleans up any partially saved file if applicable, and returns an error message. |
| **Comments** | Only 1 optional image file is allowed per item; uploading a photo is modeled in [01_use_case_diagram.png](../diagrams/01_use_case_diagram.png) as the optional `Upload Item Photo` use case extending `UC-05` (`«extend»`). No image cropping, gallery, or external cloud storage is required for the core scope. |

---

## UC-06: Manage Own Items

| Field | Description |
| :--- | :--- |
| **Use Case Number** | UC-06 |
| **Use Case Name** | Manage Own Items |
| **Actors** | Student |
| **Overview** | Allows an authenticated Student to view, edit details of, mark as `RECOVERED`, or delete only the items they originally reported (`items.user_id = current user id`). |
| **Related use cases** | UC-04: Log In; UC-03: View Item Details; UC-05: Report Lost/Found Item |
| **Event(Stimulus)** | Student opens **My Items** (or clicks an owner action button on their own Item Details page). |

| User Action | System Action |
| :--- | :--- |
| 1- Student opens the **My Items** dashboard. | 2- System verifies the Student's JWT, queries `items` where `user_id = current user id`, and lists the Student's reported items with **Edit**, **Mark as Recovered**, and **Delete** controls. |
| 3a- **Edit flow:** Student clicks **Edit**, modifies `title`, `description`, `type`, `category`, `location`, and/or optional photo, and saves changes. | 4a- System verifies ownership (`item.user_id === current user id`), validates updated fields (and any replacement image: JPEG/PNG/WebP, max 5 MB), updates the `items` row, and refreshes the view. |
| 3b- **Mark as Recovered flow:** Student clicks **Mark as Recovered** on an `ACTIVE` item and confirms. | 4b- System verifies ownership and updates `items.status = 'RECOVERED'` for that item, refreshing its badge in the UI. |
| 3c- **Delete flow:** Student clicks **Delete** on an item and confirms the prompt. | 4c- System verifies ownership, deletes the item row from `items` (handling related `claims` per foreign-key configuration), and removes the item from the list. |

| Field | Description |
| :--- | :--- |
| **Exceptions** | **E1 — Unauthenticated request:** Missing or expired JWT returns `401` and redirects to Login.<br>**E2 — Unauthorized (not owner):** Attempt to edit, recover, or delete an item belonging to another user returns `403 Forbidden`.<br>**E3 — Item not found:** Target `item_id` does not exist; system returns `404`.<br>**E4 — Validation error:** Invalid updated fields or invalid replacement photo returns `400` without overwriting existing data. |
| **Comments** | Ownership check is always enforced server-side using the `user_id` derived from the verified JWT—never from a client-supplied user ID. |

---

## UC-07: Submit Ownership Claim

| Field | Description |
| :--- | :--- |
| **Use Case Number** | UC-07 |
| **Use Case Name** | Submit Ownership Claim |
| **Actors** | Student |
| **Overview** | Allows an authenticated Student to submit written proof of ownership on another Student's `ACTIVE` `found` item so an Admin can verify and approve or reject the claim. |
| **Related use cases** | UC-04: Log In; UC-03: View Item Details *(`«include»` — always viewed before submitting a claim)*; UC-08: Review Ownership Claims |
| **Event(Stimulus)** | Student clicks **Claim This Item** on another Student's `ACTIVE` `found` item details page. |

| User Action | System Action |
| :--- | :--- |
| 1- Student clicks **Claim This Item** on an eligible item (`type = 'found'`, `status = 'ACTIVE'`, `user_id != current user id`). | 2- System verifies the Student's JWT and displays the ownership claim form containing a `proof_description` text area. |
| 3- Student enters identifying proof details (e.g., serial number, stickers, contents, unique marks) and clicks **Submit Claim**. | 4- System validates the JWT, ensures `proof_description` is non-empty, and verifies that the item exists, has `type = 'found'`, has `status = 'ACTIVE'`, and does not belong to the claimant. |
| | 5- System inserts a new row into `claims` with `item_id`, `claimant_id = current user id`, `proof_description`, `status = 'PENDING'`, and `created_at`. |
| | 6- System displays a confirmation stating the claim has been submitted and is pending Admin review. |

| Field | Description |
| :--- | :--- |
| **Exceptions** | **E1 — Unauthenticated request:** Missing or expired JWT returns `401` and prompts the user to log in.<br>**E2 — Self-claim rejected:** If `item.user_id === current user id`, system returns `400`/`403` ("You cannot claim an item you reported").<br>**E3 — Ineligible item:** If the item is `lost` or already `RECOVERED`, system returns `400` and blocks claim submission.<br>**E4 — Empty proof description:** System returns `400` requesting identifying details.<br>**E5 — Duplicate pending claim:** If the same claimant already has a `PENDING` claim on the same item, system rejects the duplicate with `409`. |
| **Comments** | Claims apply strictly to `found` items that are still `ACTIVE`. The submitted claim starts in `PENDING` status until reviewed in `UC-08`. |

---

## UC-08: Review Ownership Claims

| Field | Description |
| :--- | :--- |
| **Use Case Number** | UC-08 |
| **Use Case Name** | Review Ownership Claims |
| **Actors** | Admin |
| **Overview** | Allows an authenticated Admin to inspect all `PENDING` ownership claims alongside item details and either **Approve** (marking the associated item as `RECOVERED`) or **Reject** each claim. |
| **Related use cases** | UC-04: Log In; UC-07: Submit Ownership Claim; UC-03: View Item Details |
| **Event(Stimulus)** | Admin opens the **Pending Claims** review dashboard. |

| User Action | System Action |
| :--- | :--- |
| 1- Admin navigates to the **Claims Review** page. | 2- System verifies the JWT and confirms `role === 'admin'`. |
| | 3- System queries `claims` where `status = 'PENDING'` joined with `items` (title, category, location, photo, status) and `users` (claimant name/email), and displays the pending queue. |
| 4- Admin reviews a claim's `proof_description` against the reported item details. | 5- System displays clear **Approve** and **Reject** action buttons for the selected claim. |
| 6a- **Approve flow:** Admin clicks **Approve** and confirms. | 7a- Within a database transaction, system sets `claims.status = 'APPROVED'` for the selected claim and updates the associated item's `items.status = 'RECOVERED'`. |
| 6b- **Reject flow:** Admin clicks **Reject** and confirms. | 7b- System updates `claims.status = 'REJECTED'` for the selected claim while leaving `items.status` unchanged (`ACTIVE`). |
| | 8- System removes the processed claim from the `PENDING` queue and displays a confirmation toast/banner. |

| Field | Description |
| :--- | :--- |
| **Exceptions** | **E1 — Unauthenticated request:** Missing or expired JWT returns `401` and redirects to Login.<br>**E2 — Non-admin access:** A `student` JWT attempting to view or decide claims receives `403 Forbidden`.<br>**E3 — Claim already processed / not found:** If the claim does not exist or is no longer `PENDING`, system returns `404`/`409` and refreshes the queue.<br>**E4 — Transaction/database error:** System rolls back the transaction on approval failure so `claims.status` and `items.status` remain consistent. |
| **Comments** | Implemented purely in application/API transaction logic—no PostgreSQL triggers are used. No extra notes field or multi-step escalation workflow is required in the simplified scope. |
