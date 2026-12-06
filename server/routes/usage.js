import { Router } from 'express';
import UsageLog from '../models/UsageLog.js';
import { requireUser } from '../middleware/auth.js';

const router = Router();
router.use(requireUser);

const isOk = { $cond: [{ $eq: ['$status', 'success'] }, 1, 0] };

router.get('/', async (req, res) => {
  const days = Math.min(90, Math.max(1, Number(req.query.days) || 7));
  const since = new Date(Date.now() - days * 864e5);
  const match = { userId: req.user._id, createdAt: { $gte: since } };

  const [totals, byDay, byProvider, byModel, recent] = await Promise.all([
    UsageLog.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          requests: { $sum: 1 },
          success: { $sum: isOk },
          fallbacks: { $sum: { $cond: ['$fallbackUsed', 1, 0] } },
          promptTokens: { $sum: '$promptTokens' },
          completionTokens: { $sum: '$completionTokens' },
          totalTokens: { $sum: '$totalTokens' },
          avgLatency: { $avg: '$latencyMs' },
        },
      },
    ]),
    UsageLog.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          requests: { $sum: 1 },
          errors: { $sum: { $cond: [{ $eq: ['$status', 'error'] }, 1, 0] } },
          tokens: { $sum: '$totalTokens' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    UsageLog.aggregate([
      { $match: { ...match, status: 'success' } },
      { $group: { _id: '$provider', requests: { $sum: 1 }, tokens: { $sum: '$totalTokens' } } },
      { $sort: { requests: -1 } },
    ]),
    UsageLog.aggregate([
      { $match: { ...match, status: 'success' } },
      { $group: { _id: '$model', provider: { $first: '$provider' }, requests: { $sum: 1 }, tokens: { $sum: '$totalTokens' } } },
      { $sort: { requests: -1 } },
      { $limit: 8 },
    ]),
    UsageLog.find(match).sort({ createdAt: -1 }).limit(25).select('-userId -attempts').lean(),
  ]);

  res.json({
    days,
    totals: totals[0] || { requests: 0, success: 0, fallbacks: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, avgLatency: 0 },
    byDay,
    byProvider,
    byModel,
    recent,
  });
});

export default router;
