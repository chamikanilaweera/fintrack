import { Router, Response } from 'express';
import { pool } from '../db';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT * FROM incomes WHERE user_id = $1 ORDER BY date DESC, created_at DESC',
      [req.userId]
    );
    res.json(result.rows.map(formatIncome));
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { source, amount, date, description, recurring } = req.body;
    if (!source || !amount || !date)
      return res.status(400).json({ message: 'Source, amount and date are required.' });

    const result = await pool.query(
      `INSERT INTO incomes (user_id, source, amount, date, description, recurring)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [req.userId, source, amount, date, description || null, recurring || null]
    );
    await log(req.userId!, 'INCOME_CREATED', 'income', `Added income: ${source} — ${amount}`, result.rows[0].id);
    res.status(201).json(formatIncome(result.rows[0]));
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { source, amount, date, description, recurring } = req.body;
    const result = await pool.query(
      `UPDATE incomes SET source=$1, amount=$2, date=$3, description=$4, recurring=$5, updated_at=NOW()
       WHERE id=$6 AND user_id=$7 RETURNING *`,
      [source, amount, date, description || null, recurring || null, req.params.id, req.userId]
    );
    if (!result.rows.length) return res.status(404).json({ message: 'Income not found.' });
    await log(req.userId!, 'INCOME_UPDATED', 'income', `Updated income: ${source}`, req.params.id);
    res.json(formatIncome(result.rows[0]));
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'DELETE FROM incomes WHERE id=$1 AND user_id=$2 RETURNING id',
      [req.params.id, req.userId]
    );
    if (!result.rows.length) return res.status(404).json({ message: 'Income not found.' });
    await log(req.userId!, 'INCOME_DELETED', 'income', 'Deleted income record', req.params.id);
    res.json({ message: 'Income deleted.' });
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.post('/generate-recurring', async (_req: AuthRequest, res: Response) => {
  res.json({ created: 0 });
});

function formatIncome(row: Record<string, unknown>) {
  return {
    id: row.id, userId: row.user_id, source: row.source,
    amount: parseFloat(row.amount as string), date: (row.date as Date).toISOString().slice(0, 10),
    description: row.description || null, recurring: row.recurring || null,
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

async function log(userId: string, action: string, entity: string, description: string, entityId?: string) {
  try {
    await pool.query(
      'INSERT INTO activity_logs (user_id, action, entity, entity_id, description) VALUES ($1,$2,$3,$4,$5)',
      [userId, action, entity, entityId || null, description]
    );
  } catch { /* ignore */ }
}

export default router;
