import express from 'express';
import { Coupon } from '../models/index.js';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/validate', protect, asyncHandler(async (req, res) => {
  const { code, subtotal } = req.body;
  const coupon = await Coupon.findOne({ code: code.toUpperCase(), isActive: true });
  if (!coupon || coupon.validTo < new Date()) { res.status(400); throw new Error('Invalid or expired coupon'); }
  if (subtotal < coupon.minOrderAmount) { res.status(400); throw new Error(`Minimum order ₹${coupon.minOrderAmount} required`); }
  if (coupon.usedBy.includes(req.user._id)) { res.status(400); throw new Error('Coupon already used'); }
  const discount = coupon.type === 'percentage'
    ? Math.min((subtotal * coupon.discount) / 100, coupon.maxDiscount || Infinity)
    : coupon.discount;
  res.json({ success: true, coupon, discount });
}));

router.get('/', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  res.json({ success: true, coupons });
}));

router.post('/', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const coupon = await Coupon.create(req.body);
  res.status(201).json({ success: true, coupon });
}));

router.put('/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json({ success: true, coupon });
}));

router.delete('/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  await Coupon.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Coupon deleted' });
}));

export default router;
