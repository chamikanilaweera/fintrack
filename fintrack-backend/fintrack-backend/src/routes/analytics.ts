import { Router, Response } from 'express';
import { pool } from '../db';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get('/summary', async (req: AuthRequest, res: Response) => {
  try {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const m = d.getMonth() + 1;
      const y = d.getFullYear();
      const label = d.toLocaleString('default', { month: 'short', year: '2-digit' });

      const [incR, expR] = await Promise.all([
        pool.query(`SELECT COALESCE(SUM(amount),0) as total FROM incomes WHERE user_id=$1 AND EXTRACT(MONTH FROM date)=$2 AND EXTRACT(YEAR FROM date)=$3`, [req.userId, m, y]),
        pool.query(`SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE user_id=$1 AND EXTRACT(MONTH FROM date)=$2 AND EXTRACT(YEAR FROM date)=$3`, [req.userId, m, y]),
      ]);
      const income = parseFloat(incR.rows[0].total);
      const expenses = parseFloat(expR.rows[0].total);
      months.push({ label, income, expenses, savings: income - expenses });
    }

    const catR = await pool.query(
      `SELECT c.name, COALESCE(SUM(e.amount),0) as total
       FROM expenses e JOIN categories c ON e.category_id=c.id
       WHERE e.user_id=$1 GROUP BY c.name ORDER BY total DESC`,
      [req.userId]
    );

    res.json({
      summary: months,
      categoryBreakdown: catR.rows.map(r => ({ name: r.name, total: parseFloat(r.total) })),
    });
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.get('/health', async (req: AuthRequest, res: Response) => {
  try {
    const now = new Date();
    const m = now.getMonth() + 1;
    const y = now.getFullYear();

    const [incR, expR, budR, goalR] = await Promise.all([
      pool.query(`SELECT COALESCE(SUM(amount),0) as total FROM incomes WHERE user_id=$1 AND EXTRACT(MONTH FROM date)=$2 AND EXTRACT(YEAR FROM date)=$3`, [req.userId, m, y]),
      pool.query(`SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE user_id=$1 AND EXTRACT(MONTH FROM date)=$2 AND EXTRACT(YEAR FROM date)=$3`, [req.userId, m, y]),
      pool.query(`SELECT b.category_id, b.monthly_limit, COALESCE(SUM(e.amount),0) as used FROM budgets b LEFT JOIN expenses e ON e.category_id=b.category_id AND e.user_id=b.user_id AND EXTRACT(MONTH FROM e.date)=$2 AND EXTRACT(YEAR FROM e.date)=$3 WHERE b.user_id=$1 GROUP BY b.id`, [req.userId, m, y]),
      pool.query(`SELECT target_amount FROM savings_goals WHERE user_id=$1`, [req.userId]),
    ]);

    const mInc = parseFloat(incR.rows[0].total);
    const mExp = parseFloat(expR.rows[0].total);
    const savingsRate = mInc > 0 ? (mInc - mExp) / mInc : 0;
    const savingsScore = Math.min(40, Math.round(savingsRate * 100));

    const overBudget = budR.rows.filter((b: Record<string, unknown>) => parseFloat(b.used as string) > parseFloat(b.monthly_limit as string)).length;
    const budgetScore = budR.rows.length === 0 ? 10 : Math.max(0, 30 - overBudget * 10);
    const goalScore = goalR.rows.length === 0 ? 5 : 15;
    const habitScore = mInc > 0 && mExp > 0 ? 10 : mInc > 0 ? 5 : 2;
    const score = Math.round(savingsScore + budgetScore + goalScore + habitScore);

    const recommendations: string[] = [];
    if (savingsRate < 0.2) recommendations.push('Try to save at least 20% of your monthly income.');
    if (budR.rows.length === 0) recommendations.push('Set monthly budgets to better control your spending.');
    if (goalR.rows.length === 0) recommendations.push('Create a savings goal to stay motivated.');
    if (mExp > mInc) recommendations.push('Your expenses exceed income this month — review non-essentials.');

    res.json({ score, breakdown: { savingsScore, budgetScore, goalScore, habitScore }, recommendations });
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.get('/insights', async (req: AuthRequest, res: Response) => {
  try {
    const now = new Date();
    const m = now.getMonth() + 1;
    const y = now.getFullYear();
    const pm = m === 1 ? 12 : m - 1;
    const py = m === 1 ? y - 1 : y;

    const [mIncR, mExpR, pExpR] = await Promise.all([
      pool.query(`SELECT COALESCE(SUM(amount),0) as total FROM incomes WHERE user_id=$1 AND EXTRACT(MONTH FROM date)=$2 AND EXTRACT(YEAR FROM date)=$3`, [req.userId, m, y]),
      pool.query(`SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE user_id=$1 AND EXTRACT(MONTH FROM date)=$2 AND EXTRACT(YEAR FROM date)=$3`, [req.userId, m, y]),
      pool.query(`SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE user_id=$1 AND EXTRACT(MONTH FROM date)=$2 AND EXTRACT(YEAR FROM date)=$3`, [req.userId, pm, py]),
    ]);

    const mInc = parseFloat(mIncR.rows[0].total);
    const mExp = parseFloat(mExpR.rows[0].total);
    const pExp = parseFloat(pExpR.rows[0].total);
    const insights = [];

    if (mInc > 0) insights.push({ type: 'positive', message: `You've earned ${mInc.toFixed(2)} this month.` });
    if (mExp < pExp && pExp > 0) insights.push({ type: 'positive', message: `Expenses down ${Math.round((1 - mExp / pExp) * 100)}% vs last month. Great job!` });
    if (mExp > pExp && pExp > 0) insights.push({ type: 'warning', message: `Expenses up ${Math.round((mExp / pExp - 1) * 100)}% compared to last month.` });
    if (mInc > 0 && mExp < mInc) insights.push({ type: 'positive', message: `Savings rate: ${Math.round((1 - mExp / mInc) * 100)}% — you're on track!` });
    if (mInc > 0 && mExp >= mInc) insights.push({ type: 'warning', message: 'Spending equals or exceeds income this month.' });

    res.json({ insights: insights.slice(0, 4) });
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

router.get('/report', async (req: AuthRequest, res: Response) => {
  try {
    const { type, year, month } = req.query;
    const y = parseInt(year as string);
    const m = month ? parseInt(month as string) : undefined;

    let incWhere = `user_id=$1 AND EXTRACT(YEAR FROM date)=$2`;
    let expWhere = `e.user_id=$1 AND EXTRACT(YEAR FROM e.date)=$2`;
    const params: unknown[] = [req.userId, y];

    if (type === 'monthly' && m !== undefined) {
      incWhere += ` AND EXTRACT(MONTH FROM date)=$3`;
      expWhere += ` AND EXTRACT(MONTH FROM e.date)=$3`;
      params.push(m);
    }

    const [incR, expR] = await Promise.all([
      pool.query(`SELECT * FROM incomes WHERE ${incWhere} ORDER BY date DESC`, params),
      pool.query(`SELECT e.*, c.id as cat_id, c.name as cat_name FROM expenses e JOIN categories c ON e.category_id=c.id WHERE ${expWhere} ORDER BY e.date DESC`, params),
    ]);

    const totalIncome = incR.rows.reduce((s: number, r: Record<string, unknown>) => s + parseFloat(r.amount as string), 0);
    const totalExpenses = expR.rows.reduce((s: number, r: Record<string, unknown>) => s + parseFloat(r.amount as string), 0);

    const catMap: Record<string, number> = {};
    expR.rows.forEach((r: Record<string, unknown>) => { catMap[r.cat_name as string] = (catMap[r.cat_name as string] || 0) + parseFloat(r.amount as string); });
    const topCategories = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, total]) => ({ name, total, percentage: totalExpenses > 0 ? Math.round(total / totalExpenses * 100) : 0 }));

    res.json({
      totalIncome, totalExpenses, netSavings: totalIncome - totalExpenses, topCategories,
      incomeList: incR.rows, expenseList: expR.rows,
    });
  } catch (err) { console.error(err); res.status(500).json({ message: 'Server error' }); }
});

export default router;
