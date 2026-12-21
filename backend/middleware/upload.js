const fs = require("fs");
const path = require("path");
const multer = require("multer");

// Matches the ImageStorage class in diagrams/02_class_diagram.zargo
const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
const MAX_FILE_SIZE_MB = 5;
const ALLOWED_MIME_TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

// Ensure backend/uploads/ exists before saving files
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME_TYPES[file.mimetype] || ".bin";
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

function fileFilter(_req, file, cb) {
  if (!ALLOWED_MIME_TYPES[file.mimetype]) {
    const err = new Error("Only JPEG, PNG, and WebP images are allowed");
    err.status = 400;
    return cb(err, false);
  }
  return cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE_MB * 1024 * 1024 },
});

// Safely delete an uploaded image from disk when its item is removed
function deleteImage(imageUrl) {
  if (!imageUrl || typeof imageUrl !== "string") return;
  if (!imageUrl.startsWith("/uploads/")) return;

  const filename = path.basename(imageUrl);
  const fullPath = path.join(UPLOAD_DIR, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, (err) => {
      if (err) console.error("Failed to remove image:", fullPath, err.message);
    });
  }
}

module.exports = { upload, deleteImage, UPLOAD_DIR, MAX_FILE_SIZE_MB };
