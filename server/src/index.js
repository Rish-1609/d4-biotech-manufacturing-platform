import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';
import aiInsightsRoutes from './routes/ai-insights.js';

const { PrismaClient } = pkg;
const router = express.Router();
const prisma = new PrismaClient();

// --- AI INSIGHTS ---
router.use('/api/ai-insights', aiInsightsRoutes);

// GET /api/ai-insights/test - Test route for AI insights
router.get('/test', authenticateToken, async (req, res) => {
  try {
    res.json({ success: true, message: 'AI Insights API is working' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to connect to AI Insights API', message: error.message });
  }
});

export default router;
