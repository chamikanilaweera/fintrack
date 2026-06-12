import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../db';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT id, name, email, currency, avatar_url, email_verified, created_at FROM users WHERE id=$1',
      [req.userId]
    );
    if (!result.rows.length) return res.status(404).json({ message: 'User not found.' });
    res.json(formatUser(result.rows[0]));
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.put('/', async (req: AuthRequest, res: Response) => {
  try {
    const { name, email, currency } = req.body;
    const result = await pool.query(
      'UPDATE users SET name=$1, email=$2, currency=$3, updated_at=NOW() WHERE id=$4 RETURNING id, name, email, currency, avatar_url, email_verified, created_at',
      [name, email, currency || 'USD', req.userId]
    );
    if (!result.rows.length) return res.status(404).json({ message: 'User not found.' });
    await log(req.userId!, 'PROFILE_UPDATED', 'profile', 'Profile updated');
    res.json(formatUser(result.rows[0]));
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.post('/change-password', async (req: AuthRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const result = await pool.query('SELECT password FROM users WHERE id=$1', [req.userId]);
    if (!result.rows.length) return res.status(404).json({ message: 'User not found.' });

    const valid = await bcrypt.compare(currentPassword, result.rows[0].password);
    if (!valid) return res.status(400).json({ message: 'Current password is incorrect.' });

    const hashed = await bcrypt.hash(newPassword, 12);
    await pool.query('UPDATE users SET password=$1, updated_at=NOW() WHERE id=$2', [hashed, req.userId]);
    res.json({ message: 'Password changed successfully.' });
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

// Avatar — store as base64 in DB
router.post('/avatar', async (req: AuthRequest, res: Response) => {
  try {
    const { image } = req.body;
    const result = await pool.query(
      'UPDATE users SET avatar_url=$1, updated_at=NOW() WHERE id=$2 RETURNING id, name, email, currency, avatar_url, email_verified, created_at',
      [image, req.userId]
    );
    await log(req.userId!, 'AVATAR_UPLOADED', 'avatar', 'Avatar updated');
    res.json(formatUser(result.rows[0]));
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.delete('/avatar', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'UPDATE users SET avatar_url=NULL, updated_at=NOW() WHERE id=$1 RETURNING id, name, email, currency, avatar_url, email_verified, created_at',
      [req.userId]
    );
    await log(req.userId!, 'AVATAR_DELETED', 'avatar', 'Avatar removed');
    res.json(formatUser(result.rows[0]));
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

// Widget preferences
router.get('/widgets', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT hidden FROM widget_preferences WHERE user_id=$1',
      [req.userId]
    );
    res.json({ preferences: result.rows.length ? { hidden: result.rows[0].hidden } : null });
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.post('/widgets', async (req: AuthRequest, res: Response) => {
  try {
    const { hidden } = req.body;
    await pool.query(
      `INSERT INTO widget_preferences (user_id, hidden) VALUES ($1, $2)
       ON CONFLICT (user_id) DO UPDATE SET hidden=$2, updated_at=NOW()`,
      [req.userId, hidden]
    );
    res.json({ message: 'Saved.', preferences: { hidden } });
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

// Activity
router.get('/activity', async (req: AuthRequest, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = parseInt(req.query.offset as string) || 0;
    const action = req.query.action as string | undefined;

    let query = 'SELECT * FROM activity_logs WHERE user_id=$1';
    const params: unknown[] = [req.userId];
    if (action) { query += ' AND action=$2'; params.push(action); }
    query += ' ORDER BY created_at DESC';

    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*)');
    const [logs, count] = await Promise.all([
      pool.query(query + ` LIMIT ${limit} OFFSET ${offset}`, params),
      pool.query(countQuery, params),
    ]);

    res.json({
      logs: logs.rows.map(r => ({
        id: r.id, userId: r.user_id, action: r.action, entity: r.entity,
        entityId: r.entity_id, description: r.description, createdAt: r.created_at,
      })),
      total: parseInt(count.rows[0].count),
      limit, offset,
    });
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

function formatUser(row: Record<string, unknown>) {
  return {
    id: row.id, name: row.name, email: row.email,
    currency: row.currency || 'USD', avatarUrl: row.avatar_url || null,
    emailVerified: row.email_verified, createdAt: row.created_at,
  };
}

async function log(userId: string, action: string, entity: string, description: string) {
  try {
    await pool.query(
      'INSERT INTO activity_logs (user_id, action, entity, description) VALUES ($1,$2,$3,$4)',
      [userId, action, entity, description]
    );
  } catch { /* ignore */ }
}

export default router;
