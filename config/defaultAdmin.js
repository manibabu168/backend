import dotenv from 'dotenv';

dotenv.config();

export const DEFAULT_ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@ayurveda.com';
export const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@123';
