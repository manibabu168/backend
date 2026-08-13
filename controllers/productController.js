import Product from '../models/Product.js';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { deleteFromCloudinary } from '../config/cloudinary.js';

// @GET /api/products
export const getProducts = asyncHandler(async (req, res) => {
  const {
    search, category, minPrice, maxPrice, rating,
    sort = '-createdAt', page = 1, limit = 12,
    featured, bestSeller, status = 'active',
  } = req.query;

  const query = status === 'all' ? {} : { status };

  if (search) {
    query.$text = { $search: search };
  }
  if (category) query.category = category;
  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = Number(minPrice);
    if (maxPrice) query.price.$lte = Number(maxPrice);
  }
  if (rating) query['ratings.average'] = { $gte: Number(rating) };
  if (featured === 'true') query.isFeatured = true;
  if (bestSeller === 'true') query.isBestSeller = true;

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Number(limit));
  const skip = (pageNum - 1) * limitNum;

  const sortMap = {
    'price-asc': { price: 1 },
    'price-desc': { price: -1 },
    'rating': { 'ratings.average': -1 },
    'newest': { createdAt: -1 },
    'popular': { 'ratings.count': -1 },
  };

  const [products, total] = await Promise.all([
    Product.find(query)
      .populate('category', 'name slug')
      .sort(sortMap[sort] || { createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(query),
  ]);

  res.json({
    success: true,
    products,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

// @GET /api/products/:slug
export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug })
    .populate('category', 'name slug')
    .populate({
      path: 'reviews',
      populate: { path: 'user', select: 'name avatar' },
      match: { isApproved: true },
      options: { sort: { createdAt: -1 }, limit: 10 },
    });

  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  res.json({ success: true, product });
});

// @GET /api/products/id/:id
export const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate('category', 'name slug');

  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  res.json({ success: true, product });
});

// @GET /api/products/related/:id
export const getRelatedProducts = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  const related = await Product.find({
    category: product.category,
    _id: { $ne: product._id },
    status: 'active',
  })
    .limit(4)
    .populate('category', 'name slug')
    .lean();

  res.json({ success: true, products: related });
});

// @POST /api/products (admin)
export const createProduct = asyncHandler(async (req, res) => {
  const images = req.files ? req.files.map(f => ({ url: f.path, publicId: f.filename })) : [];

  // Parse boolean strings from FormData
  const body = { ...req.body };
  if (body.isFeatured !== undefined) body.isFeatured = body.isFeatured === 'true';
  if (body.isBestSeller !== undefined) body.isBestSeller = body.isBestSeller === 'true';

  // Reconstruct nested seo object from dot-notation keys
  if (body['seo.metaTitle'] || body['seo.metaDescription']) {
    body.seo = {
      metaTitle: body['seo.metaTitle'] || '',
      metaDescription: body['seo.metaDescription'] || '',
    };
    delete body['seo.metaTitle'];
    delete body['seo.metaDescription'];
  }

  const product = await Product.create({ ...body, images });
  res.status(201).json({ success: true, product });
});

// @PUT /api/products/:id (admin)
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  // Parse boolean strings from FormData
  const body = { ...req.body };
  if (body.isFeatured !== undefined) body.isFeatured = body.isFeatured === 'true';
  if (body.isBestSeller !== undefined) body.isBestSeller = body.isBestSeller === 'true';

  // Reconstruct nested seo object from dot-notation keys
  if (body['seo.metaTitle'] || body['seo.metaDescription']) {
    body.seo = {
      metaTitle: body['seo.metaTitle'] || '',
      metaDescription: body['seo.metaDescription'] || '',
    };
    delete body['seo.metaTitle'];
    delete body['seo.metaDescription'];
  }

  if (req.files?.length > 0) {
    const newImages = req.files.map(f => ({ url: f.path, publicId: f.filename }));
    body.images = [...(product.images || []), ...newImages];
  }

  const updated = await Product.findByIdAndUpdate(req.params.id, body, {
    new: true, runValidators: true,
  });

  res.json({ success: true, product: updated });
});

// @DELETE /api/products/:id (admin)
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  // Delete images from Cloudinary
  await Promise.all(product.images.map(img => img.publicId && deleteFromCloudinary(img.publicId)));
  await product.deleteOne();

  res.json({ success: true, message: 'Product deleted' });
});

// @DELETE /api/products/:id/images/:publicId (admin)
export const deleteProductImage = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  await deleteFromCloudinary(req.params.publicId);
  product.images = product.images.filter(img => img.publicId !== req.params.publicId);
  await product.save();

  res.json({ success: true, product });
});
