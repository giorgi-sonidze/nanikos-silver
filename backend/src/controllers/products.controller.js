const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

function removeLocalUploadIfExists(imageUrl) {
  if (!imageUrl || !imageUrl.startsWith('/uploads/')) return;
  const filePath = path.join(__dirname, '../../', imageUrl);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

function parseOptionalInt(val) {
  if (val === undefined || val === null || val === '' || val === 'null') return null;
  const num = Number(val);
  return Number.isNaN(num) ? null : num;
}

function parseFeatured(val, fallback = 0) {
  if (val === undefined) return fallback;
  return val === true || val === 'true' || val === 1 || val === '1' ? 1 : 0;
}

const BASE_SELECT = `
  SELECT
    p.id,
    p.name,
    p.jewelery_type_id,
    jt.name AS jewelery_type_name,
    p.price,
    p.description,
    p.image_url,
    p.metal_type_id,
    mt.name AS metal_type_name,
    p.purity_id,
    pt.name AS purity_name,
    p.gender_id,
    gt.name AS gender_name,
    p.is_featured,
    p.is_sold,
    p.sold_at,
    p.created_at
  FROM products p
  LEFT JOIN jewelery_type jt ON p.jewelery_type_id = jt.id
  LEFT JOIN metal_type mt ON p.metal_type_id = mt.id
  LEFT JOIN purity_type pt ON p.purity_id = pt.id
  LEFT JOIN gender_type gt ON p.gender_id = gt.id
`;

// Public listings never include sold products; the admin panel lists everything.
async function listProducts(req, res, next, includeSold) {
  try {
    const {
      jeweleryTypeId,
      metalTypeId,
      purityId,
      genderId,
      featuredOnly,
    } = req.query;

    let sql = `${BASE_SELECT} WHERE 1=1`;
    const params = [];

    if (!includeSold) sql += ' AND p.is_sold = 0';

    if (jeweleryTypeId) {
      sql += ' AND p.jewelery_type_id = ?';
      params.push(Number(jeweleryTypeId));
    }

    if (metalTypeId) {
      sql += ' AND p.metal_type_id = ?';
      params.push(Number(metalTypeId));
    }

    if (purityId) {
      sql += ' AND p.purity_id = ?';
      params.push(Number(purityId));
    }

    if (genderId) {
      sql += ' AND p.gender_id = ?';
      params.push(Number(genderId));
    }

    if (featuredOnly === 'true' || featuredOnly === '1') {
      sql += ' AND p.is_featured = 1';
    }

    sql += ' ORDER BY p.created_at DESC, p.id DESC';

    const [rows] = await pool.query(sql, params);
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
}

function getAllProducts(req, res, next) {
  return listProducts(req, res, next, false);
}

function getAllProductsForAdmin(req, res, next) {
  return listProducts(req, res, next, true);
}

async function findProduct(req, res, next, includeSold) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(`${BASE_SELECT} WHERE p.id = ? LIMIT 1`, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'პროდუქტი ვერ მოიძებნა' });
    }

    if (rows[0].is_sold && !includeSold) {
      // Browsers cache 410 indefinitely by default, but the product may go back on sale.
      res.set('Cache-Control', 'no-store');
      return res.status(410).json({ message: 'სამწუხაროდ, ეს პროდუქტი უკვე გაყიდულია.' });
    }

    return res.json(rows[0]);
  } catch (err) {
    return next(err);
  }
}

function getProductById(req, res, next) {
  return findProduct(req, res, next, false);
}

function getProductByIdForAdmin(req, res, next) {
  return findProduct(req, res, next, true);
}

