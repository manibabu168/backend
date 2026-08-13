import express from 'express';
import {
  getProducts, getProduct, getProductById, getRelatedProducts,
  createProduct, updateProduct, deleteProduct, deleteProductImage,
} from '../controllers/productController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadProductImages } from '../config/cloudinary.js';

const router = express.Router();

router.get('/', getProducts);
router.get('/id/:id', getProductById);
router.get('/related/:id', getRelatedProducts);
router.get('/:slug', getProduct);

// Admin routes
router.post('/', protect, authorize('admin'), uploadProductImages, createProduct);
router.put('/:id', protect, authorize('admin'), uploadProductImages, updateProduct);
router.delete('/:id', protect, authorize('admin'), deleteProduct);
router.delete('/:id/images/:publicId', protect, authorize('admin'), deleteProductImage);

export default router;
