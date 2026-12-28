const fs = require('fs');
const path = require('path');
const pool = require('../config/db');
const {
  FINAL_PRICE,
  HAS_ACTIVE_SALE,
  FINAL_DISCOUNT_PERCENT,
} = require('../config/product-price');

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

const MAX_STOCK = 999999;

// Accepts whole numbers only, as a number or as form text. Returns null when invalid.
function parseStock(val) {
  if (typeof val !== 'number' && typeof val !== 'string') return null;
  if (!/^\d{1,6}$/.test(String(val))) return null;
  return Number(val);
}

const BASE_SELECT = `
  SELECT
    p.id,
    p.name,
    p.jewelery_type_id,
    jt.name AS jewelery_type_name,
    p.price,
    p.is_on_sale,
    p.discount_percent,
    p.sale_price,
    ${FINAL_PRICE} AS final_price,
    ${FINAL_DISCOUNT_PERCENT} AS final_discount_percent,
    p.description,
    p.image_url,
    p.metal_type_id,
    mt.name AS metal_type_name,
    p.purity_id,
    pt.name AS purity_name,
    p.gender_id,
    gt.name AS gender_name,
    p.is_featured,
    p.stock_quantity,
    p.created_at
  FROM products p
  LEFT JOIN jewelery_type jt ON p.jewelery_type_id = jt.id
  LEFT JOIN metal_type mt ON p.metal_type_id = mt.id
  LEFT JOIN purity_type pt ON p.purity_id = pt.id
  LEFT JOIN gender_type gt ON p.gender_id = gt.id
`;


// Public listings never include sold-out products; the admin panel lists everything.
async function listProducts(req, res, next, includeSoldOut) {
  try {
    const {
      jeweleryTypeId,
      metalTypeId,
      purityId,
      genderId,
      featuredOnly,
      onSaleOnly,
    } = req.query;

    let sql = `${BASE_SELECT} WHERE 1=1`;
    const params = [];

    if (!includeSoldOut) sql += ' AND p.stock_quantity > 0';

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

    if (onSaleOnly === 'true' || onSaleOnly === '1') {
      sql += ` AND ${HAS_ACTIVE_SALE}`;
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

async function findProduct(req, res, next, includeSoldOut) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(`${BASE_SELECT} WHERE p.id = ? LIMIT 1`, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'პროდუქტი ვერ მოიძებნა' });
    }

    if (rows[0].stock_quantity === 0 && !includeSoldOut) {
      // Browsers cache 410 indefinitely by default, but the product may be restocked.
      res.set('Cache-Control', 'no-store');
      return res.status(410).json({ message: 'სამწუხაროდ, ეს პროდუქტი ამჟამად გაყიდულია.' });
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
      stock_quantity,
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

    const stock = parseStock(stock_quantity);
    if (!stock) {
      if (req.file) removeLocalUploadIfExists(`/uploads/${req.file.filename}`);
      return res.status(400).json({
        message: `რაოდენობა უნდა იყოს მთელი რიცხვი 1-დან ${MAX_STOCK}-მდე`,
      });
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
        (name, jewelery_type_id, price, description, image_url, metal_type_id, purity_id, gender_id, is_featured, stock_quantity)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
        stock,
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
      stock_quantity,
    } = req.body;

    // Zero is allowed here: it is how an administrator takes a product off sale.
    const nextStock = stock_quantity === undefined ? null : parseStock(stock_quantity);
    if (stock_quantity !== undefined && nextStock === null) {
      if (req.file) removeLocalUploadIfExists(`/uploads/${req.file.filename}`);
      return res.status(400).json({
        message: `რაოდენობა უნდა იყოს მთელი რიცხვი 0-დან ${MAX_STOCK}-მდე`,
      });
    }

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

    // An omitted quantity keeps the value in the database, not the one read above, which
    // an order may have reduced in the meantime. created_at is written back because the
    // column updates itself on every change, which would move a restocked product to the
    // top of "new arrivals".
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
        is_featured = ?,
        stock_quantity = COALESCE(?, stock_quantity),
        created_at = created_at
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
        nextStock,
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
  deleteProduct,
};

