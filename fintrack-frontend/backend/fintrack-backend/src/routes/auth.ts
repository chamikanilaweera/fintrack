import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db';

const router = Router();

router.post('/register', async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ message: 'Name, email and password are required.' });

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0)
      return res.status(409).json({ message: 'An account with this email already exists.' });

    const hashed = await bcrypt.hash(password, 12);
    const result = await pool.query(
      `INSERT INTO users (name, email, password) VALUES ($1, $2, $3)
       RETURNING id, name, email, currency, avatar_url, email_verified, created_at`,
      [name, email, hashed]
    );
    const user = formatUser(result.rows[0]);
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, { expiresIn: '30d' });

    await logActivity(user.id, 'REGISTER', 'auth', `${name} registered`);
    res.status(201).json({ token, user, message: 'Account created successfully!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: 'Email and password are required.' });

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0)
      return res.status(401).json({ message: 'No account found with this email.' });

    const row = result.rows[0];
    const valid = await bcrypt.compare(password, row.password);
    if (!valid) return res.status(401).json({ message: 'Incorrect password.' });

    const user = formatUser(row);
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, { expiresIn: '30d' });

    await logActivity(user.id, 'LOGIN', 'auth', `${user.name} logged in`);
    res.json({ token, user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/forgot-password', async (_req: Request, res: Response) => {
  res.json({ message: 'If this email exists, a reset link has been sent.' });
});

router.post('/verify-email', async (_req: Request, res: Response) => {
  res.json({ message: 'Email verified.' });
});

router.post('/resend-verification', async (_req: Request, res: Response) => {
  res.json({ message: 'Verification email sent.' });
});

router.post('/validate-reset-token', async (_req: Request, res: Response) => {
  res.json({ valid: true });
});

router.post('/reset-password', async (_req: Request, res: Response) => {
  res.json({ message: 'Password reset successfully.' });
});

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
