import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { Resend } from 'resend';
import { pool } from '../db';

const router = Router();
const resend = new Resend(process.env.RESEND_API_KEY);
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

// ─── Register ─────────────────────────────────────────────────
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ message: 'Name, email and password are required.' });

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0)
      return res.status(409).json({ message: 'An account with this email already exists.' });

    const hashed = await bcrypt.hash(password, 12);

    // Generate verification token
    const verifyToken = crypto.randomBytes(32).toString('hex');
    const verifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const result = await pool.query(
      `INSERT INTO users (name, email, password, email_verified, verify_token, verify_token_expires)
       VALUES ($1, $2, $3, false, $4, $5)
       RETURNING id, name, email, currency, avatar_url, email_verified, created_at`,
      [name, email, hashed, verifyToken, verifyExpires]
    );
    const user = formatUser(result.rows[0]);

    // Send verification email
    const verifyUrl = `${FRONTEND_URL}/verify-email?token=${verifyToken}`;
    await resend.emails.send({
      from: 'FinTrack <onboarding@resend.dev>',
      to: email,
      subject: 'Verify your FinTrack account',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
          <h2 style="color: #10b981;">Welcome to FinTrack, ${name}! 👋</h2>
          <p>Thanks for signing up. Please verify your email address to activate your account.</p>
          <a href="${verifyUrl}" 
             style="display: inline-block; background: #10b981; color: white; padding: 12px 24px; 
                    border-radius: 8px; text-decoration: none; font-weight: bold; margin: 16px 0;">
            Verify Email Address
          </a>
          <p style="color: #888; font-size: 14px;">This link expires in 24 hours.</p>
          <p style="color: #888; font-size: 14px;">If you didn't create an account, you can ignore this email.</p>
        </div>
      `,
    });

    // Return token so user can be auto-logged in (but email_verified = false)
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, { expiresIn: '30d' });
    await logActivity(user.id, 'REGISTER', 'auth', `${name} registered`);

    res.status(201).json({
      token,
      user,
      message: 'Account created! Please check your email to verify your account.',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ─── Verify Email ─────────────────────────────────────────────
router.post('/verify-email', async (req: Request, res: Response) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ message: 'Token is required.' });

    const result = await pool.query(
      `SELECT id FROM users 
       WHERE verify_token = $1 AND verify_token_expires > NOW() AND email_verified = false`,
      [token]
    );

    if (!result.rows.length)
      return res.status(400).json({ message: 'Invalid or expired verification link.' });

    await pool.query(
      `UPDATE users SET email_verified = true, verify_token = NULL, verify_token_expires = NULL
       WHERE id = $1`,
      [result.rows[0].id]
    );

    res.json({ message: 'Email verified successfully! You can now log in.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ─── Resend Verification ───────────────────────────────────────
router.post('/resend-verification', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required.' });

    const result = await pool.query(
      'SELECT id, name, email_verified FROM users WHERE email = $1',
      [email]
    );
    if (!result.rows.length)
      return res.json({ message: 'If this email exists, a verification link has been sent.' });

    const user = result.rows[0];
    if (user.email_verified)
      return res.status(400).json({ message: 'This email is already verified.' });

    const verifyToken = crypto.randomBytes(32).toString('hex');
    const verifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await pool.query(
      'UPDATE users SET verify_token=$1, verify_token_expires=$2 WHERE id=$3',
      [verifyToken, verifyExpires, user.id]
    );

    const verifyUrl = `${FRONTEND_URL}/verify-email?token=${verifyToken}`;
    await resend.emails.send({
      from: 'FinTrack <onboarding@resend.dev>',
      to: email,
      subject: 'Verify your FinTrack account',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
          <h2 style="color: #10b981;">Verify your email</h2>
          <p>Click the button below to verify your FinTrack account.</p>
          <a href="${verifyUrl}"
             style="display: inline-block; background: #10b981; color: white; padding: 12px 24px;
                    border-radius: 8px; text-decoration: none; font-weight: bold; margin: 16px 0;">
            Verify Email Address
          </a>
          <p style="color: #888; font-size: 14px;">This link expires in 24 hours.</p>
        </div>
      `,
    });

    res.json({ message: 'Verification email sent! Please check your inbox.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ─── Login ────────────────────────────────────────────────────
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: 'Email and password are required.' });

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (!result.rows.length)
      return res.status(401).json({ message: 'No account found with this email.' });

    const row = result.rows[0];
    const valid = await bcrypt.compare(password, row.password);
    if (!valid) return res.status(401).json({ message: 'Incorrect password.' });

    if (!row.email_verified)
      return res.status(403).json({ message: 'Please verify your email before logging in.' });

    const user = formatUser(row);
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, { expiresIn: '30d' });

    await logActivity(user.id, 'LOGIN', 'auth', `${user.name} logged in`);
    res.json({ token, user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ─── Forgot Password ──────────────────────────────────────────
router.post('/forgot-password', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required.' });

    const result = await pool.query('SELECT id, name FROM users WHERE email=$1', [email]);
    if (!result.rows.length)
      return res.json({ message: 'If this email exists, a reset link has been sent.' });

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await pool.query(
      'UPDATE users SET reset_token=$1, reset_token_expires=$2 WHERE id=$3',
      [resetToken, resetExpires, result.rows[0].id]
    );

    const resetUrl = `${FRONTEND_URL}/reset-password?token=${resetToken}`;
    await resend.emails.send({
      from: 'FinTrack <onboarding@resend.dev>',
      to: email,
      subject: 'Reset your FinTrack password',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
          <h2 style="color: #10b981;">Reset your password</h2>
          <p>You requested a password reset for your FinTrack account.</p>
          <a href="${resetUrl}"
             style="display: inline-block; background: #10b981; color: white; padding: 12px 24px;
                    border-radius: 8px; text-decoration: none; font-weight: bold; margin: 16px 0;">
            Reset Password
          </a>
          <p style="color: #888; font-size: 14px;">This link expires in 1 hour.</p>
          <p style="color: #888; font-size: 14px;">If you didn't request this, you can ignore this email.</p>
        </div>
      `,
    });

    res.json({ message: 'If this email exists, a reset link has been sent.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ─── Validate Reset Token ─────────────────────────────────────
router.post('/validate-reset-token', async (req: Request, res: Response) => {
  try {
    const { token } = req.body;
    const result = await pool.query(
      'SELECT id FROM users WHERE reset_token=$1 AND reset_token_expires > NOW()',
      [token]
    );
    res.json({ valid: result.rows.length > 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ─── Reset Password ───────────────────────────────────────────
router.post('/reset-password', async (req: Request, res: Response) => {
  try {
    const { token, password } = req.body;
    const result = await pool.query(
      'SELECT id FROM users WHERE reset_token=$1 AND reset_token_expires > NOW()',
      [token]
    );
    if (!result.rows.length)
      return res.status(400).json({ message: 'Invalid or expired reset link.' });

    const hashed = await bcrypt.hash(password, 12);
    await pool.query(
      'UPDATE users SET password=$1, reset_token=NULL, reset_token_expires=NULL WHERE id=$2',
      [hashed, result.rows[0].id]
    );

    res.json({ message: 'Password reset successfully.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ─── Helpers ──────────────────────────────────────────────────
function formatUser(row: Record<string, unknown>) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    currency: row.currency || 'USD',
    avatarUrl: row.avatar_url || null,
    emailVerified: row.email_verified,
    createdAt: row.created_at,
  };
}

async function logActivity(userId: string, action: string, entity: string, description: string) {
  try {
    await pool.query(
      'INSERT INTO activity_logs (user_id, action, entity, description) VALUES ($1, $2, $3, $4)',
      [userId, action, entity, description]
    );
  } catch { /* ignore */ }
}

export default router;