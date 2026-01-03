import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Helper to generate batch number
async function generateBatchNumber() {
  const year = new Date().getFullYear();
  const count = await prisma.productionBatch.count({
    where: {
      batch_number: {
        startsWith: `BTH-${year}-`
      }
    }
  });
  const nextNum = String(count + 1).padStart(3, '0');
  return `BTH-${year}-${nextNum}`;
}

// GET /api/production-workspace/batches - Get all production batches
router.get('/batches', authenticateToken, async (req, res) => {
  try {
    const { status, priority, search } = req.query;
    const where = {};
    
    if (status && status !== 'all') {
      where.status = status;
    }
    if (priority) {
      where.priority = priority;
    }
    if (search) {
      where.OR = [
        { batch_number: { contains: search, mode: 'insensitive' } },
        { product_name: { contains: search, mode: 'insensitive' } },
        { product_code: { contains: search, mode: 'insensitive' } }
      ];
    }

    const batches = await prisma.productionBatch.findMany({
      where,
      include: {
        stages: {
          orderBy: { stage_number: 'asc' }
        },
        deviations: {
          where: { status: 'open' }
        }
      },
      orderBy: { created_at: 'desc' }
    });

    // Calculate progress and current stage for each batch
    const enrichedBatches = batches.map(batch => {
      const completedStages = batch.stages.filter(s => s.status === 'completed').length;
      const totalStages = batch.stages.length;
      const progress = totalStages > 0 ? Math.round((completedStages / totalStages) * 100) : 0;
      
      const currentStage = batch.stages.find(s => s.status === 'in-progress') || 
                           batch.stages.find(s => s.status === 'not-started');
      
      return {
        ...batch,
        calculated_progress: progress,
        current_stage: currentStage?.stage_name || 'Completed',
        deviation_count: batch.deviations.length
      };
    });

    res.json({ success: true, data: enrichedBatches });
  } catch (error) {
    console.error('Error fetching batches:', error);
    res.status(500).json({ error: 'Failed to fetch production batches', message: error.message });
  }
});

// GET /api/production-workspace/batches/:id - Get batch details
router.get('/batches/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const batch = await prisma.productionBatch.findUnique({
      where: { batch_id: id },
      include: {
        stages: {
          include: {
            execution_logs: {
              orderBy: { logged_at: 'desc' }
            }
          },
          orderBy: { stage_number: 'asc' }
        },
        deviations: {
          orderBy: { reported_at: 'desc' }
        },
        job_cards: {
          orderBy: { start_time: 'desc' }
        }
      }
    });

    if (!batch) {
      return res.status(404).json({ error: 'Batch not found' });
    }

    // Extract BOM ID from notes if exists
    let bomData = null;
    if (batch.notes && batch.notes.includes('BOM_ID:')) {
      const bomMatch = batch.notes.match(/BOM_ID:([a-f0-9-]+)/);
      if (bomMatch && bomMatch[1]) {
        const bomId = bomMatch[1];
        bomData = await prisma.bom.findUnique({
          where: { bom_id: bomId },
          include: {
            finishedgood: true,
            bomitem: {
              include: {
                rawmaterial: true
              }
            }
          }
        });
      }
    }

    // Get equipment details for stages
    const enrichedStages = await Promise.all(
      batch.stages.map(async (stage) => {
        let equipmentDetails = null;
        if (stage.equipment_used) {
          const equipCodeMatch = stage.equipment_used.match(/\(([^)]+)\)/);
          if (equipCodeMatch && equipCodeMatch[1]) {
            const equipCode = equipCodeMatch[1];
            equipmentDetails = await prisma.equipment.findFirst({
              where: { equipment_code: equipCode }
            });
          }
        }
        return {
          ...stage,
          equipment_details: equipmentDetails
        };
      })
    );

    const enrichedBatch = {
      ...batch,
      stages: enrichedStages,
      bom_data: bomData
    };

    res.json({ success: true, data: enrichedBatch });
  } catch (error) {
    console.error('Error fetching batch details:', error);
    res.status(500).json({ error: 'Failed to fetch batch details', message: error.message });
  }
});

