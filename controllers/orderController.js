import { Order } from '../models/index.js';
import Product from '../models/Product.js';
import { Cart } from '../models/index.js';
import { Coupon } from '../models/index.js';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { sendOrderConfirmationEmail } from '../utils/email.js';

// @POST /api/orders
export const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, billingAddress, paymentMethod, couponCode, notes } = req.body;

  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
  if (!cart || cart.items.length === 0) {
    res.status(400);
    throw new Error('Cart is empty');
  }

  // Verify stock and build items
  const items = [];
  let subtotal = 0;
  for (const item of cart.items) {
    const product = item.product;
    if (!product || product.status !== 'active') {
      res.status(400);
      throw new Error(`${product?.name || 'A product'} is no longer available`);
    }
    if (product.stock < item.quantity) {
      res.status(400);
      throw new Error(`Insufficient stock for ${product.name}`);
    }
    const price = product.discountPrice > 0 ? product.discountPrice : product.price;
    items.push({
      product: product._id,
      name: product.name,
      image: product.images[0]?.url || '',
      quantity: item.quantity,
      price,
    });
    subtotal += price * item.quantity;
  }

  // Apply coupon
  let discount = 0;
  let couponInfo = {};
  if (couponCode) {
    const coupon = await Coupon.findOne({ code: couponCode.toUpperCase(), isActive: true });
    if (coupon && coupon.validTo > new Date() && subtotal >= coupon.minOrderAmount) {
      discount = coupon.type === 'percentage'
        ? Math.min((subtotal * coupon.discount) / 100, coupon.maxDiscount || Infinity)
        : coupon.discount;
      couponInfo = { code: coupon.code, discount };
      coupon.usedCount += 1;
      coupon.usedBy.push(req.user._id);
      await coupon.save();
    }
  }

  const tax = Math.round(subtotal * 0.18); // 18% GST
  const shipping = subtotal > 999 ? 0 : 99;
  const total = subtotal - discount + tax + shipping;

  const order = await Order.create({
    user: req.user._id,
    items,
    shippingAddress,
    billingAddress: billingAddress || shippingAddress,
    pricing: { subtotal, discount, tax, shipping, total },
    coupon: couponInfo,
    payment: { method: paymentMethod || 'cod' },
    notes,
  });

  // Decrement stock
  await Promise.all(
    items.map(item =>
      Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } })
    )
  );

  // Clear cart
  await Cart.findByIdAndDelete(cart._id);

  await sendOrderConfirmationEmail(req.user.email, req.user.name, order);

  res.status(201).json({ success: true, order });
});

// @GET /api/orders/my
export const getMyOrders = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, status } = req.query;
  const query = { user: req.user._id };
  if (status) query.status = status;

  const [orders, total] = await Promise.all([
    Order.find(query)
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .lean(),
    Order.countDocuments(query),
  ]);

  res.json({ success: true, orders, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
});

// @GET /api/orders/:id
export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.id,
    user: req.user.role === 'admin' ? undefined : req.user._id,
  }).populate('user', 'name email');

  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  res.json({ success: true, order });
});

// @PUT /api/orders/:id/cancel
export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }
  if (!['pending', 'confirmed'].includes(order.status)) {
    res.status(400);
    throw new Error('Order cannot be cancelled at this stage');
  }

  order.status = 'cancelled';
  order.cancelledAt = new Date();
  await order.save();

  // Restore stock
  await Promise.all(
    order.items.map(item =>
      Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } })
    )
  );

  res.json({ success: true, order });
});

// ─── Admin ────────────────────────────────────────────────────

// @GET /api/admin/orders
export const getAllOrders = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, search } = req.query;
  const query = {};
  if (status) query.status = status;
  if (search) query.orderNumber = { $regex: search, $options: 'i' };

  const [orders, total] = await Promise.all([
    Order.find(query)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .lean(),
    Order.countDocuments(query),
  ]);

  res.json({ success: true, orders, total, pages: Math.ceil(total / Number(limit)) });
});

// @PUT /api/admin/orders/:id/status
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, trackingNumber, carrier } = req.body;
  const order = await Order.findById(req.params.id);

  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  order.status = status;
  if (status === 'delivered') order.deliveredAt = new Date();
  if (trackingNumber) order.tracking = { trackingNumber, carrier };

  await order.save();
  res.json({ success: true, order });
});
