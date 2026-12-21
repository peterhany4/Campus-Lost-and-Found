require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const { UPLOAD_DIR, MAX_FILE_SIZE_MB } = require("./middleware/upload");

const authRoutes = require("./routes/auth");
const itemRoutes = require("./routes/items");
const claimRoutes = require("./routes/claims");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Serve uploaded item photos statically at /uploads/<filename>
app.use("/uploads", express.static(UPLOAD_DIR));

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "clf-backend" });
});

// Mount API routes
app.use("/api/auth", authRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/claims", claimRoutes);

// Single clean error handler (including Multer upload validation errors)
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ error: `Image must be ${MAX_FILE_SIZE_MB} MB or smaller` });
    }
    return res.status(400).json({ error: err.message });
  }
  const status = err.status || 500;
  if (status >= 500) {
    console.error(err);
  }
  return res.status(status).json({ error: err.message || "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`CLF backend running on http://localhost:${PORT}`);
});
