import express from 'express';
import { Blog } from '../models/index.js';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadBlogCover } from '../config/cloudinary.js';

const router = express.Router();

router.get('/', asyncHandler(async (req, res) => {
  const { page = 1, limit = 9, tag } = req.query;
  const query = { isPublished: true };
  if (tag) query.tags = tag;
  const [blogs, total] = await Promise.all([
    Blog.find(query).populate('author', 'name avatar').sort({ publishedAt: -1 })
      .skip((+page - 1) * +limit).limit(+limit).lean(),
    Blog.countDocuments(query),
  ]);
  res.json({ success: true, blogs, total, pages: Math.ceil(total / +limit) });
}));

router.get('/:slug', asyncHandler(async (req, res) => {
  const blog = await Blog.findOneAndUpdate(
    { slug: req.params.slug, isPublished: true },
    { $inc: { views: 1 } }, { new: true }
  ).populate('author', 'name avatar');
  if (!blog) { res.status(404); throw new Error('Blog not found'); }
  res.json({ success: true, blog });
}));

router.post('/', protect, authorize('admin'), uploadBlogCover, asyncHandler(async (req, res) => {
  const blogData = { ...req.body, author: req.user._id };
  if (req.file) blogData.coverImage = { url: req.file.path, publicId: req.file.filename };
  if (req.body.isPublished === 'true') blogData.publishedAt = new Date();
  const blog = await Blog.create(blogData);
  res.status(201).json({ success: true, blog });
}));

router.put('/:id', protect, authorize('admin'), uploadBlogCover, asyncHandler(async (req, res) => {
  if (req.file) req.body.coverImage = { url: req.file.path, publicId: req.file.filename };
  const blog = await Blog.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json({ success: true, blog });
}));

router.delete('/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  await Blog.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Blog deleted' });
}));

export default router;