async function createProduct(req, res, next) {
  try {
    const {
      name,
      jewelery_type_id,
      price,
      description,
      metal_type_id,
      purity_id,
      gender_id,
      is_featured,
    } = req.body;

    if (!name || price === undefined || !jewelery_type_id) {
      if (req.file) removeLocalUploadIfExists(`/uploads/${req.file.filename}`);
      return res.status(400).json({
        message: 'სახელი, ფასი და სამკაულის ტიპი (jewelery_type_id) სავალდებულოა',
      });
    }

    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      if (req.file) removeLocalUploadIfExists(`/uploads/${req.file.filename}`);
      return res.status(400).json({ message: 'ფასი უნდა იყოს ვალიდური რიცხვი' });
    }

    const typeId = Number(jewelery_type_id);
    const metalId = parseOptionalInt(metal_type_id);
    const purityValId = parseOptionalInt(purity_id);
    const genderValId = parseOptionalInt(gender_id);
    const featuredFlag = parseFeatured(is_featured, 0);
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const [result] = await pool.query(
      `
      INSERT INTO products
        (name, jewelery_type_id, price, description, image_url, metal_type_id, purity_id, gender_id, is_featured)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        name.trim(),
        typeId,
        numericPrice,
        description ? description.trim() : null,
        imageUrl,
        metalId,
        purityValId,
        genderValId,
        featuredFlag,
      ]
    );

    const [createdRows] = await pool.query(`${BASE_SELECT} WHERE p.id = ? LIMIT 1`, [
      result.insertId,
    ]);

    return res.status(201).json(createdRows[0]);
  } catch (err) {
    if (req.file) removeLocalUploadIfExists(`/uploads/${req.file.filename}`);
    return next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;
    const [existingRows] = await pool.query('SELECT * FROM products WHERE id = ? LIMIT 1', [id]);

    if (existingRows.length === 0) {
      if (req.file) removeLocalUploadIfExists(`/uploads/${req.file.filename}`);
      return res.status(404).json({ message: 'პროდუქტი ვერ მოიძებნა' });
    }

    const existing = existingRows[0];
    const {
      name,
      jewelery_type_id,
      price,
      description,
      metal_type_id,
      purity_id,
      gender_id,
      is_featured,
    } = req.body;

    const nextName = name !== undefined ? name.trim() : existing.name;
    const nextTypeId =
      jewelery_type_id !== undefined ? Number(jewelery_type_id) : existing.jewelery_type_id;
    const nextPrice = price !== undefined ? Number(price) : Number(existing.price);
    const nextDescription =
      description !== undefined ? (description ? description.trim() : null) : existing.description;

    const nextMetalId =
      metal_type_id !== undefined ? parseOptionalInt(metal_type_id) : existing.metal_type_id;
    const nextPurityId =
      purity_id !== undefined ? parseOptionalInt(purity_id) : existing.purity_id;
    const nextGenderId =
      gender_id !== undefined ? parseOptionalInt(gender_id) : existing.gender_id;
    const nextFeatured = parseFeatured(is_featured, existing.is_featured);

    let nextImageUrl = existing.image_url;
    if (req.file) {
      removeLocalUploadIfExists(existing.image_url);
      nextImageUrl = `/uploads/${req.file.filename}`;
    }

    await pool.query(
      `
      UPDATE products
      SET
        name = ?,
        jewelery_type_id = ?,
        price = ?,
        description = ?,
        image_url = ?,
        metal_type_id = ?,
        purity_id = ?,
        gender_id = ?,
        is_featured = ?
      WHERE id = ?
      `,
      [
        nextName,
        nextTypeId,
        nextPrice,
        nextDescription,
        nextImageUrl,
        nextMetalId,
        nextPurityId,
        nextGenderId,
        nextFeatured,
        id,
      ]
    );

    const [updatedRows] = await pool.query(`${BASE_SELECT} WHERE p.id = ? LIMIT 1`, [id]);
    return res.json(updatedRows[0]);
  } catch (err) {
    if (req.file) removeLocalUploadIfExists(`/uploads/${req.file.filename}`);
    return next(err);
  }
}

// Manual availability switch: for a sale made outside the site, or to put a product
// back on sale. Orders are not touched.
async function setProductSold(req, res, next) {
  try {
    const { id } = req.params;
    const { is_sold: isSold } = req.body || {};
    if (typeof isSold !== 'boolean') {
      return res.status(400).json({ message: 'არასწორი სტატუსი' });
    }

    // created_at is written back because the column updates itself on every change,
    // which would move the product to the top of "new arrivals".
    await pool.query(
      `
      UPDATE products
      SET
        is_sold = ?,
        sold_at = IF(?, NOW(), NULL),
        sold_order_id = NULL,
        created_at = created_at
      WHERE id = ? AND is_sold <> ?
      `,
      [isSold, isSold, id, isSold]
    );

    const [rows] = await pool.query(`${BASE_SELECT} WHERE p.id = ? LIMIT 1`, [id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'პროდუქტი ვერ მოიძებნა' });
    }

    return res.json(rows[0]);
  } catch (err) {
    return next(err);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT image_url FROM products WHERE id = ? LIMIT 1', [id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'პროდუქტი ვერ მოიძებნა' });
    }

    await pool.query('DELETE FROM products WHERE id = ?', [id]);
    removeLocalUploadIfExists(rows[0].image_url);

    return res.json({ message: 'პროდუქტი წარმატებით წაიშალა' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAllProducts,
  getAllProductsForAdmin,
  getProductById,
  getProductByIdForAdmin,
  createProduct,
  updateProduct,
  setProductSold,
  deleteProduct,
};