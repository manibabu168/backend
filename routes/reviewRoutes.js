import express from 'express';
import { Review } from '../models/index.js';
import Product from '../models/Product.js';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/product/:productId', asyncHandler(async (req, res) => {
  const reviews = await Review.find({ product: req.params.productId, isApproved: true })
    .populate('user', 'name avatar').sort({ createdAt: -1 });
  res.json({ success: true, reviews });
}));

router.post('/', protect, asyncHandler(async (req, res) => {
  const existing = await Review.findOne({ user: req.user._id, product: req.body.product });
  if (existing) { res.status(400); throw new Error('You already reviewed this product'); }
  const review = await Review.create({ ...req.body, user: req.user._id });
  // Update product rating
  const reviews = await Review.find({ product: req.body.product, isApproved: true });
  const avg = reviews.reduce((s, r) => s + r.rating, 0) / (reviews.length || 1);
  await Product.findByIdAndUpdate(req.body.product, { 'ratings.average': avg.toFixed(1), 'ratings.count': reviews.length });
  res.status(201).json({ success: true, review });
}));

router.put('/:id/approve', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndUpdate(req.params.id, { isApproved: true }, { new: true });
  res.json({ success: true, review });
}));

router.delete('/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  await Review.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Review deleted' });
}));

export default router;

// Admin - get all reviews with filter
router.get('/admin', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const { approved } = req.query;
  const query = {};
  if (approved !== undefined) query.isApproved = approved === 'true';
  const reviews = await Review.find(query)
    .populate('user', 'name avatar')
    .populate('product', 'name')
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ success: true, reviews });
}));
