const express = require('express');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');
const {
  getAllProducts,
  getAllProductsForAdmin,
  getProductById,
  getProductByIdForAdmin,
  createProduct,
  updateProduct,
  setProductSold,
  deleteProduct,
} = require('../controllers/products.controller');

const router = express.Router();

// Includes sold products. Registered before '/:id', which would match '/admin'.
router.get('/admin', authMiddleware, getAllProductsForAdmin);
router.get('/admin/:id', authMiddleware, getProductByIdForAdmin);

router.get('/', getAllProducts);
router.get('/:id', getProductById);

router.post('/', authMiddleware, upload.single('image'), createProduct);
router.put('/:id', authMiddleware, upload.single('image'), updateProduct);
router.put('/:id/sold', authMiddleware, setProductSold);
router.delete('/:id', authMiddleware, deleteProduct);

module.exports = router;