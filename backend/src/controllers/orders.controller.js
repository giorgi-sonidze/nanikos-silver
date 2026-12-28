const pool = require('../config/db');
const { FINAL_PRICE } = require('../config/product-price');

const ORDER_STATUSES = ['pending', 'sent'];

// An identical request within this window is treated as a repeated click or a retry.
const DUPLICATE_WINDOW_SECONDS = 120;

const NAME_MAX = 150;
const ADDRESS_MAX = 500;

const BASE_SELECT = `
  SELECT
    o.id,
    o.product_id,
    o.product_name,
    o.product_price,
    p.image_url AS product_image_url,
    p.stock_quantity AS product_stock_quantity,
    o.customer_name,
    o.customer_phone,
    o.customer_address,
    o.status,
    o.stock_deducted_at,
    o.created_at,
    o.updated_at
  FROM orders o
  LEFT JOIN products p ON o.product_id = p.id
`;

// The shared error handler returns err.message to the caller. This endpoint is open
// to the public, so database details are logged here and never sent.
function serverError(res, err) {
  console.error(err);
  return res.status(500).json({ message: 'სერვერის შიდა შეცდომა. სცადეთ მოგვიანებით.' });
}

function parseId(val) {
  if (typeof val !== 'number' && typeof val !== 'string') return null;
  if (!/^[1-9]\d{0,9}$/.test(String(val))) return null;
  return Number(val);
}

function cleanText(val) {
  return typeof val === 'string' ? val.replace(/\s+/g, ' ').trim() : '';
}

// Returns the number in international format (+995599123456), or null when invalid.
// Georgian numbers may be typed with or without +995; other countries need the "+".
function normalizePhone(val) {
  const compact = cleanText(val).replace(/[\s().-]/g, '');
  const georgian = /^(?:\+?995|0)?([345]\d{8})$/.exec(compact);
  if (georgian) return `+995${georgian[1]}`;
  if (/^\+(?!995)[1-9]\d{7,14}$/.test(compact)) return compact;
  return null;
}

function validateOrder(body) {
  const productId = parseId(body.product_id);
  if (!productId) return { message: 'არასწორი პროდუქტი' };

  const name = cleanText(body.customer_name);
  if (!name) return { message: 'სახელი და გვარი სავალდებულოა' };
  if (name.length < 2 || name.length > NAME_MAX || !/\p{L}/u.test(name)) {
    return { message: 'შეიყვანეთ სწორი სახელი და გვარი' };
  }

  if (!cleanText(body.customer_phone)) return { message: 'ტელეფონის ნომერი სავალდებულოა' };
  const phone = normalizePhone(body.customer_phone);
  if (!phone) return { message: 'შეიყვანეთ სწორი ტელეფონის ნომერი' };

  const address = cleanText(body.customer_address);
  if (!address) return { message: 'მისამართი სავალდებულოა' };
  if (address.length < 5 || address.length > ADDRESS_MAX) {
    return { message: 'შეიყვანეთ სრული მისამართი' };
  }

  return { order: { productId, name, phone, address } };
}

async function createOrder(req, res) {
  const { order, message } = validateOrder(req.body || {});
  if (message) return res.status(400).json({ message });

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    // The lock keeps the product from being deleted or sold out mid-order and makes simultaneous
    // identical requests queue up, so the duplicate check below cannot be raced.
    const [products] = await conn.query(
      `
      SELECT p.id, p.name, ${FINAL_PRICE} AS final_price, p.stock_quantity
      FROM products p
      WHERE p.id = ?
      LIMIT 1
      FOR UPDATE
      `,
      [order.productId]
    );

    if (products.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'პროდუქტი ვერ მოიძებნა' });
    }

    if (products[0].stock_quantity === 0) {
      await conn.rollback();
      return res.status(409).json({ message: 'სამწუხაროდ, ეს პროდუქტი ამჟამად გაყიდულია.' });
    }

    const [duplicates] = await conn.query(
      `
      SELECT id FROM orders
      WHERE product_id = ?
        AND customer_name = ?
        AND customer_phone = ?
        AND customer_address = ?
        AND created_at >= NOW() - INTERVAL ? SECOND
      LIMIT 1
      `,
      [order.productId, order.name, order.phone, order.address, DUPLICATE_WINDOW_SECONDS]
    );

    if (duplicates.length === 0) {
      await conn.query(
        `
        INSERT INTO orders
          (product_id, product_name, product_price, customer_name, customer_phone, customer_address)
        VALUES (?, ?, ?, ?, ?, ?)
        `,
        [
          order.productId,
          products[0].name,
          products[0].final_price,
          order.name,
          order.phone,
          order.address,
        ]
      );
    }

    await conn.commit();
    return res.status(201).json({ message: 'შეკვეთა წარმატებით გაიგზავნა' });
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {});
    return serverError(res, err);
  } finally {
    if (conn) conn.release();
  }
}

