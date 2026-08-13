// categoryRoutes.js
import express from 'express';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { Category } from '../models/index.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const categoryRouter = express.Router();

categoryRouter.get('/', asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
  res.json({ success: true, categories });
}));

categoryRouter.post('/', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const category = await Category.create(req.body);
  res.status(201).json({ success: true, category });
}));

categoryRouter.put('/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json({ success: true, category });
}));

categoryRouter.delete('/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  await Category.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Category deleted' });
}));

export { categoryRouter as default };
