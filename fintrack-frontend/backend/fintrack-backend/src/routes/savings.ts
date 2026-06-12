import { Router, Response } from 'express';
import { pool } from '../db';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// Auto-calculate currentAmount from net savings
async function getGoalsWithProgress(userId: string) {
  const goals = await pool.query(
    'SELECT * FROM savings_goals WHERE user_id=$1 ORDER BY created_at ASC',
    [userId]
  );
  if (!goals.rows.length) return [];

  // Total income and expenses
  const incomeRes = await pool.query(
    'SELECT COALESCE(SUM(amount),0) as total FROM incomes WHERE user_id=$1',
    [userId]
  );
  const expenseRes = await pool.query(
    'SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE user_id=$1',
    [userId]
  );
  const totalIncome = parseFloat(incomeRes.rows[0].total);
  const totalExpenses = parseFloat(expenseRes.rows[0].total);
  const netSavings = Math.max(0, totalIncome - totalExpenses);

  // Distribute proportionally by target
  const totalTarget = goals.rows.reduce((s: number, g: Record<string, unknown>) => s + parseFloat(g.target_amount as string), 0);

  return goals.rows.map((g: Record<string, unknown>) => {
    const target = parseFloat(g.target_amount as string);
    const share = totalTarget > 0 ? (target / totalTarget) * netSavings : 0;
    const currentAmount = Math.min(target, Math.round(share * 100) / 100);
    return formatGoal(g, currentAmount);
  });
}

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const goals = await getGoalsWithProgress(req.userId!);
    res.json(goals);
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { name, targetAmount, deadline } = req.body;
    if (!name || !targetAmount)
      return res.status(400).json({ message: 'Name and target amount are required.' });

    const result = await pool.query(
      'INSERT INTO savings_goals (user_id, name, target_amount, deadline) VALUES ($1,$2,$3,$4) RETURNING *',
      [req.userId, name, targetAmount, deadline || null]
    );
    res.status(201).json(formatGoal(result.rows[0], 0));
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { name, targetAmount, deadline } = req.body;
    const result = await pool.query(
      `UPDATE savings_goals SET name=$1, target_amount=$2, deadline=$3, updated_at=NOW()
       WHERE id=$4 AND user_id=$5 RETURNING *`,
      [name, targetAmount, deadline || null, req.params.id, req.userId]
    );
    if (!result.rows.length) return res.status(404).json({ message: 'Goal not found.' });
    res.json(formatGoal(result.rows[0], 0));
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'DELETE FROM savings_goals WHERE id=$1 AND user_id=$2 RETURNING id',
      [req.params.id, req.userId]
    );
    if (!result.rows.length) return res.status(404).json({ message: 'Goal not found.' });
    res.json({ message: 'Goal deleted.' });
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

function formatGoal(row: Record<string, unknown>, currentAmount: number) {
  return {
    id: row.id, userId: row.user_id, name: row.name,
    targetAmount: parseFloat(row.target_amount as string),
    currentAmount,
    deadline: row.deadline ? (row.deadline as Date).toISOString().slice(0, 10) : null,
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

export default router;
