# Campus Lost & Found (CLF) — Activity Diagram Walkthrough

Diagrams: [03_activity_diagram.png](../diagrams/03_activity_diagram.png) | [03_activity_diagram.zargo](../diagrams/03_activity_diagram.zargo)

Illustrates the simplified end-to-end Campus Lost & Found lifecycle—from logging in and reporting an item with an optional photo, through claim submission and Admin review—across **3 vertical swimlanes** with zero line crossings.

---

## Swimlanes

| Swimlane | Responsibility |
| :--- | :--- |
| **`Student`** | Initiates the flow by logging in, reporting a found item (with optional photo upload), browsing the catalog, and submitting an ownership claim. |
| **`System`** | Verifies credentials and issues JWTs, validates optional image uploads (`JPEG`/`PNG`/`WebP`, `<= 5 MB`), persists `ACTIVE` items, checks claim eligibility, creates `PENDING` claims, applies Admin decisions, and merges all outcomes into the final node. |
| **`Admin`** | Inspects submitted `PENDING` claims together with proof descriptions and decides whether to **Approve** or **Reject** each claim. |

---

## Step-by-Step Flow

1. **Initial Node (`Student`)** — Starts the end-to-end workflow.
2. **Log In to CLF Account (`Student`)** → **Verify Credentials & Issue JWT (`System`)** — Authenticates the student against `users.password_hash` and issues a signed JWT.
3. **Report Found Item & Upload Optional Photo (`Student`)** → **Validate Photo (JPEG/PNG/WebP, <= 5 MB) & Save ACTIVE Item (`System`)** — Validates item fields and any attached photo via `ImageStorage`, stores `image_url` if provided, and inserts the item into `items` with `status = 'ACTIVE'`.
4. **Browse Catalog & Submit Ownership Claim (`Student`)** → **Check Item Claimable (found, ACTIVE, not owner) (`System`)** — Student selects an eligible item and submits `proof_description`; system checks that the target item is `type = 'found'`, `status = 'ACTIVE'`, and not owned by the claimant (and no duplicate `PENDING` claim exists).
5. **Decision Point 1 — `Claim Valid?` (`System`)**
   - **`[Invalid]`** → **Show Error & Reject Claim Request (`System`)** → transitions straight down to the **Merge Diamond**.
   - **`[Valid]`** → **Create PENDING Claim (`System`)** → inserts a new row into `claims` (`status = 'PENDING'`) and hands off to **`Admin`**.
6. **Inspect Claim & Proof Description (`Admin`)** → **Decision Point 2 — `Decision` (`Admin`)**
   - **`[Approve]`** → **Set Claim APPROVED & Mark Item RECOVERED (`System`)** — Updates `claims.status = 'APPROVED'` and `items.status = 'RECOVERED'` within a single database transaction (no triggers), then enters the **Merge Diamond**.
   - **`[Reject]`** → **Set Claim REJECTED & Keep Item ACTIVE (`System`)** — Updates `claims.status = 'REJECTED'` while keeping `items.status = 'ACTIVE'`, then enters the **Merge Diamond**.
7. **Merge Diamond (`System`)** → **Activity Final Node (`System`)** — All three completion paths (`[Invalid]`, `[Approve]`, `[Reject]`) converge cleanly into the merge diamond and terminate at the bullseye final node.

---

## Decision Points Summary

| Decision Diamond | Swimlane | Guard Condition | Resulting Action |
| :--- | :--- | :--- | :--- |
| **Claim Valid?** | `System` | `[Invalid]` | Displays error message, blocks claim creation, and terminates via Merge Diamond. |
| **Claim Valid?** | `System` | `[Valid]` | Inserts `PENDING` claim in `claims` and routes to `Admin` for review. |
| **Decision** | `Admin` | `[Approve]` | Marks claim `APPROVED` and transitions item status to `RECOVERED` (transactional). |
| **Decision** | `Admin` | `[Reject]` | Marks claim `REJECTED` and leaves the item `ACTIVE` for other valid claimants. |

---

## Traceability to Use Cases

| Activity Step(s) | Mapped Use Case |
| :--- | :--- |
| Log In → Verify Credentials & Issue JWT | [UC-04: Log In](01_use_cases.md#uc-04-log-in) |
| Report Found Item → Validate Photo & Save `ACTIVE` Item | [UC-05: Report Lost/Found Item](01_use_cases.md#uc-05-report-lostfound-item) |
| Browse Catalog (prior to selecting an item to claim) | [UC-02: Browse & Filter Items](01_use_cases.md#uc-02-browse--filter-items) |
| Submit Ownership Claim → Check Claimable → `Claim Valid?` → Create `PENDING` Claim | [UC-07: Submit Ownership Claim](01_use_cases.md#uc-07-submit-ownership-claim) |
| Inspect Claim & Proof → `Decision` → Approve/Reject | [UC-08: Review Ownership Claims](01_use_cases.md#uc-08-review-ownership-claims) |

*Note: Public registration (`UC-01`), viewing individual item details (`UC-03`), and owner item management (`UC-06`) are intentionally omitted from this single end-to-end claim lifecycle diagram to keep the flow focused and readable.*
