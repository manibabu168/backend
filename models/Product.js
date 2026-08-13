import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Product name required'], trim: true },
  slug: { type: String, unique: true, lowercase: true },
  description: { type: String, required: true },
  shortDescription: { type: String, maxlength: 200 },
  price: { type: Number, required: true, min: 0 },
  discountPrice: { type: Number, default: 0, min: 0 },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  stock: { type: Number, required: true, default: 0, min: 0 },
  images: [{
    url: { type: String, required: true },
    publicId: String,
    alt: String,
  }],
  ingredients: [{ name: String, description: String }],
  benefits: [String],
  usageInstructions: { type: String },
  weight: { type: String },
  dimensions: { type: String },
  tags: [String],
  ratings: {
    average: { type: Number, default: 0, min: 0, max: 5 },
    count: { type: Number, default: 0 },
  },
  isFeatured: { type: Boolean, default: false },
  isBestSeller: { type: Boolean, default: false },
  status: { type: String, enum: ['active', 'inactive', 'out_of_stock'], default: 'active' },
  seo: {
    metaTitle: String,
    metaDescription: String,
    metaKeywords: [String],
  },
}, { timestamps: true });

// Auto-generate slug
productSchema.pre('save', async function (next) {
  if (this.isModified('name') || this.isNew) {
    const { default: slugify } = await import('slugify');
    this.slug = slugify(this.name, { lower: true, strict: true });
  }
  next();
});

productSchema.index({ name: 'text', description: 'text', tags: 'text' });
productSchema.index({ category: 1, status: 1 });
productSchema.index({ price: 1 });
productSchema.index({ 'ratings.average': -1 });

export default mongoose.model('Product', productSchema);