async function getAllOrders(_req, res) {
  try {
    const [rows] = await pool.query(`${BASE_SELECT} ORDER BY o.created_at DESC, o.id DESC`);
    return res.json(rows);
  } catch (err) {
    return serverError(res, err);
  }
}

async function findOrder(id, db = pool) {
  const [rows] = await db.query(`${BASE_SELECT} WHERE o.id = ? LIMIT 1`, [id]);
  return rows[0];
}

async function getOrderById(req, res) {
  try {
    const id = parseId(req.params.id);
    const order = id && (await findOrder(id));
    if (!order) return res.status(404).json({ message: 'შეკვეთა ვერ მოიძებნა' });

    return res.json(order);
  } catch (err) {
    return serverError(res, err);
  }
}

// Removes one piece from the product's stock. Returns false when none is left. The check
// and the change are one statement, so simultaneous orders cannot take the same piece.
async function takeFromStock(conn, productId) {
  // created_at is written back because the column updates itself on every change.
  const [result] = await conn.query(
    `
    UPDATE products
    SET stock_quantity = stock_quantity - 1, created_at = created_at
    WHERE id = ? AND stock_quantity > 0
    `,
    [productId]
  );
  return result.affectedRows > 0;
}

// Sending an order takes one piece out of stock in the same transaction, once per order:
// stock_deducted_at survives later status changes. Moving an order back to pending, or
// deleting it, deliberately leaves the stock alone: an administrator corrects it on the
// product page. An order whose product was deleted has no stock to reduce.
async function updateOrderStatus(req, res) {
  const { status } = req.body || {};
  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ message: 'არასწორი სტატუსი' });
  }

  const id = parseId(req.params.id);
  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [orders] = await conn.query(
      'SELECT product_id, status, stock_deducted_at FROM orders WHERE id = ? FOR UPDATE',
      [id]
    );
    if (orders.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'შეკვეთა ვერ მოიძებნა' });
    }

    const { product_id: productId, status: currentStatus, stock_deducted_at: deductedAt } = orders[0];
    if (status !== currentStatus) {
      const deduct = status === 'sent' && productId !== null && deductedAt === null;
      if (deduct && !(await takeFromStock(conn, productId))) {
        await conn.rollback();
        return res.status(409).json({
          message:
            'შეკვეთა ვერ გაიგზავნა: პროდუქტი მარაგში აღარ არის. თუ ახალი ცალები მიიღეთ, ჯერ განაახლეთ რაოდენობა პროდუქტის გვერდზე.',
        });
      }
      await conn.query(
        'UPDATE orders SET status = ?, stock_deducted_at = IF(?, NOW(), stock_deducted_at) WHERE id = ?',
        [status, deduct, id]
      );
    }

    await conn.commit();
    // Reuses this connection: waiting for a second one while holding the first can lock up
    // the whole pool when many requests arrive together.
    return res.json(await findOrder(id, conn));
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {});
    return serverError(res, err);
  } finally {
    if (conn) conn.release();
  }
}

async function deleteOrder(req, res) {
  try {
    const id = parseId(req.params.id);
    const [result] = await pool.query('DELETE FROM orders WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'შეკვეთა ვერ მოიძებნა' });
    }

    return res.json({ message: 'შეკვეთა წარმატებით წაიშალა' });
  } catch (err) {
    return serverError(res, err);
  }
}

module.exports = {
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  deleteOrder,
};
