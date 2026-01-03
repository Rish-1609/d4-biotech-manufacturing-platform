import express from 'express';
import pkg from '@prisma/client';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Evidence file upload setup
const evidenceStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(process.cwd(), 'uploads', 'qa-evidence');
    if (!fs.existsSync(uploadPath)) fs.mkdirSync(uploadPath, { recursive: true });
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const evidenceUpload = multer({
  storage: evidenceStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.xlsx', '.xls', '.csv'];
    if (allowed.includes(path.extname(file.originalname).toLowerCase())) cb(null, true);
    else cb(new Error('Only PDF, Excel, and CSV files allowed'));
  }
});

// Default workflow steps
const DEFAULT_WORKFLOW_STEPS = [
  {
    step_name: "Verification of Raw Materials (RM) & Packing Materials (PM)",
    category: "Materials Verification",
    assigned_team: "Quality Control",
    approval_required: true,
    order_index: 1
  },
  {
    step_name: "In-process Quality Checks",
    category: "Process Controls",
    assigned_team: "Quality Control",
    approval_required: true,
    order_index: 2
  },
  {
    step_name: "Finished Goods Testing",
    category: "Final Testing",
    assigned_team: "Quality Control",
    approval_required: true,
    order_index: 3
  },
  {
    step_name: "Compliance of BMR/BPR",
    category: "Documentation Review",
    assigned_team: "Quality Control",
    approval_required: true,
    order_index: 4
  },
  {
    step_name: "Deviations / OOS / CAPA Review",
    category: "Quality Review",
    assigned_team: "Quality Control",
    approval_required: true,
    order_index: 5
  },
  {
    step_name: "Yield & Reconciliation",
    category: "Material Balance",
    assigned_team: "Quality Control",
    approval_required: true,
    order_index: 6
  },
  {
    step_name: "Document Review",
    category: "Compliance Check",
    assigned_team: "Quality Control",
    approval_required: true,
    order_index: 7
  },
  {
    step_name: "Approval Sign-offs",
    category: "Final Approval",
    assigned_team: "Quality Control",
    approval_required: true,
    order_index: 8
  },
  {
    step_name: "Certificate of Analysis (CoA) / Batch Release Note",
    category: "Certificate Generation",
    assigned_team: "Quality Control",
    approval_required: true,
    order_index: 9
  }
];

// Get all QA batches
router.get('/', async (req, res) => {
  try {
    const { status } = req.query;
    const whereClause = status ? { status } : {};
    const batches = await prisma.qcbatch.findMany({
      where: whereClause,
      include: {
        qcworkflowstep: {
          orderBy: { order_index: 'asc' }
        }
      },
      orderBy: { created_at: 'desc' }
    });

    // Calculate overall progress for each batch
    const batchesWithProgress = batches.map(batch => {
      const totalSteps = batch.qcworkflowstep.length;
      const completedSteps = batch.qcworkflowstep.filter(step => 
        step.status === 'PASS' || step.status === 'FAIL'
      ).length;
      const overallProgress = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;
      return {
        ...batch,
        overall_progress: overallProgress
      };
    });

    res.json({
      success: true,
      data: batchesWithProgress
    });
  } catch (error) {
    console.error('Error fetching QA batches:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch QA batches',
      error: error.message
    });
  }
});

// Get production orders that don't have QA batches yet
router.get('/available-production-orders', async (req, res) => {
  try {
    const productionOrders = await prisma.productionorder.findMany({
      where: {
        qcbatch: {
          none: {} // Only get orders that don't have any QA batches
        }
      },
      include: {
        finishedgood: true,
        customer: true
      },
      orderBy: { created_at: 'desc' }
    });

    res.json({
      success: true,
      data: productionOrders
    });
  } catch (error) {
    console.error('Error fetching available production orders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch available production orders',
      error: error.message
    });
  }
});

