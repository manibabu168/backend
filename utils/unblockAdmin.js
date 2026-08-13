import dotenv from 'dotenv';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';

dotenv.config();
await connectDB();

const result = await User.updateMany(
  { name: 'Admin User' },
  { $set: { isBlocked: false } }
);``

console.log(`✅ Unblocked ${result.modifiedCount} admin user(s)`);
process.exit(0);
