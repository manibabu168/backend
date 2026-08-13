// ─── authRoutes.js ───────────────────────────────────────────
import express from 'express';
import {
  register, login, logout, refreshToken, verifyEmail,
  forgotPassword, resetPassword, changePassword, getMe,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const authRouter = express.Router();
authRouter.post('/register', register);
authRouter.post('/login', login);
authRouter.post('/logout', logout);
authRouter.post('/refresh-token', refreshToken);
authRouter.get('/verify-email', verifyEmail);
authRouter.post('/forgot-password', forgotPassword);
authRouter.post('/reset-password', resetPassword);
authRouter.put('/change-password', protect, changePassword);
authRouter.get('/me', protect, getMe);

export default authRouter;