// Create QA batch from production order (manual creation if needed)
router.post('/create-from-production-order', async (req, res) => {
  try {
    const { production_order_id } = req.body;
    const productionOrder = await prisma.productionorder.findUnique({
      where: { order_id: production_order_id },
      include: { finishedgood: true }
    });

    if (!productionOrder) {
      return res.status(404).json({
        success: false,
        message: 'Production order not found'
      });
    }

    // Check if QA batch already exists for this production order
    const existingBatch = await prisma.qcbatch.findFirst({
      where: { production_order_id }
    });

    if (existingBatch) {
      return res.status(400).json({
        success: false,
        message: 'QA batch already exists for this production order',
        data: existingBatch
      });
    }

    // Generate batch number (BAT-000001 format)
    const lastBatch = await prisma.qcbatch.findFirst({
      orderBy: { batch_number: 'desc' }
    });

    let batchNumber = 'BAT-000001';
    if (lastBatch) {
      const lastNumber = parseInt(lastBatch.batch_number.split('-')[1]);
      const nextNumber = (lastNumber + 1).toString().padStart(6, '0');
      batchNumber = `BAT-${nextNumber}`;
    }

    // Create QA batch
    const qaBatch = await prisma.qcbatch.create({
      data: {
        batch_number: batchNumber,
        production_order_id,
        product_name: productionOrder.finishedgood?.product_name || 'Unknown Product',
        batch_size: productionOrder.quantity,
        status: 'UNDER_TESTING'
      }
    });

    // Create default workflow steps
    const workflowSteps = await Promise.all(
      DEFAULT_WORKFLOW_STEPS.map(step =>
        prisma.qcworkflowstep.create({
          data: {
            batch_id: qaBatch.batch_id,
            step_name: step.step_name,
            category: step.category,
            assigned_team: step.assigned_team,
            approval_required: step.approval_required,
            order_index: step.order_index,
            is_custom: false
          }
        })
      )
    );

    res.json({
      success: true,
      data: {
        ...qaBatch,
        workflow_steps: workflowSteps
      }
    });
  } catch (error) {
    console.error('Error creating QA batch:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create QA batch',
      error: error.message
    });
  }
});

// Get single QA batch
router.get('/:batch_id', async (req, res) => {
  try {
    const { batch_id } = req.params;
    const batch = await prisma.qcbatch.findUnique({
      where: { batch_id },
      include: {
        productionorder: {
          include: {
            finishedgood: true
          }
        },
        qcworkflowstep: {
          orderBy: { order_index: 'asc' }
        }
      }
    });

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: 'QA batch not found'
      });
    }

    res.json({
      success: true,
      data: batch
    });
  } catch (error) {
    console.error('Error fetching QA batch:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch QA batch',
      error: error.message
    });
  }
});

// Update QA batch (assign QA manager, edit batch size)
router.put('/:batch_id', async (req, res) => {
  try {
    const { batch_id } = req.params;
    const { qa_manager, batch_size, status } = req.body;

    const updateData = {};
    if (qa_manager !== undefined) updateData.qa_manager = qa_manager;
    if (batch_size !== undefined) updateData.batch_size = batch_size;
    if (status !== undefined) updateData.status = status;

    const updatedBatch = await prisma.qcbatch.update({
      where: { batch_id },
      data: updateData,
      include: {
        productionorder: {
          include: {
            finishedgood: true
          }
        },
        qcworkflowstep: {
          orderBy: { order_index: 'asc' }
        }
      }
    });

    res.json({
      success: true,
      data: updatedBatch
    });
  } catch (error) {
    console.error('Error updating QA batch:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update QA batch',
      error: error.message
    });
  }
});

