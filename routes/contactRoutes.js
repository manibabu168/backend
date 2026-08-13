import express from 'express';
import { Contact } from '../models/index.js';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', asyncHandler(async (req, res) => {
  const contact = await Contact.create(req.body);
  res.status(201).json({ success: true, message: 'Message received! We\'ll get back to you soon.' });
}));

router.get('/', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const contacts = await Contact.find().sort({ createdAt: -1 });
  res.json({ success: true, contacts });
}));

router.put('/:id/status', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const contact = await Contact.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json({ success: true, contact });
}));

export default router;
