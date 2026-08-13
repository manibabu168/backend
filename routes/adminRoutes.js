import express from 'express';
import User from '../models/User.js';
import Product from '../models/Product.js';
import { Order } from '../models/index.js';
import { asyncHandler } from '../middleware/errorMiddleware.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { getAllOrders, updateOrderStatus } from '../controllers/orderController.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', asyncHandler(async (req, res) => {
  const [totalUsers, totalProducts, orders] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    Product.countDocuments({ status: 'active' }),
    Order.find().lean(),
  ]);

  const totalOrders = orders.length;
  const totalRevenue = orders.filter(o => o.payment.status === 'paid').reduce((s, o) => s + o.pricing.total, 0);
  const recentOrders = await Order.find().sort({ createdAt: -1 }).limit(10).populate('user', 'name email');

  // Monthly revenue (last 6 months)
  const monthlyRevenue = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const start = new Date(d.getFullYear(), d.getMonth(), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    const monthOrders = orders.filter(o => new Date(o.createdAt) >= start && new Date(o.createdAt) <= end && o.payment.status === 'paid');
    monthlyRevenue.push({
      month: start.toLocaleDateString('en', { month: 'short' }),
      revenue: monthOrders.reduce((s, o) => s + o.pricing.total, 0),
      orders: monthOrders.length,
    });
  }

  res.json({ success: true, stats: { totalUsers, totalProducts, totalOrders, totalRevenue }, recentOrders, monthlyRevenue });
}));

router.get('/orders', getAllOrders);
router.put('/orders/:id/status', updateOrderStatus);

export default router;
