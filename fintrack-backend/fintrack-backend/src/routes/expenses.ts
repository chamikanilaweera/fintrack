import { Router, Response } from 'express';
import { pool } from '../db';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get('/categories', async (_req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query('SELECT id, name FROM categories ORDER BY name');
    res.json(result.rows);
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      `SELECT e.*, c.id as cat_id, c.name as cat_name
       FROM expenses e JOIN categories c ON e.category_id = c.id
       WHERE e.user_id = $1 ORDER BY e.date DESC, e.created_at DESC`,
      [req.userId]
    );
    res.json(result.rows.map(formatExpense));
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { title, amount, categoryId, date, description, recurring } = req.body;
    if (!title || !amount || !categoryId || !date)
      return res.status(400).json({ message: 'Title, amount, category and date are required.' });

    const result = await pool.query(
      `INSERT INTO expenses (user_id, category_id, title, amount, date, description, recurring)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [req.userId, categoryId, title, amount, date, description || null, recurring || null]
    );
    const cat = await pool.query('SELECT id, name FROM categories WHERE id=$1', [categoryId]);
    const expense = { ...formatExpenseRaw(result.rows[0]), category: cat.rows[0] };
    await log(req.userId!, 'EXPENSE_CREATED', 'expense', `Added expense: ${title} — ${amount}`, result.rows[0].id);
    res.status(201).json(expense);
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { title, amount, categoryId, date, description, recurring } = req.body;
    const result = await pool.query(
      `UPDATE expenses SET title=$1, amount=$2, category_id=$3, date=$4, description=$5, recurring=$6, updated_at=NOW()
       WHERE id=$7 AND user_id=$8 RETURNING *`,
      [title, amount, categoryId, date, description || null, recurring || null, req.params.id, req.userId]
    );
    if (!result.rows.length) return res.status(404).json({ message: 'Expense not found.' });
    const cat = await pool.query('SELECT id, name FROM categories WHERE id=$1', [categoryId]);
    await log(req.userId!, 'EXPENSE_UPDATED', 'expense', `Updated expense: ${title}`, req.params.id);
    res.json({ ...formatExpenseRaw(result.rows[0]), category: cat.rows[0] });
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'DELETE FROM expenses WHERE id=$1 AND user_id=$2 RETURNING id',
      [req.params.id, req.userId]
    );
    if (!result.rows.length) return res.status(404).json({ message: 'Expense not found.' });
    await log(req.userId!, 'EXPENSE_DELETED', 'expense', 'Deleted expense', req.params.id);
    res.json({ message: 'Expense deleted.' });
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.post('/generate-recurring', async (_req, res) => { res.json({ created: 0 }); });

function formatExpense(row: Record<string, unknown>) {
  return {
    ...formatExpenseRaw(row),
    category: { id: row.cat_id, name: row.cat_name },
  };
}

function formatExpenseRaw(row: Record<string, unknown>) {
  return {
    id: row.id, userId: row.user_id, categoryId: row.category_id,
    title: row.title, amount: parseFloat(row.amount as string),
    date: (row.date as Date).toISOString().slice(0, 10),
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