// POST /api/production-workspace/batches - Create new batch
router.post('/batches', authenticateToken, async (req, res) => {
  try {
    const {
      product_name,
      product_code,
      plant_location,
      target_quantity,
      uom,
      priority,
      assigned_to,
      planned_start_date,
      planned_end_date,
      stages,
      notes
    } = req.body;

    const batch_number = await generateBatchNumber();

    const batch = await prisma.productionBatch.create({
      data: {
        batch_number,
        product_name,
        product_code,
        plant_location,
        target_quantity: parseInt(target_quantity),
        uom: uom || 'tablets',
        priority: priority || 'medium',
        assigned_to,
        planned_start_date: new Date(planned_start_date),
        planned_end_date: new Date(planned_end_date),
        notes,
        created_by: req.user.email,
        stages: {
          create: stages.map((stage, index) => ({
            stage_number: index + 1,
            stage_name: stage.stage_name,
            stage_type: stage.stage_type || 'production',
            assigned_operator: stage.assigned_operator
          }))
        }
      },
      include: {
        stages: true
      }
    });

    res.status(201).json({ success: true, data: batch });
  } catch (error) {
    console.error('Error creating batch:', error);
    res.status(500).json({ error: 'Failed to create batch', message: error.message });
  }
});

// PUT /api/production-workspace/batches/:id - Update batch
router.put('/batches/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const batch = await prisma.productionBatch.update({
      where: { batch_id: id },
      data: {
        ...updates,
        updated_at: new Date()
      },
      include: {
        stages: true
      }
    });

    res.json({ success: true, data: batch });
  } catch (error) {
    console.error('Error updating batch:', error);
    res.status(500).json({ error: 'Failed to update batch', message: error.message });
  }
});

// POST /api/production-workspace/batches/:id/stages/:stageId/start - Start a stage
router.post('/batches/:id/stages/:stageId/start', authenticateToken, async (req, res) => {
  try {
    const { id, stageId } = req.params;
    const { operator_name } = req.body;

    const stage = await prisma.productionStage.update({
      where: { stage_id: stageId },
      data: {
        status: 'in-progress',
        operator_name: operator_name || req.user.name,
        assigned_operator: req.user.email,
        started_at: new Date()
      }
    });

    // Create execution log
    await prisma.stageExecutionLog.create({
      data: {
        stage_id: stageId,
        log_type: 'stage_started',
        severity: 'info',
        message: `Stage ${stage.stage_name} started`,
        logged_by: req.user.email
      }
    });

    // Update batch status if first stage
    const batch = await prisma.productionBatch.findUnique({
      where: { batch_id: id },
      include: { stages: true }
    });

    if (batch.status === 'planned' && stage.stage_number === 1) {
      await prisma.productionBatch.update({
        where: { batch_id: id },
        data: {
          status: 'in-progress',
          actual_start_date: new Date()
        }
      });
    }

    res.json({ success: true, data: stage });
  } catch (error) {
    console.error('Error starting stage:', error);
    res.status(500).json({ error: 'Failed to start stage', message: error.message });
  }
});

