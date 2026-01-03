import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Helper to generate certificate number
async function generateCertificateNumber() {
  const year = new Date().getFullYear();
  const count = await prisma.productionRelease.count({
    where: {
      certificate_number: {
        startsWith: `COA-${year}-`
      }
    }
  });
  const nextNum = String(count + 1).padStart(4, '0');
  return `COA-${year}-${nextNum}`;
}

// GET /api/production-release/batches - Get batches pending release
router.get('/batches', authenticateToken, async (req, res) => {
  try {
    const { status } = req.query;

    // Get completed batches from production
    const completedBatches = await prisma.productionBatch.findMany({
      where: {
        status: 'completed',
        progress_percentage: 100
      },
      include: {
        stages: {
          where: { qc_status: 'passed' },
          orderBy: { stage_number: 'asc' }
        }
      }
    });

    // Get existing release records
    const releases = await prisma.productionRelease.findMany({
      where: status ? { release_status: status } : undefined,
      orderBy: { created_at: 'desc' }
    });

    // Combine data
    const batchesWithRelease = completedBatches.map(batch => {
      const release = releases.find(r => r.batch_number === batch.batch_number);
      return {
        ...batch,
        release_info: release || null
      };
    });

    res.json({ success: true, data: { batches: batchesWithRelease, releases } });
  } catch (error) {
    console.error('Error fetching release batches:', error);
    res.status(500).json({ error: 'Failed to fetch release batches', message: error.message });
  }
});

// POST /api/production-release/initiate - Initiate release process
router.post('/initiate', authenticateToken, async (req, res) => {
  try {
    const { batch_number, product_name, batch_size, remarks } = req.body;

    const release = await prisma.productionRelease.create({
      data: {
        batch_number,
        product_name,
        batch_size: parseInt(batch_size),
        release_status: 'pending',
        remarks
      }
    });

    res.status(201).json({ success: true, data: release });
  } catch (error) {
    console.error('Error initiating release:', error);
    res.status(500).json({ error: 'Failed to initiate release', message: error.message });
  }
});

// POST /api/production-release/:id/qa-approve - QA approval
router.post('/:id/qa-approve', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { remarks } = req.body;

    const release = await prisma.productionRelease.update({
      where: { release_id: id },
      data: {
        qa_approved_by: req.user.email,
        qa_approved_at: new Date(),
        remarks: remarks || undefined
      }
    });

    res.json({ success: true, data: release });
  } catch (error) {
    console.error('Error QA approval:', error);
    res.status(500).json({ error: 'Failed to approve', message: error.message });
  }
});

// POST /api/production-release/:id/qc-approve - QC approval
router.post('/:id/qc-approve', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { remarks } = req.body;

    const release = await prisma.productionRelease.update({
      where: { release_id: id },
      data: {
        qc_approved_by: req.user.email,
        qc_approved_at: new Date(),
        remarks: remarks || undefined
      }
    });

    res.json({ success: true, data: release });
  } catch (error) {
    console.error('Error QC approval:', error);
    res.status(500).json({ error: 'Failed to approve', message: error.message });
  }
});

// POST /api/production-release/:id/release - Final release
router.post('/:id/release', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { remarks } = req.body;

    // Check if both QA and QC approvals are done
    const existing = await prisma.productionRelease.findUnique({
      where: { release_id: id }
    });

    if (!existing.qa_approved_at || !existing.qc_approved_at) {
      return res.status(400).json({ 
        error: 'Both QA and QC approvals are required before release' 
      });
    }

    const certificate_number = await generateCertificateNumber();

    const release = await prisma.productionRelease.update({
      where: { release_id: id },
      data: {
        release_status: 'released',
        released_by: req.user.email,
        released_at: new Date(),
        certificate_number,
        remarks: remarks || undefined
      }
    });

    res.json({ success: true, data: release });
  } catch (error) {
    console.error('Error releasing batch:', error);
    res.status(500).json({ error: 'Failed to release batch', message: error.message });
  }
});

// GET /api/production-release/analytics - Get release analytics
router.get('/analytics', authenticateToken, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const where = {};
    if (startDate || endDate) {
      where.created_at = {};
      if (startDate) where.created_at.gte = new Date(startDate);
      if (endDate) where.created_at.lte = new Date(endDate);
    }

    const [
      totalReleases,
      pendingReleases,
      releasedBatches,
      rejectedBatches,
      releases
    ] = await Promise.all([
      prisma.productionRelease.count({ where }),
      prisma.productionRelease.count({ where: { ...where, release_status: 'pending' } }),
      prisma.productionRelease.count({ where: { ...where, release_status: 'released' } }),
      prisma.productionRelease.count({ where: { ...where, release_status: 'rejected' } }),
      prisma.productionRelease.findMany({
        where,
        orderBy: { created_at: 'desc' },
        take: 50
      })
    ]);

    // Calculate average release time
    const releasedWithTime = releases.filter(r => r.released_at && r.created_at);
    const avgReleaseTime = releasedWithTime.length > 0
      ? releasedWithTime.reduce((sum, r) => {
          const diff = new Date(r.released_at) - new Date(r.created_at);
          return sum + diff;
        }, 0) / releasedWithTime.length / (1000 * 60 * 60 * 24) // Convert to days
      : 0;

    const analytics = {
      total_releases: totalReleases,
      pending_releases: pendingReleases,
      released_batches: releasedBatches,
      rejected_batches: rejectedBatches,
      average_release_time_days: avgReleaseTime.toFixed(2),
      recent_releases: releases
    };

    res.json({ success: true, data: analytics });
  } catch (error) {
    console.error('Error fetching release analytics:', error);
    res.status(500).json({ error: 'Failed to fetch analytics', message: error.message });
  }
});

export default router;

