import express from 'express';
import pkg from '@prisma/client';
const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Get latest notifications (optionally filter by userEmail)
router.get('/', async (req, res) => {
  try {
    const { userEmail } = req.query;
    const where = userEmail ? { userEmail } : {};
    const notifications = await prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ success: true, data: notifications });
  } catch (error) {
    // Handle DB connection errors gracefully
    if (error.code === 'P1001') {
      return res.status(503).json({
        success: false,
        error: 'Database unavailable',
        message: 'Cannot connect to the database. Please try again later.'
      });
    }
    res.status(500).json({
      success: false,
      error: 'Failed to fetch notifications',
      message: error.message
    });
  }
});

// Mark notification as read
router.post('/:id/read', async (req, res) => {
  try {
    await prisma.notification.update({ where: { id: req.params.id }, data: { read: true } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to mark notification as read',
      message: error.message
    });
  }
});

// Delete notification
router.delete('/:id', async (req, res) => {
  try {
    await prisma.notification.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to delete notification',
      message: error.message
    });
  }
});

export default router;