// POST /api/production-workspace/batches/:id/stages/:stageId/complete - Complete a stage
router.post('/batches/:id/stages/:stageId/complete', authenticateToken, async (req, res) => {
  try {
    const { id, stageId } = req.params;
    const { qc_status, notes, parameters } = req.body;

    const stage = await prisma.productionStage.update({
      where: { stage_id: stageId },
      data: {
        status: 'completed',
        completed_at: new Date(),
        qc_status: qc_status || 'passed',
        qc_checked_by: req.user.email,
        qc_checked_at: new Date(),
        notes,
        parameters
      }
    });

    // Calculate duration
    if (stage.started_at) {
      const duration = Math.round((new Date() - new Date(stage.started_at)) / 60000);
      await prisma.productionStage.update({
        where: { stage_id: stageId },
        data: { duration_minutes: duration }
      });
    }

    // Create execution log
    await prisma.stageExecutionLog.create({
      data: {
        stage_id: stageId,
        log_type: 'stage_completed',
        severity: 'info',
        message: `Stage ${stage.stage_name} completed with QC status: ${qc_status || 'passed'}`,
        logged_by: req.user.email
      }
    });

    // Update batch progress
    const batch = await prisma.productionBatch.findUnique({
      where: { batch_id: id },
      include: { stages: true }
    });

    const completedStages = batch.stages.filter(s => s.status === 'completed').length;
    const progress = Math.round((completedStages / batch.stages.length) * 100);

    await prisma.productionBatch.update({
      where: { batch_id: id },
      data: {
        progress_percentage: progress,
        status: progress === 100 ? 'completed' : 'in-progress',
        actual_end_date: progress === 100 ? new Date() : null
      }
    });

    res.json({ success: true, data: stage });
  } catch (error) {
    console.error('Error completing stage:', error);
    res.status(500).json({ error: 'Failed to complete stage', message: error.message });
  }
});

// POST /api/production-workspace/batches/:id/deviations - Log deviation
router.post('/batches/:id/deviations', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      stage_name,
      deviation_type,
      severity,
      description,
      root_cause,
      corrective_action
    } = req.body;

    const deviation = await prisma.productionDeviation.create({
      data: {
        batch_id: id,
        stage_name,
        deviation_type,
        severity,
        description,
        root_cause,
        corrective_action,
        reported_by: req.user.email
      }
    });

    res.status(201).json({ success: true, data: deviation });
  } catch (error) {
    console.error('Error logging deviation:', error);
    res.status(500).json({ error: 'Failed to log deviation', message: error.message });
  }
});

// PUT /api/production-workspace/deviations/:id/resolve - Resolve deviation
router.put('/deviations/:id/resolve', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { corrective_action } = req.body;

    const deviation = await prisma.productionDeviation.update({
      where: { deviation_id: id },
      data: {
        status: 'resolved',
        corrective_action,
        resolved_by: req.user.email,
        resolved_at: new Date()
      }
    });

    res.json({ success: true, data: deviation });
  } catch (error) {
    console.error('Error resolving deviation:', error);
    res.status(500).json({ error: 'Failed to resolve deviation', message: error.message });
  }
});

// POST /api/production-workspace/batches/:id/material-consumption - Record material consumption
router.post('/batches/:id/material-consumption', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { stage_name, material_data } = req.body;

    // Find the stage
    const stage = await prisma.productionStage.findFirst({
      where: {
        batch_id: id,
        stage_name: stage_name
      }
    });

    if (!stage) {
      return res.status(404).json({ error: 'Stage not found' });
    }

    // Create execution log for material consumption
    await prisma.stageExecutionLog.create({
      data: {
        stage_id: stage.stage_id,
        log_type: 'material_consumption',
        severity: 'info',
        message: 'Material consumption recorded',
        parameters: JSON.stringify(material_data),
        logged_by: req.user.email
      }
    });

    res.json({ success: true, message: 'Material consumption recorded' });
  } catch (error) {
    console.error('Error recording material consumption:', error);
    res.status(500).json({ error: 'Failed to record material consumption', message: error.message });
  }
});

// POST /api/production-workspace/batches/:id/yield - Record yield
router.post('/batches/:id/yield', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      actual_quantity, 
      stage_name,
      planned_quantity,
      yield_percentage,
      unit,
      weight,
      time_taken,
      operator,
      remarks
    } = req.body;

    const batch = await prisma.productionBatch.findUnique({
      where: { batch_id: id }
    });

    if (!batch) {
      return res.status(404).json({ error: 'Batch not found' });
    }

    const finalYieldPercentage = yield_percentage || (actual_quantity / batch.target_quantity) * 100;

    // Update batch with yield data
    const updated = await prisma.productionBatch.update({
      where: { batch_id: id },
      data: {
        current_quantity: actual_quantity,
        yield_percentage: finalYieldPercentage
      }
    });

    // Create execution log for yield recording
    if (stage_name) {
      const stage = await prisma.productionStage.findFirst({
        where: { batch_id: id, stage_name: stage_name }
      });

      if (stage) {
        await prisma.stageExecutionLog.create({
          data: {
            stage_id: stage.stage_id,
            log_type: 'yield_recording',
            severity: 'info',
            message: `Yield recorded: ${finalYieldPercentage.toFixed(2)}%`,
            parameters: JSON.stringify({
              planned_quantity,
              actual_quantity,
              yield_percentage: finalYieldPercentage,
              unit,
              weight,
              time_taken,
              operator,
              remarks
            }),
            logged_by: req.user.email
          }
        });
      }
    }

    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error recording yield:', error);
    res.status(500).json({ error: 'Failed to record yield', message: error.message });
  }
});

