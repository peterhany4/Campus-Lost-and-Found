require("dotenv").config();
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const pool = require("./db");
const { UPLOAD_DIR } = require("./middleware/upload");

const SEED_IMAGES_DIR = path.join(__dirname, "seed-images");

// Copy a committed demo photo from seed-images/ into uploads/ if missing
function ensureSeedPhoto(filename) {
  const src = path.join(SEED_IMAGES_DIR, filename);
  const dst = path.join(UPLOAD_DIR, filename);
  if (fs.existsSync(src) && !fs.existsSync(dst)) {
    fs.copyFileSync(src, dst);
  }
  return fs.existsSync(dst) ? `/uploads/${filename}` : null;
}

async function seed() {
  console.log("Seeding clf_simple_db...");

  // 1. Seed Users idempotently
  const adminHash = await bcrypt.hash("Admin1234!", 10);
  const studentHash = await bcrypt.hash("Student123!", 10);

  const usersData = [
    { name: "Peter Hany",    email: "admin@campus.edu",  hash: adminHash,   role: "admin" },
    { name: "Ahmed Magdy",   email: "ahmed@campus.edu",  hash: studentHash, role: "student" },
    { name: "George Ashraf", email: "george@campus.edu", hash: studentHash, role: "student" },
  ];

  const userIds = {};
  for (const u of usersData) {
    const res = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
       RETURNING id, email`,
      [u.name, u.email, u.hash, u.role]
    );
    userIds[u.email] = res.rows[0].id;
  }

  const ahmedId = userIds["ahmed@campus.edu"];
  const georgeId = userIds["george@campus.edu"];

  // 6 realistic campus lost/found items with Nano Banana demo photos
  const itemsData = [
    {
      title: "Silver MacBook Charger (67W)",
      description: "Found plugged in at the rear study table near the power strip. Includes a braided USB-C cable with a small blue tie.",
      type: "found",
      category: "Electronics",
      location: "Main Library — 2nd Floor",
      image_file: "seed-macbook-charger.jpg",
      status: "ACTIVE",
      user_id: ahmedId,
    },
    {
      title: "Campus Student ID Card",
      description: "Blue plastic university ID holder found near the cafeteria exit bench. Owner can claim by verifying initials and faculty.",
      type: "found",
      category: "IDs & Cards",
      location: "Central Cafeteria",
      image_file: "seed-student-id.jpg",
      status: "ACTIVE",
      user_id: georgeId,
    },
    {
      title: "Black Leather Backpack",
      description: "Lost my matte black backpack containing a notebook and scientific calculator after the 2 PM lecture.",
      type: "lost",
      category: "Bags",
      location: "Engineering Hall — Room B204",
      image_file: "seed-black-backpack.jpg",
      status: "ACTIVE",
      user_id: ahmedId,
    },
    {
      title: "Silver Dorm Keychain (3 Keys)",
      description: "Found three silver keys on a braided red lanyard sitting on the low brick wall beside the north gate.",
      type: "found",
      category: "Keys",
      location: "North Campus Gate",
      image_file: "seed-dorm-keychain.jpg",
      status: "RECOVERED",
      user_id: ahmedId,
    },
    {
      title: "Software Engineering Textbook",
      description: "Hardcover 10th edition textbook with light pencil highlights in chapters 1 to 4. Left on the bus shelter bench.",
      type: "lost",
      category: "Books",
      location: "Shuttle Bus Stop A",
      image_file: "seed-se-textbook.jpg",
      status: "ACTIVE",
      user_id: georgeId,
    },
    {
      title: "Matte Teal Insulated Water Bottle",
      description: "Stainless steel bottle with a small mountain sticker near the base. Handed in after morning lab session.",
      type: "found",
      category: "Other",
      location: "Science Building — Lab 102",
      image_file: "seed-teal-bottle.jpg",
      status: "ACTIVE",
      user_id: georgeId,
    },
  ];

  // 2. Skip duplicate inserts if already seeded, but ensure seed photos are synced
  const existingItems = await pool.query("SELECT COUNT(*)::int AS count FROM items");
  if (existingItems.rows[0].count > 0) {
    let updated = 0;
    for (const it of itemsData) {
      const imageUrl = ensureSeedPhoto(it.image_file);
      if (imageUrl) {
        const upd = await pool.query(
          "UPDATE items SET image_url = $1 WHERE title = $2 AND (image_url IS NULL OR image_url = '')",
          [imageUrl, it.title]
        );
        updated += upd.rowCount;
      }
    }
    console.log(`Items already seeded — synced demo photos (${updated} updated).`);
    return;
  }

  const insertedItems = [];
  for (const it of itemsData) {
    const imageUrl = ensureSeedPhoto(it.image_file);
    const res = await pool.query(
      `INSERT INTO items (title, description, type, category, location, image_url, status, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, title`,
      [it.title, it.description, it.type, it.category, it.location, imageUrl, it.status, it.user_id]
    );
    insertedItems.push(res.rows[0]);
  }

  // 3. Seed 2 sample claims: 1 PENDING (on MacBook Charger), 1 APPROVED (on RECOVERED Keychain)
  const chargerItem = insertedItems[0];
  const keychainItem = insertedItems[3];

  await pool.query(
    `INSERT INTO claims (item_id, claimant_id, proof_description, status)
     VALUES ($1, $2, $3, 'PENDING')`,
    [
      chargerItem.id,
      georgeId,
      "It is an Apple 67W adapter with tiny initials 'G.A.' written on the plug side and a navy Velcro cable tie.",
    ]
  );

  await pool.query(
    `INSERT INTO claims (item_id, claimant_id, proof_description, status)
     VALUES ($1, $2, $3, 'APPROVED')`,
    [
      keychainItem.id,
      georgeId,
      "Red braided lanyard holding 2 brass padlock keys and 1 silver dorm door key with a faded room tag.",
    ]
  );

  console.log("Seed complete: 3 users, 6 items (with photos), 2 claims.");
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
