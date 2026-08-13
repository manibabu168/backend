import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});

const emailTemplate = (title, content) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Georgia', serif; background: #F8FFF8; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 8px 32px rgba(0,0,0,0.08); }
    .header { background: linear-gradient(135deg, #2E7D32, #388E3C); padding: 32px; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 24px; }
    .header p { color: #A5D6A7; margin: 4px 0 0; }
    .body { padding: 32px; color: #263238; line-height: 1.6; }
    .btn { display: inline-block; padding: 14px 32px; background: #2E7D32; color: white; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 16px 0; }
    .footer { background: #F8FFF8; padding: 20px; text-align: center; color: #78909C; font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🌿 AyurVeda Shop</h1>
      <p>Ancient Wisdom, Modern Wellness</p>
    </div>
    <div class="body">
      <h2>${title}</h2>
      ${content}
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} AyurVeda Shop. All rights reserved.</p>
      <p>If you didn't request this, please ignore this email.</p>
    </div>
  </div>
</body>
</html>`;

export const sendVerificationEmail = async (email, name, token) => {
  const verifyUrl = `${process.env.APP_URL}/verify-email?token=${token}`;
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: 'Verify Your Email - AyurVeda Shop',
    html: emailTemplate('Welcome to AyurVeda Shop!', `
      <p>Hello <strong>${name}</strong>,</p>
      <p>Thank you for joining our wellness community. Please verify your email to get started.</p>
      <a href="${verifyUrl}" class="btn">Verify Email</a>
      <p>This link expires in 24 hours.</p>
    `),
  });
};

export const sendPasswordResetEmail = async (email, name, token) => {
  const resetUrl = `${process.env.APP_URL}/reset-password?token=${token}`;
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: 'Password Reset - AyurVeda Shop',
    html: emailTemplate('Reset Your Password', `
      <p>Hello <strong>${name}</strong>,</p>
      <p>We received a request to reset your password.</p>
      <a href="${resetUrl}" class="btn">Reset Password</a>
      <p>This link expires in 1 hour. If you didn't request this, ignore this email.</p>
    `),
  });
};

export const sendOrderConfirmationEmail = async (email, name, order) => {
  const itemsHtml = order.items.map(i => `
    <tr>
      <td style="padding:8px;border-bottom:1px solid #eee">${i.name}</td>
      <td style="padding:8px;border-bottom:1px solid #eee;text-align:center">${i.quantity}</td>
      <td style="padding:8px;border-bottom:1px solid #eee;text-align:right">₹${i.price}</td>
    </tr>
  `).join('');

  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: `Order Confirmed #${order.orderNumber} - AyurVeda Shop`,
    html: emailTemplate('Order Confirmed!', `
      <p>Hello <strong>${name}</strong>,</p>
      <p>Your order <strong>#${order.orderNumber}</strong> has been confirmed!</p>
      <table width="100%" style="border-collapse:collapse;margin:16px 0">
        <tr style="background:#F8FFF8"><th style="padding:8px;text-align:left">Product</th><th style="padding:8px">Qty</th><th style="padding:8px;text-align:right">Price</th></tr>
        ${itemsHtml}
        <tr><td colspan="2" style="padding:8px;text-align:right"><strong>Total:</strong></td><td style="padding:8px;text-align:right"><strong>₹${order.pricing.total}</strong></td></tr>
      </table>
      <p>We'll notify you when your order ships. Estimated delivery: 5-7 business days.</p>
    `),
  });
};
