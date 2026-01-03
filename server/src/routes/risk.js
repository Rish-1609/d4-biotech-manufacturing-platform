import express from 'express';
import pkg from '@prisma/client';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Helper function to calculate risk level
const calculateRiskLevel = (probability, impact) => {
  const score = probability * impact;
  if (score <= 4) return 'Low';
  if (score <= 8) return 'Medium';
  if (score <= 14) return 'High';
  return 'Critical';
};

// Helper function to generate risk number
const generateRiskNumber = async () => {
  const currentYear = new Date().getFullYear();
  const lastRisk = await prisma.riskAssessment.findFirst({
    where: {
      risk_number: { startsWith: `RISK-${currentYear}-` }
    },
    orderBy: { created_at: 'desc' }
  });

  let nextNumber = 1;
  if (lastRisk && lastRisk.risk_number) {
    const match = lastRisk.risk_number.match(/RISK-\d{4}-(\d{3})$/);
    if (match) {
      nextNumber = parseInt(match[1], 10) + 1;
    }
  }

  return `RISK-${currentYear}-${String(nextNumber).padStart(3, '0')}`;
};

// Get all risks with filters
router.get('/risks', async (req, res) => {
  try {
    const { category, status, risk_level } = req.query;
    const where = {};
    
    if (category) where.category = category;
    if (status) where.status = status;
    if (risk_level) where.risk_level = risk_level;

    const risks = await prisma.riskAssessment.findMany({
      where,
      include: {
        controls: true,
        mitigations: true
      },
      orderBy: { created_at: 'desc' }
    });

    res.json({ success: true, data: risks });
  } catch (error) {
    console.error('Error fetching risks:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch risks' });
  }
});

// Get risk overview/analytics
router.get('/overview', async (req, res) => {
  try {
    const [
      totalRisks,
      risksByLevel,
      risksByCategory,
      risksByStatus,
      recentRisks,
      overdueControls,
      activeMitigations
    ] = await Promise.all([
      prisma.riskAssessment.count(),
      prisma.riskAssessment.groupBy({
        by: ['risk_level'],
        _count: { risk_level: true }
      }),
      prisma.riskAssessment.groupBy({
        by: ['category'],
        _count: { category: true }
      }),
      prisma.riskAssessment.groupBy({
        by: ['status'],
        _count: { status: true }
      }),
      prisma.riskAssessment.findMany({
        take: 5,
        orderBy: { created_at: 'desc' },
        select: {
          risk_id: true,
          risk_number: true,
          title: true,
          risk_level: true,
          category: true,
          created_at: true
        }
      }),
      prisma.riskControl.count({
        where: {
          next_due: { lt: new Date() },
          status: 'ACTIVE'
        }
      }),
      prisma.riskMitigation.count({
        where: {
          status: { in: ['PLANNED', 'IN_PROGRESS'] }
        }
      })
    ]);

    const overview = {
      totalRisks,
      risksByLevel: risksByLevel.reduce((acc, item) => {
        acc[item.risk_level] = item._count.risk_level;
        return acc;
      }, { Low: 0, Medium: 0, High: 0, Critical: 0 }),
      risksByCategory: risksByCategory.reduce((acc, item) => {
        acc[item.category] = item._count.category;
        return acc;
      }, {}),
      risksByStatus: risksByStatus.reduce((acc, item) => {
        acc[item.status] = item._count.status;
        return acc;
      }, {}),
      recentRisks,
      overdueControls,
      activeMitigations
    };

    res.json({ success: true, data: overview });
  } catch (error) {
    console.error('Error fetching risk overview:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch risk overview' });
  }
});

// Create new risk
router.post('/risks', async (req, res) => {
  try {
    const risk_number = await generateRiskNumber();
    const { probability, impact, ...riskData } = req.body;
    
    const risk_score = probability * impact;
    const risk_level = calculateRiskLevel(probability, impact);

    const risk = await prisma.riskAssessment.create({
      data: {
        ...riskData,
        risk_number,
        probability,
        impact,
        risk_score,
        risk_level,
        created_by: req.body.created_by || 'Admin User'
      },
      include: {
        controls: true,
        mitigations: true
      }
    });

    res.json({ success: true, data: risk });
  } catch (error) {
    console.error('Error creating risk:', error);
    res.status(500).json({ success: false, error: 'Failed to create risk' });
  }
});

