const express = require("express");
const pool = require("../db");
const { authenticate, optionalAuth } = require("../middleware/auth");
const { upload, deleteImage } = require("../middleware/upload");

const router = express.Router();

const VALID_TYPES = ["lost", "found"];
const VALID_STATUSES = ["ACTIVE", "RECOVERED"];
const VALID_CATEGORIES = [
  "Electronics",
  "IDs & Cards",
  "Keys",
  "Bags",
  "Books",
  "Other",
];

// UC-02: Browse & Filter Items (public)
router.get("/", async (req, res, next) => {
  try {
    const { q, type, category, status } = req.query;
    const conditions = [];
    const params = [];

    if (q && String(q).trim()) {
      params.push(`%${String(q).trim()}%`);
      conditions.push(
        `(i.title ILIKE $${params.length} OR i.description ILIKE $${params.length} OR i.location ILIKE $${params.length})`
      );
    }
    if (type && VALID_TYPES.includes(type)) {
      params.push(type);
      conditions.push(`i.type = $${params.length}`);
    }
    if (category && VALID_CATEGORIES.includes(category)) {
      params.push(category);
      conditions.push(`i.category = $${params.length}`);
    }
    if (status && VALID_STATUSES.includes(status)) {
      params.push(status);
      conditions.push(`i.status = $${params.length}`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const { rows } = await pool.query(
      `SELECT i.*, u.name AS reporter_name
       FROM items i
       JOIN users u ON u.id = i.user_id
       ${where}
       ORDER BY i.created_at DESC, i.id DESC`,
      params
    );

    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

// UC-06: Student's own reported items
router.get("/mine", authenticate, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT i.*, u.name AS reporter_name
       FROM items i
       JOIN users u ON u.id = i.user_id
       WHERE i.user_id = $1
       ORDER BY i.created_at DESC, i.id DESC`,
      [req.user.id]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

// UC-03: View Item Details (public; reporter email revealed only to owner, admin, or approved claimant)
router.get("/:id", optionalAuth, async (req, res, next) => {
  try {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ error: "Invalid item ID" });
    }

    const { rows } = await pool.query(
      `SELECT i.*, u.name AS reporter_name, u.email AS reporter_email
       FROM items i
       JOIN users u ON u.id = i.user_id
       WHERE i.id = $1`,
      [itemId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: "Item not found" });
    }

    const item = rows[0];
    let canSeeEmail = false;

    if (req.user) {
      if (req.user.id === item.user_id || req.user.role === "admin") {
        canSeeEmail = true;
      } else {
        const claimRes = await pool.query(
          `SELECT id FROM claims
           WHERE item_id = $1 AND claimant_id = $2 AND status = 'APPROVED'
           LIMIT 1`,
          [itemId, req.user.id]
        );
        canSeeEmail = claimRes.rows.length > 0;
      }
    }

    if (!canSeeEmail) {
      delete item.reporter_email;
    }

    return res.json(item);
  } catch (err) {
    return next(err);
  }
});

// UC-05: Report Lost/Found Item (with 1 optional uploaded photo)
router.post("/", authenticate, upload.single("image"), async (req, res, next) => {
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
  try {
    const title = String(req.body.title || "").trim();
    const description = String(req.body.description || "").trim();
    const type = String(req.body.type || "").trim().toLowerCase();
    const category = String(req.body.category || "").trim();
    const location = String(req.body.location || "").trim();

    if (!title || !description || !type || !category || !location) {
      deleteImage(imageUrl);
      return res.status(400).json({ error: "All item fields except photo are required" });
    }
    if (!VALID_TYPES.includes(type)) {
      deleteImage(imageUrl);
      return res.status(400).json({ error: "Type must be 'lost' or 'found'" });
    }
    if (!VALID_CATEGORIES.includes(category)) {
      deleteImage(imageUrl);
      return res.status(400).json({ error: "Invalid category selected" });
    }

    const { rows } = await pool.query(
      `INSERT INTO items (title, description, type, category, location, image_url, status, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE', $7)
       RETURNING *`,
      [title, description, type, category, location, imageUrl, req.user.id]
    );

    return res.status(201).json(rows[0]);
  } catch (err) {
    deleteImage(imageUrl);
    return next(err);
  }
});

// UC-06: Update Own Item (details or mark ACTIVE / RECOVERED)
router.patch("/:id", authenticate, async (req, res, next) => {
  try {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ error: "Invalid item ID" });
    }

    const existingRes = await pool.query("SELECT * FROM items WHERE id = $1", [itemId]);
    const existing = existingRes.rows[0];
    if (!existing) {
      return res.status(404).json({ error: "Item not found" });
    }
    if (existing.user_id !== req.user.id) {
      return res.status(403).json({ error: "You can only edit your own items" });
    }

    const title = req.body.title !== undefined ? String(req.body.title).trim() : existing.title;
    const description = req.body.description !== undefined ? String(req.body.description).trim() : existing.description;
    const location = req.body.location !== undefined ? String(req.body.location).trim() : existing.location;
    const category = req.body.category !== undefined ? String(req.body.category).trim() : existing.category;
    const status = req.body.status !== undefined ? String(req.body.status).trim().toUpperCase() : existing.status;

    if (!title || !description || !location) {
      return res.status(400).json({ error: "Title, description, and location cannot be empty" });
    }
    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: "Invalid category selected" });
    }
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: "Status must be ACTIVE or RECOVERED" });
    }

    const { rows } = await pool.query(
      `UPDATE items
       SET title = $1, description = $2, location = $3, category = $4, status = $5
       WHERE id = $6
       RETURNING *`,
      [title, description, location, category, status, itemId]
    );

    return res.json(rows[0]);
  } catch (err) {
    return next(err);
  }
});

// UC-06: Delete Own Item (owner or admin; also removes uploaded image from disk)
router.delete("/:id", authenticate, async (req, res, next) => {
  try {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ error: "Invalid item ID" });
    }

    const existingRes = await pool.query("SELECT * FROM items WHERE id = $1", [itemId]);
    const existing = existingRes.rows[0];
    if (!existing) {
      return res.status(404).json({ error: "Item not found" });
    }
    if (existing.user_id !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ error: "You are not authorized to delete this item" });
    }

    await pool.query("DELETE FROM items WHERE id = $1", [itemId]);
    deleteImage(existing.image_url);

    return res.json({ deleted: true, id: itemId });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
