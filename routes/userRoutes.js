import express from 'express';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadAvatar } from '../config/cloudinary.js';

const router = express.Router();

router.get('/profile', protect, asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
}));

router.put('/profile', protect, asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const user = await User.findByIdAndUpdate(req.user._id, { name, phone }, { new: true });
  res.json({ success: true, user });
}));

router.post('/avatar', protect, uploadAvatar, asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.user._id, { avatar: req.file.path }, { new: true });
  res.json({ success: true, avatar: user.avatar });
}));

router.post('/address', protect, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (req.body.isDefault) user.addresses.forEach(a => a.isDefault = false);
  user.addresses.push(req.body);
  await user.save();
  res.json({ success: true, addresses: user.addresses });
}));

router.delete('/address/:addressId', protect, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.addresses = user.addresses.filter(a => a._id.toString() !== req.params.addressId);
  await user.save();
  res.json({ success: true, addresses: user.addresses });
}));

// Admin
router.get('/', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search } = req.query;
  const query = {};
  if (search) query.$or = [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }];
  const [users, total] = await Promise.all([
    User.find(query).sort({ createdAt: -1 }).skip((+page - 1) * +limit).limit(+limit),
    User.countDocuments(query),
  ]);
  res.json({ success: true, users, total });
}));

router.put('/:id/block', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { isBlocked: req.body.isBlocked }, { new: true });
  res.json({ success: true, user });
}));

router.delete('/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  await User.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'User deleted' });
}));

export default router;

router.post('/newsletter', asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) { res.status(400); throw new Error('Email required'); }
  await User.findOneAndUpdate({ email }, { newsletterSubscribed: true }, { upsert: false });
  res.json({ success: true, message: 'Subscribed!' });
}));
