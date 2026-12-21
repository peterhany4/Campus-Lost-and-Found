const express = require("express");
const pool = require("../db");
const { authenticate, requireAdmin } = require("../middleware/auth");

const router = express.Router();

// UC-07: Submit Ownership Claim (student only on another student's ACTIVE found item)
router.post("/", authenticate, async (req, res, next) => {
  try {
    const itemId = Number(req.body.item_id);
    const proofDescription = String(req.body.proof_description || "").trim();

    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ error: "Valid item_id is required" });
    }
    if (!proofDescription) {
      return res.status(400).json({ error: "Please provide proof of ownership details" });
    }

    const itemRes = await pool.query("SELECT * FROM items WHERE id = $1", [itemId]);
    const item = itemRes.rows[0];
    if (!item) {
      return res.status(404).json({ error: "Item not found" });
    }
    if (item.type !== "found") {
      return res.status(400).json({ error: "Ownership claims can only be submitted on found items" });
    }
    if (item.status !== "ACTIVE") {
      return res.status(400).json({ error: "This item is already marked as RECOVERED" });
    }
    if (item.user_id === req.user.id) {
      return res.status(400).json({ error: "You cannot submit a claim on an item you reported" });
    }

    const dupRes = await pool.query(
      `SELECT id FROM claims
       WHERE item_id = $1 AND claimant_id = $2 AND status = 'PENDING'`,
      [itemId, req.user.id]
    );
    if (dupRes.rows.length > 0) {
      return res.status(409).json({ error: "You already have a pending claim for this item" });
    }

    const { rows } = await pool.query(
      `INSERT INTO claims (item_id, claimant_id, proof_description, status)
       VALUES ($1, $2, $3, 'PENDING')
       RETURNING *`,
      [itemId, req.user.id, proofDescription]
    );

    return res.status(201).json(rows[0]);
  } catch (err) {
    return next(err);
  }
});

// Student views their own submitted claims (reveals reporter email when APPROVED)
router.get("/my", authenticate, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT c.*,
              i.title AS item_title,
              i.category AS item_category,
              i.location AS item_location,
              i.image_url AS item_image_url,
              i.status AS item_status,
              u.name AS reporter_name,
              CASE WHEN c.status = 'APPROVED' THEN u.email ELSE NULL END AS reporter_email
       FROM claims c
       JOIN items i ON i.id = c.item_id
       JOIN users u ON u.id = i.user_id
       WHERE c.claimant_id = $1
       ORDER BY c.created_at DESC, c.id DESC`,
      [req.user.id]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

// UC-08: Admin lists all claims (optional ?status=PENDING|APPROVED|REJECTED)
router.get("/", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const statusFilter = req.query.status ? String(req.query.status).toUpperCase() : null;
    const allowed = ["PENDING", "APPROVED", "REJECTED"];
    const params = [];
    let where = "";

    if (statusFilter && allowed.includes(statusFilter)) {
      params.push(statusFilter);
      where = `WHERE c.status = $1`;
    }

    const { rows } = await pool.query(
      `SELECT c.*,
              i.title AS item_title,
              i.category AS item_category,
              i.location AS item_location,
              i.image_url AS item_image_url,
              i.status AS item_status,
              claimant.name AS claimant_name,
              claimant.email AS claimant_email,
              reporter.name AS reporter_name
       FROM claims c
       JOIN items i ON i.id = c.item_id
       JOIN users claimant ON claimant.id = c.claimant_id
       JOIN users reporter ON reporter.id = i.user_id
       ${where}
       ORDER BY c.created_at DESC, c.id DESC`,
      params
    );

    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

// UC-08: Admin Approves or Rejects a claim (simple BEGIN / COMMIT transaction on APPROVE)
router.patch("/:id", authenticate, requireAdmin, async (req, res, next) => {
  const claimId = Number(req.params.id);
  const decision = String(req.body.decision || "").trim().toUpperCase();

  if (!Number.isInteger(claimId) || claimId <= 0) {
    return res.status(400).json({ error: "Invalid claim ID" });
  }
  if (decision !== "APPROVED" && decision !== "REJECTED") {
    return res.status(400).json({ error: "Decision must be 'APPROVED' or 'REJECTED'" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const claimRes = await client.query("SELECT * FROM claims WHERE id = $1", [claimId]);
    const claim = claimRes.rows[0];
    if (!claim) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Claim not found" });
    }
    if (claim.status !== "PENDING") {
      await client.query("ROLLBACK");
      return res.status(409).json({ error: `Claim is already ${claim.status}` });
    }

    const updatedClaimRes = await client.query(
      "UPDATE claims SET status = $1 WHERE id = $2 RETURNING *",
      [decision, claimId]
    );

    // On APPROVED, mark the associated item RECOVERED inside the same transaction
    if (decision === "APPROVED") {
      await client.query(
        "UPDATE items SET status = 'RECOVERED' WHERE id = $1",
        [claim.item_id]
      );
    }

    await client.query("COMMIT");
    return res.json(updatedClaimRes.rows[0]);
  } catch (err) {
    await client.query("ROLLBACK");
    return next(err);
  } finally {
    client.release();
  }
});

module.exports = router;
