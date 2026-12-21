const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const pool = require('../src/config/db');
const products = require('./products.data');

const IMAGES_DIR = path.join(__dirname, 'images');
const UPLOADS_DIR = path.join(__dirname, '../uploads');
const PURITY = '925';
// The real quantities are not known here; administrators set them in the panel.
const INITIAL_STOCK = 1;

const uploadName = (image) => `seed-${image}`;

function checkImages() {
  const missing = products.filter((p) => !fs.existsSync(path.join(IMAGES_DIR, p.image)));
  if (missing.length > 0) {
    throw new Error(`Missing seed images: ${missing.map((p) => p.image).join(', ')}`);
  }
}

// Returns the id of the lookup row with this name, creating it when absent.
// `table` is always one of the constants below, never user input.
async function ensureLookup(conn, table, name) {
  const [rows] = await conn.query(`SELECT id FROM ${table} WHERE name = ? ORDER BY id LIMIT 1`, [
    name,
  ]);
  if (rows.length > 0) return rows[0].id;

  const [result] = await conn.query(`INSERT INTO ${table} (name) VALUES (?)`, [name]);
  console.log(`+ ${table}: ${name}`);
  return result.insertId;
}

async function seed() {
  checkImages();
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  const copied = [];
  const copyImage = (image) => {
    const target = path.join(UPLOADS_DIR, uploadName(image));
    if (fs.existsSync(target)) return;
    fs.copyFileSync(path.join(IMAGES_DIR, image), target);
    copied.push(target);
  };

  const conn = await pool.getConnection();
  let created = 0;
  let skipped = 0;

  try {
    await conn.beginTransaction();

    const purityId = await ensureLookup(conn, 'purity_type', PURITY);

    for (const p of products) {
      const imageUrl = `/uploads/${uploadName(p.image)}`;
      const [existing] = await conn.query('SELECT image_url FROM products WHERE name = ?', [
        p.name,
      ]);

      if (existing.length > 0) {
        // Never touch an existing product; only restore its photo file if it was lost.
        if (existing.some((row) => row.image_url === imageUrl)) copyImage(p.image);
        skipped += 1;
        continue;
      }

      const typeId = await ensureLookup(conn, 'jewelery_type', p.category);
      const metalId = await ensureLookup(conn, 'metal_type', p.metal);
      const genderId = await ensureLookup(conn, 'gender_type', p.gender);

      copyImage(p.image);
      await conn.query(
        `
        INSERT INTO products
          (name, jewelery_type_id, price, description, image_url, metal_type_id, purity_id, gender_id, is_featured, weight_grams, stock_quantity)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          p.name,
          typeId,
          p.price,
          p.description,
          imageUrl,
          metalId,
          purityId,
          genderId,
          p.featured ? 1 : 0,
          p.weight,
          INITIAL_STOCK,
        ]
      );
      created += 1;
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    copied.forEach((file) => fs.rmSync(file, { force: true }));
    throw err;
  } finally {
    conn.release();
  }

  console.log(`Products created: ${created}, already present: ${skipped}`);
  console.log(`Images copied to uploads: ${copied.length}`);
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
