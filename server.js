import express from 'express';
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();
const app = express();
app.use(express.json());
app.use(express.static('public'));

app.get('/api/expenses', async (req, res) => {
  const [y, m] = String(req.query.month).split('-').map(Number);
  if (!y || !(m >= 1 && m <= 12)) return res.status(400).end();
  const rows = await db.expense.findMany({ where: { expenseDate: { gte: new Date(Date.UTC(y, m - 1, 1)), lt: new Date(Date.UTC(y, m, 1)) } } });
  res.json(rows.map(r => ({ id: r.id, date: r.expenseDate.toISOString().slice(0, 10), what: r.description, cat: r.category,
    paisa: r.amount.times(100).toNumber(), at: Number(r.addedAt) })));
});

app.put('/api/expenses/:id', async (req, res) => {
  const { date, what, cat, paisa, at } = req.body ?? {};
  const when = new Date(date);
  if (isNaN(when) || typeof what !== 'string' || !what.trim() || typeof cat !== 'string' || !Number.isInteger(paisa) || paisa < 1 || paisa > 999999999 || !Number.isInteger(at))
    return res.status(400).end();
  const data = { expenseDate: when, description: what.trim(), category: cat, amount: (paisa / 100).toFixed(2), addedAt: at };
  await db.expense.upsert({ where: { id: req.params.id }, update: data, create: { id: req.params.id, ...data } });
  res.status(204).end();
});

app.delete('/api/expenses/:id', async (req, res) => {
  await db.expense.deleteMany({ where: { id: req.params.id } });
  res.status(204).end();
});

app.listen(4100, '127.0.0.1', () => console.log('Open http://localhost:4100'));
