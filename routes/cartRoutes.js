import express from 'express';
import { Cart } from '../models/index.js';
import Product from '../models/Product.js';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Get cart
router.get('/', protect, asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id })
    .populate('items.product', 'name price discountPrice images stock status slug');
  res.json({ success: true, cart: cart || { items: [] } });
}));

// Add to cart
router.post('/add', protect, asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;

  const product = await Product.findById(productId);
  if (!product || product.status !== 'active') {
    res.status(404);
    throw new Error('Product not available');
  }
  if (product.stock < quantity) {
    res.status(400);
    throw new Error('Insufficient stock');
  }

  const price = product.discountPrice > 0 ? product.discountPrice : product.price;
  let cart = await Cart.findOne({ user: req.user._id });

  if (!cart) {
    cart = await Cart.create({ user: req.user._id, items: [{ product: productId, quantity, price }] });
  } else {
    const itemIndex = cart.items.findIndex(i => i.product.toString() === productId);
    if (itemIndex > -1) {
      cart.items[itemIndex].quantity = Math.min(cart.items[itemIndex].quantity + quantity, product.stock);
    } else {
      cart.items.push({ product: productId, quantity, price });
    }
    await cart.save();
  }

  await cart.populate('items.product', 'name price discountPrice images stock status slug');
  res.json({ success: true, cart });
}));

// Update quantity
router.put('/update/:productId', protect, asyncHandler(async (req, res) => {
  const { quantity } = req.body;
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    res.status(404);
    throw new Error('Cart not found');
  }

  const item = cart.items.find(i => i.product.toString() === req.params.productId);
  if (!item) {
    res.status(404);
    throw new Error('Item not in cart');
  }

  if (quantity <= 0) {
    cart.items = cart.items.filter(i => i.product.toString() !== req.params.productId);
  } else {
    item.quantity = quantity;
  }

  await cart.save();
  await cart.populate('items.product', 'name price discountPrice images stock status slug');
  res.json({ success: true, cart });
}));

// Remove item
router.delete('/remove/:productId', protect, asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    res.status(404);
    throw new Error('Cart not found');
  }
  cart.items = cart.items.filter(i => i.product.toString() !== req.params.productId);
  await cart.save();
  res.json({ success: true, cart });
}));

// Clear cart
router.delete('/clear', protect, asyncHandler(async (req, res) => {
  await Cart.findOneAndDelete({ user: req.user._id });
  res.json({ success: true, message: 'Cart cleared' });
}));

export default router;
