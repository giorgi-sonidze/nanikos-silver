const pool = require('../config/db');

async function getAllLookups(_req, res, next) {
  try {
    const [jewelryTypes] = await pool.query(
      'SELECT id, name, created_at FROM jewelery_type ORDER BY id ASC'
    );
    const [metalTypes] = await pool.query(
      'SELECT id, name, created_at FROM metal_type ORDER BY id ASC'
    );
    const [purityTypes] = await pool.query(
      'SELECT id, name, created_at FROM purity_type ORDER BY id ASC'
    );
    const [genderTypes] = await pool.query(
      'SELECT id, name FROM gender_type ORDER BY id ASC'
    );

    return res.json({
      jewelry_types: jewelryTypes,
      metal_types: metalTypes,
      purity_types: purityTypes,
      gender_types: genderTypes,
    });
  } catch (err) {
    return next(err);
  }
}

async function getJewelryTypes(_req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, created_at FROM jewelery_type ORDER BY id ASC'
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
}

async function createJewelryType(req, res, next) {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'ტიპის/კატეგორიის სახელი სავალდებულოა' });
    }

    const [result] = await pool.query(
      'INSERT INTO jewelery_type (name) VALUES (?)',
      [name.trim()]
    );

    return res.status(201).json({
      id: result.insertId,
      name: name.trim(),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateJewelryType(req, res, next) {
  try {
    const { id } = req.params;
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'სახელი სავალდებულოა' });
    }

    const [result] = await pool.query(
      'UPDATE jewelery_type SET name = ? WHERE id = ?',
      [name.trim(), id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'ჩანაწერი ვერ მოიძებნა' });
    }

    return res.json({ id: Number(id), name: name.trim() });
  } catch (err) {
    return next(err);
  }
}

async function deleteJewelryType(req, res, next) {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM jewelery_type WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'ჩანაწერი ვერ მოიძებნა' });
    }

    return res.json({ message: 'წაიშალა წარმატებით' });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        message: 'წაშლა შეუძლებელია, რადგან მასზე მიბმული პროდუქტები არსებობს',
      });
    }
    return next(err);
  }
}

module.exports = {
  getAllLookups,
  getJewelryTypes,
  createJewelryType,
  updateJewelryType,
  deleteJewelryType,
};