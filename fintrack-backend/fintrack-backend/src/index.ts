import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { runMigrations } from './db';

import authRoutes from './routes/auth';
import incomeRoutes from './routes/income';
import expensesRoutes from './routes/expenses';
import budgetsRoutes from './routes/budgets';
import savingsRoutes from './routes/savings';
import profileRoutes from './routes/profile';
import analyticsRoutes from './routes/analytics';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/income', incomeRoutes);
app.use('/api/expenses', expensesRoutes);
app.use('/api/budgets', budgetsRoutes);
app.use('/api/savings', savingsRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/analytics', analyticsRoutes);

// Start
async function start() {
  try {
    await runMigrations();
    app.listen(PORT, () => {
      console.log(`✅ FinTrack backend running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