// Get single risk
router.get('/risks/:id', async (req, res) => {
  try {
    const risk = await prisma.riskAssessment.findUnique({
      where: { risk_id: req.params.id },
      include: {
        controls: true,
        mitigations: true
      }
    });

    if (!risk) {
      return res.status(404).json({ success: false, error: 'Risk not found' });
    }

    res.json({ success: true, data: risk });
  } catch (error) {
    console.error('Error fetching risk:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch risk' });
  }
});

// Update risk
router.put('/risks/:id', async (req, res) => {
  try {
    const { probability, impact, ...updateData } = req.body;
    
    let calculatedFields = {};
    if (probability !== undefined && impact !== undefined) {
      calculatedFields.risk_score = probability * impact;
      calculatedFields.risk_level = calculateRiskLevel(probability, impact);
    }

    const risk = await prisma.riskAssessment.update({
      where: { risk_id: req.params.id },
      data: {
        ...updateData,
        probability,
        impact,
        ...calculatedFields
      },
      include: {
        controls: true,
        mitigations: true
      }
    });

    res.json({ success: true, data: risk });
  } catch (error) {
    console.error('Error updating risk:', error);
    res.status(500).json({ success: false, error: 'Failed to update risk' });
  }
});

// Delete risk
router.delete('/risks/:id', async (req, res) => {
  try {
    await prisma.riskAssessment.delete({
      where: { risk_id: req.params.id }
    });

    res.json({ success: true, message: 'Risk deleted successfully' });
  } catch (error) {
    console.error('Error deleting risk:', error);
    res.status(500).json({ success: false, error: 'Failed to delete risk' });
  }
});

// --- RISK CONTROLS ---

// Get all controls
router.get('/controls', async (req, res) => {
  try {
    const controls = await prisma.riskControl.findMany({
      include: {
        risk: {
          select: {
            risk_number: true,
            title: true,
            category: true
          }
        }
      },
      orderBy: { created_at: 'desc' }
    });

    res.json({ success: true, data: controls });
  } catch (error) {
    console.error('Error fetching controls:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch controls' });
  }
});

// Create new control
router.post('/controls', async (req, res) => {
  try {
    const control = await prisma.riskControl.create({
      data: {
        ...req.body,
        created_by: req.body.created_by || 'Admin User'
      },
      include: {
        risk: {
          select: {
            risk_number: true,
            title: true,
            category: true
          }
        }
      }
    });

    res.json({ success: true, data: control });
  } catch (error) {
    console.error('Error creating control:', error);
    res.status(500).json({ success: false, error: 'Failed to create control' });
  }
});

// Update control
router.put('/controls/:id', async (req, res) => {
  try {
    const control = await prisma.riskControl.update({
      where: { control_id: req.params.id },
      data: req.body,
      include: {
        risk: {
          select: {
            risk_number: true,
            title: true,
            category: true
          }
        }
      }
    });

    res.json({ success: true, data: control });
  } catch (error) {
    console.error('Error updating control:', error);
    res.status(500).json({ success: false, error: 'Failed to update control' });
  }
});

// Delete control
router.delete('/controls/:id', async (req, res) => {
  try {
    await prisma.riskControl.delete({
      where: { control_id: req.params.id }
    });

    res.json({ success: true, message: 'Control deleted successfully' });
  } catch (error) {
    console.error('Error deleting control:', error);
    res.status(500).json({ success: false, error: 'Failed to delete control' });
  }
});

// --- RISK MITIGATIONS ---

// Get mitigations for a risk
router.get('/risks/:riskId/mitigations', async (req, res) => {
  try {
    const mitigations = await prisma.riskMitigation.findMany({
      where: { risk_id: req.params.riskId },
      orderBy: { created_at: 'desc' }
    });

    res.json({ success: true, data: mitigations });
  } catch (error) {
    console.error('Error fetching mitigations:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch mitigations' });
  }
});

// Create mitigation
router.post('/mitigations', async (req, res) => {
  try {
    const mitigation = await prisma.riskMitigation.create({
      data: {
        ...req.body,
        created_by: req.body.created_by || 'Admin User'
      }
    });

    res.json({ success: true, data: mitigation });
  } catch (error) {
    console.error('Error creating mitigation:', error);
    res.status(500).json({ success: false, error: 'Failed to create mitigation' });
  }
});

// Update mitigation
router.put('/mitigations/:id', async (req, res) => {
  try {
    const mitigation = await prisma.riskMitigation.update({
      where: { mitigation_id: req.params.id },
      data: req.body
    });

    res.json({ success: true, data: mitigation });
  } catch (error) {
    console.error('Error updating mitigation:', error);
    res.status(500).json({ success: false, error: 'Failed to update mitigation' });
  }
});

export default router;