// POST /api/production-workspace/batches/:id/qc-check - Record QC check
router.post('/batches/:id/qc-check', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      stage_name,
      test_type,
      sample_size,
      result,
      parameters,
      observations,
      tested_by,
      timestamp
    } = req.body;

    // Find the stage
    const stage = await prisma.productionStage.findFirst({
      where: {
        batch_id: id,
        stage_name: stage_name
      }
    });

    if (!stage) {
      return res.status(404).json({ error: 'Stage not found' });
    }

    // Update stage QC status
    await prisma.productionStage.update({
      where: { stage_id: stage.stage_id },
      data: {
        qc_status: result,
        qc_checked_by: tested_by || req.user.email,
        qc_checked_at: timestamp ? new Date(timestamp) : new Date()
      }
    });

    // Create execution log for QC check
    await prisma.stageExecutionLog.create({
      data: {
        stage_id: stage.stage_id,
        log_type: 'qc_check',
        severity: result === 'failed' ? 'warning' : 'info',
        message: `${test_type} QC check: ${result}`,
        parameters: JSON.stringify({
          test_type,
          sample_size,
          result,
          parameters,
          observations,
          tested_by,
          timestamp
        }),
        logged_by: req.user.email
      }
    });

    res.json({ success: true, message: 'QC check recorded successfully' });
  } catch (error) {
    console.error('Error recording QC check:', error);
    res.status(500).json({ error: 'Failed to record QC check', message: error.message });
  }
});

// POST /api/production-workspace/batches/:id/comments - Add comment
router.post('/batches/:id/comments', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { comment, category, priority } = req.body;

    const batch = await prisma.productionBatch.findUnique({
      where: { batch_id: id }
    });

    if (!batch) {
      return res.status(404).json({ error: 'Batch not found' });
    }

    // Create execution log as a comment
    const stages = await prisma.productionStage.findMany({
      where: { batch_id: id },
      orderBy: { stage_number: 'asc' },
      take: 1
    });

    if (stages.length > 0) {
      await prisma.stageExecutionLog.create({
        data: {
          stage_id: stages[0].stage_id,
          log_type: 'comment',
          severity: priority === 'high' ? 'warning' : 'info',
          message: `[${category}] ${comment}`,
          parameters: JSON.stringify({ category, priority }),
          logged_by: req.user.email
        }
      });
    }

    res.json({ success: true, message: 'Comment added successfully' });
  } catch (error) {
    console.error('Error adding comment:', error);
    res.status(500).json({ error: 'Failed to add comment', message: error.message });
  }
});

// GET /api/production-workspace/stats - Get production statistics
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const [
      totalBatches,
      inProgressBatches,
      completedBatches,
      plannedBatches,
      openDeviations
    ] = await Promise.all([
      prisma.productionBatch.count(),
      prisma.productionBatch.count({ where: { status: 'in-progress' } }),
      prisma.productionBatch.count({ where: { status: 'completed' } }),
      prisma.productionBatch.count({ where: { status: 'planned' } }),
      prisma.productionDeviation.count({ where: { status: 'open' } })
    ]);

    const stats = {
      total_batches: totalBatches,
      in_progress: inProgressBatches,
      completed: completedBatches,
      planned: plannedBatches,
      open_deviations: openDeviations
    };

    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics', message: error.message });
  }
});

export default router;