// Add custom workflow step
router.post('/:batch_id/steps', async (req, res) => {
  try {
    const { batch_id } = req.params;
    const { step_name, category, assigned_to, assigned_team, estimated_hours, due_date, required_actions } = req.body;

    // Get the highest order_index for this batch
    const lastStep = await prisma.qcworkflowstep.findFirst({
      where: { batch_id },
      orderBy: { order_index: 'desc' }
    });

    const orderIndex = lastStep ? lastStep.order_index + 1 : 1;

    const newStep = await prisma.qcworkflowstep.create({
      data: {
        batch_id,
        step_name,
        category,
        assigned_to,
        assigned_team,
        estimated_hours: estimated_hours || 1,
        due_date: due_date ? new Date(due_date) : null,
        required_actions,
        order_index: orderIndex,
        is_custom: true,
        status: 'PENDING'
      }
    });

    res.json({
      success: true,
      data: newStep
    });
  } catch (error) {
    console.error('Error adding workflow step:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add workflow step',
      error: error.message
    });
  }
});

// Update workflow step
router.put('/steps/:step_id', async (req, res) => {
  try {
    const { step_id } = req.params;
    const { status, findings, evidence, assigned_to, reviewed_by } = req.body;

    const updatedStep = await prisma.qcworkflowstep.update({
      where: { step_id },
      data: {
        status,
        findings,
        evidence,
        assigned_to,
        reviewed_by,
        updated_at: new Date()
      }
    });

    // Update batch overall progress
    const allSteps = await prisma.qcworkflowstep.findMany({
      where: { batch_id: updatedStep.batch_id }
    });

    const totalSteps = allSteps.length;
    const completedSteps = allSteps.filter(step => 
      step.status === 'PASS' || step.status === 'FAIL'
    ).length;

    const overallProgress = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

    // Determine batch status
    let batchStatus = 'UNDER_TESTING';
    if (overallProgress === 100) {
      const failedSteps = allSteps.filter(step => step.status === 'FAIL');
      batchStatus = failedSteps.length > 0 ? 'FAILED' : 'PASSED';
    }

    await prisma.qcbatch.update({
      where: { batch_id: updatedStep.batch_id },
      data: {
        overall_progress: overallProgress,
        status: batchStatus
      }
    });

    res.json({
      success: true,
      data: updatedStep
    });
  } catch (error) {
    console.error('Error updating workflow step:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update workflow step',
      error: error.message
    });
  }
});

// Delete workflow step (only custom steps)
router.delete('/steps/:step_id', async (req, res) => {
  try {
    const { step_id } = req.params;

    const step = await prisma.qcworkflowstep.findUnique({
      where: { step_id }
    });

    if (!step) {
      return res.status(404).json({
        success: false,
        message: 'Workflow step not found'
      });
    }

    if (!step.is_custom) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete default workflow steps'
      });
    }

    await prisma.qcworkflowstep.delete({
      where: { step_id }
    });

    res.json({
      success: true,
      message: 'Workflow step deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting workflow step:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete workflow step',
      error: error.message
    });
  }
});

// Upload evidence files for a workflow step
router.post('/steps/:step_id/evidence', evidenceUpload.array('files', 5), async (req, res) => {
  try {
    const { step_id } = req.params;
    const files = req.files;
    if (!files || files.length === 0) {
      return res.status(400).json({ success: false, message: 'No files uploaded' });
    }

    // Build absolute URLs so frontend opens the API server URL (not client at :3000)
    const baseUrl = process.env.SERVER_URL || `${req.protocol}://${req.get('host')}`;
    const fileUrls = files.map(f => `${baseUrl}/uploads/qa-evidence/${f.filename}`);

    // Update evidence field (comma-separated)
    await prisma.qcworkflowstep.update({
      where: { step_id },
      data: { evidence: fileUrls.join(',') }
    });

    console.log('✅ Files uploaded successfully:', fileUrls); // Debug log

    res.json({ success: true, files: fileUrls });
  } catch (error) {
    console.error('❌ Evidence upload error:', error);
    res.status(500).json({ success: false, message: 'Failed to upload evidence', error: error.message });
  }
});

export default router;

