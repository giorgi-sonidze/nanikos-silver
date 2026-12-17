const express = require('express');
const authMiddleware = require('../middleware/auth');
const {
  getAllLookups,
  getJewelryTypes,
  createJewelryType,
  updateJewelryType,
  deleteJewelryType,
} = require('../controllers/lookups.controller');

const router = express.Router();

router.get('/all', getAllLookups);
router.get('/jewelry-types', getJewelryTypes);
router.post('/jewelry-types', authMiddleware, createJewelryType);
router.put('/jewelry-types/:id', authMiddleware, updateJewelryType);
router.delete('/jewelry-types/:id', authMiddleware, deleteJewelryType);

module.exports = router;