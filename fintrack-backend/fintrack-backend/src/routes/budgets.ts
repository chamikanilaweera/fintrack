import { Router, Response } from 'express';
import { pool } from '../db';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    const result = await pool.query(
      `SELECT b.*, c.name as cat_name,
        COALESCE(SUM(e.amount), 0) as used
       FROM budgets b
       JOIN categories c ON b.category_id = c.id
       LEFT JOIN expenses e ON e.category_id = b.category_id
         AND e.user_id = b.user_id
         AND EXTRACT(MONTH FROM e.date) = $2
         AND EXTRACT(YEAR FROM e.date) = $3
       WHERE b.user_id = $1
       GROUP BY b.id, c.name`,
      [req.userId, month, year]
    );
    res.json(result.rows.map(formatBudget));
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { categoryId, monthlyLimit } = req.body;
    if (!categoryId || !monthlyLimit)
      return res.status(400).json({ message: 'Category and monthly limit are required.' });

    const exists = await pool.query(
      'SELECT id FROM budgets WHERE user_id=$1 AND category_id=$2',
      [req.userId, categoryId]
    );
    if (exists.rows.length) return res.status(409).json({ message: 'A budget for this category already exists.' });

    const result = await pool.query(
      'INSERT INTO budgets (user_id, category_id, monthly_limit) VALUES ($1,$2,$3) RETURNING *',
      [req.userId, categoryId, monthlyLimit]
    );
    const cat = await pool.query('SELECT id, name FROM categories WHERE id=$1', [categoryId]);
    await log(req.userId!, 'BUDGET_CREATED', 'budget', `Set budget for ${cat.rows[0]?.name}`, result.rows[0].id);
    res.status(201).json({ ...formatBudgetRaw(result.rows[0]), category: cat.rows[0], used: 0, remaining: monthlyLimit, percentage: 0 });
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { monthlyLimit } = req.body;
    const result = await pool.query(
      'UPDATE budgets SET monthly_limit=$1, updated_at=NOW() WHERE id=$2 AND user_id=$3 RETURNING *',
      [monthlyLimit, req.params.id, req.userId]
    );
    if (!result.rows.length) return res.status(404).json({ message: 'Budget not found.' });
    await log(req.userId!, 'BUDGET_UPDATED', 'budget', 'Updated budget limit', req.params.id);
    res.json(formatBudgetRaw(result.rows[0]));
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'DELETE FROM budgets WHERE id=$1 AND user_id=$2 RETURNING id',
      [req.params.id, req.userId]
    );
    if (!result.rows.length) return res.status(404).json({ message: 'Budget not found.' });
    await log(req.userId!, 'BUDGET_DELETED', 'budget', 'Deleted budget', req.params.id);
    res.json({ message: 'Budget deleted.' });
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

function formatBudget(row: Record<string, unknown>) {
  const limit = parseFloat(row.monthly_limit as string);
  const used = parseFloat(row.used as string);
  return {
    ...formatBudgetRaw(row),
    category: { id: row.category_id, name: row.cat_name },
    used, remaining: limit - used,
    percentage: Math.round((used / limit) * 100),
  };
}

function formatBudgetRaw(row: Record<string, unknown>) {
  return {
    id: row.id, userId: row.user_id, categoryId: row.category_id,
    monthlyLimit: parseFloat(row.monthly_limit as string),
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
