const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const pool = require('../src/config/db');

// Runs every .sql file here in name order. There is no record of what has already
// run, so each file must hold one statement that is safe to repeat. ADD COLUMN cannot
// be made conditional in MySQL; its "duplicate column" error means it ran before.
async function migrate() {
  const files = fs
    .readdirSync(__dirname)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  for (const file of files) {
    try {
      await pool.query(fs.readFileSync(path.join(__dirname, file), 'utf8'));
      console.log(`✓ ${file}`);
    } catch (err) {
      if (err.code !== 'ER_DUP_FIELDNAME') throw err;
      console.log(`✓ ${file} (already applied)`);
    }
  }
}

migrate()
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
