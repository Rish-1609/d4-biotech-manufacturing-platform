import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient(); // Ensure PrismaClient is correctly initialized

// Helper: generic number sequence (shared pattern with production)
async function getNextSequence(key, { prefix = 'BAT-', padLength = 5 } = {}) {
  try {
    const seq = await prisma.numberSequence.upsert({
      where: { key },
      update: { current: { increment: 1 } },
      create: { key, current: 1, prefix, padLength },
    });
    const current = seq.current;
    const num = String(current).padStart(seq.padLength || padLength, '0');
    const pre = seq.prefix ?? prefix;
    return `${pre}${num}`;
  } catch (error) {
    // Fallback if numberSequence table doesn't exist
    console.warn('NumberSequence table not available for QC, using fallback');
    return `${prefix}${Date.now()}`;
  }
}

// Helper: fallback by scanning last batch_number (non-mutating preview)
async function previewNextBatchNumber({ prefix = 'BAT-', padLength = 5 } = {}) {
  // Try to preview from NumberSequence without incrementing
  try {
    const existing = await prisma.numberSequence.findUnique({ where: { key: 'BAT' } });
    if (existing) {
      const next = (existing.current + 1).toString().padStart(existing.padLength || padLength, '0');
      return `${existing.prefix ?? prefix}${next}`;
    }
  } catch (e) {
    // ignore and fallback to scanning batches
  }

  // Fallback: scan last existing batch_number and compute next
  const last = await prisma.qCBatch.findFirst({
    orderBy: { batch_number: 'desc' },
    select: { batch_number: true },
  });
  let next = 1;
  if (last && last.batch_number && new RegExp(`^${prefix.replace('-', '\\-')}\\d+$`).test(last.batch_number)) {
    next = parseInt(last.batch_number.split('-')[1], 10) + 1;
  }
  return `${prefix}${String(next).padStart(padLength, '0')}`;
}

// QC Instructions Routes

// GET /api/qc/instructions - Get all QC instructions
router.get('/instructions', authenticateToken, async (req, res) => {
  try {
    const instructions = await prisma.qCInstruction.findMany({
      orderBy: { created_at: 'desc' }
    });
    res.json({ success: true, data: instructions });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch QC instructions', message: error.message });
  }
});

// POST /api/qc/instructions - Create QC instruction
router.post('/instructions', authenticateToken, async (req, res) => {
  try {
    const {
      sku_code,
      sku_name,
      instruction_title,
      instruction_type,
      instruction_description,
      acceptance_criteria,
      required_tools,
      sample_size,
      inspection_frequency,
      reference_standards
    } = req.body;

    const instruction = await prisma.qCInstruction.create({
      data: {
        sku_code,
        sku_name,
        instruction_title,
        instruction_type,
        instruction_description,
        acceptance_criteria,
        required_tools,
        sample_size,
        inspection_frequency,
        reference_standards
      }
    });

    res.status(201).json({ success: true, data: instruction });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create QC instruction', message: error.message });
  }
});

// PUT /api/qc/instructions/:id - Update QC instruction
router.put('/instructions/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      sku_code,
      sku_name,
      instruction_title,
      instruction_type,
      instruction_description,
      acceptance_criteria,
      required_tools,
      sample_size,
      inspection_frequency,
      reference_standards
    } = req.body;

    const updated = await prisma.qCInstruction.update({
      where: { instruction_id: id },
      data: {
        sku_code,
        sku_name,
        instruction_title,
        instruction_type,
        instruction_description,
        acceptance_criteria,
        required_tools,
        sample_size,
        inspection_frequency,
        reference_standards
      }
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update QC instruction', message: error.message });
  }
});

// QC Checklists Routes

// GET /api/qc/checklists - Get all QC checklists
router.get('/checklists', authenticateToken, async (req, res) => {
  try {
    const checklists = await prisma.qCChecklist.findMany({ // Ensure `qCChecklist` exists in the schema
      orderBy: { created_at: 'desc' }
    });
    res.json({ success: true, data: checklists });
  } catch (error) {
    console.error('Error fetching QC checklists:', error);
    res.status(500).json({ error: 'Failed to fetch QC checklists', message: error.message });
  }
});

// POST /api/qc/checklists - Create QC checklist
router.post('/checklists', authenticateToken, async (req, res) => {
  try {
    const {
      sku_code,
      checklist_name,
      checklist_type,
      priority,
      estimated_time,
      checklist_description,
      applicable_stages
    } = req.body;

    const checklist = await prisma.qCChecklist.create({
      data: {
        sku_code,
        checklist_name,
        checklist_type,
        priority,
        estimated_time: parseInt(estimated_time),
        checklist_description,
        applicable_stages
      }
    });

    res.status(201).json({ success: true, data: checklist });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create QC checklist', message: error.message });
  }
});

// PUT /api/qc/checklists/:id - Update QC checklist
router.put('/checklists/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      sku_code,
      checklist_name,
      checklist_type,
      priority,
      estimated_time,
      checklist_description,
      applicable_stages
    } = req.body;

    const updated = await prisma.qCChecklist.update({
      where: { checklist_id: id },
      data: {
        sku_code,
        checklist_name,
        checklist_type,
        priority,
        estimated_time: parseInt(estimated_time),
        checklist_description,
        applicable_stages
      }
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update QC checklist', message: error.message });
  }
});

// QC Batches Routes

// GET /api/qc/batches - Get all QC batches
router.get('/batches', authenticateToken, async (req, res) => {
  try {
    const batches = await prisma.qCBatch.findMany({
      include: {
        qc_checklist: {
          select: {
            checklist_id: true,
            checklist_name: true,
            checklist_type: true,
            priority: true,
            estimated_time: true
          }
        },
        qc_results: {
          select: {
            result_id: true,
            overall_result: true,
            inspector: true,
            tested_quantity: true,
            passed_quantity: true,
            created_at: true
          }
        },
        quality_inspections: {
          select: {
            inspection_id: true,
            inspection_type: true,
            inspector_name: true,
            overall_result: true,
            inspection_date: true
          }
        }
      },
      orderBy: { created_at: 'desc' }
    });
    res.json({ success: true, data: batches });
  } catch (error) {
    console.error('Error fetching QC batches:', error);
    res.status(500).json({ error: 'Failed to fetch QC batches', message: error.message });
  }
});

// GET /api/qc/batches/next-number - Preview next batch number (no reservation)
router.get('/batches/next-number', authenticateToken, async (req, res) => {
  try {
    const nextNumber = await previewNextBatchNumber({ prefix: 'BAT-', padLength: 5 });
    res.json({ success: true, data: { batch_number: nextNumber } });
  } catch (error) {
    res.status(500).json({ error: 'Failed to preview next batch number', message: error.message });
  }
});

// POST /api/qc/batches - Create QC batch
router.post('/batches', authenticateToken, async (req, res) => {
  try {
    const {
      batch_number,
      job_id,
      product_name,
      sku_code,
      size,
      submitted,
      priority,
      linked_checklist,
      assignment,
      supervisor
    } = req.body;

    // Validate linked_checklist: only set if it matches an existing checklist_id
    let checklistId = null;
    if (linked_checklist && typeof linked_checklist === 'string' && linked_checklist.length > 0) {
      // Check if checklist exists
      const checklistExists = await prisma.qCChecklist.findUnique({
        where: { checklist_id: linked_checklist }
      });
      if (checklistExists) {
        checklistId = linked_checklist;
      }
    }

    // Derive product_name and sku_code from Job if job_id provided and fields missing
    let derivedProductName = product_name;
    let derivedSkuCode = sku_code;
    if (job_id && (!derivedProductName || !derivedSkuCode)) {
      const job = await prisma.job.findUnique({
        where: { job_id },
        include: { finished_good: true },
      });
      if (job) {
        // Use FinishedGood.product_name and FinishedGood.finished_good_id as SKU code
        if (!derivedProductName) derivedProductName = job.finished_good?.product_name || derivedProductName;
        if (!derivedSkuCode) derivedSkuCode = job.finished_good?.finished_good_id || derivedSkuCode;
      }
    }

    // Generate batch_number if missing
    let ensuredBatchNumber = batch_number;
    if (!ensuredBatchNumber || ensuredBatchNumber.length === 0) {
      try {
        ensuredBatchNumber = await getNextSequence('BAT', { prefix: 'BAT-', padLength: 5 });
      } catch (e) {
        ensuredBatchNumber = await previewNextBatchNumber({ prefix: 'BAT-', padLength: 5 });
      }
    }

    const batch = await prisma.qCBatch.create({
      data: {
        batch_number: ensuredBatchNumber,
        job_id,
        product_name: derivedProductName,
        sku_code: derivedSkuCode,
        size: parseInt(size),
        submitted: parseInt(submitted),
        status: 'PENDING',
        priority,
        linked_checklist: checklistId, // Only set if valid, else null
        assignment,
        supervisor,
        qc_date_time: new Date()
      }
    });

    res.status(201).json({ success: true, data: batch });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create QC batch', message: error.message });
  }
});

// PUT /api/qc/batches/:id - Update QC batch
router.put('/batches/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Parse numeric fields
    if (updateData.size) updateData.size = parseInt(updateData.size);
    if (updateData.submitted) updateData.submitted = parseInt(updateData.submitted);

    const updated = await prisma.qCBatch.update({
      where: { batch_id: id },
      data: updateData,
      include: {
        qc_checklist: true,
        qc_results: true,
        quality_inspections: true
      }
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update QC batch', message: error.message });
  }
});

// QC Results Routes

// POST /api/qc/results - Add QC results
router.post('/results', authenticateToken, async (req, res) => {
  try {
    const {
      batch_id,
      instruction_id,
      overall_result,
      inspector,
      tested_quantity,
      passed_quantity,
      test_results_details,
      defects_found,
      corrective_actions
    } = req.body;

    const result = await prisma.qCResult.create({
      data: {
        batch_id,
        instruction_id,
        overall_result,
        inspector,
        tested_quantity: parseInt(tested_quantity),
        passed_quantity: parseInt(passed_quantity),
        test_results_details,
        defects_found,
        corrective_actions
      }
    });

    // Update batch status based on results
    const batch = await prisma.qCBatch.update({
      where: { batch_id },
      data: {
        status: overall_result === 'PASS' ? 'COMPLETED' : 'FAILED'
      }
    });

    // --- FIX: Always create a shipment when batch is marked COMPLETED ---
    if (overall_result === 'PASS') {
      // Check if shipment already exists for this batch
      const existingShipment = await prisma.shipment.findFirst({
        where: { batch_id }
      });

      if (!existingShipment) {
        // Find an available provider, fallback to 'default-provider'
        let provider = await prisma.logisticsProvider.findFirst({
          where: { status: 'AVAILABLE' }
        });
        const provider_id = provider ? provider.provider_id : 'default-provider';

        try {
          // Try scalar FK path first (most compatible with our schema)
          await prisma.shipment.create({
            data: {
              shipment_number: `SHP-${Date.now()}-${batch_id.slice(-4)}`,
              batch_id,
              provider_id,
              customer_name: '',
              product_name: batch.product_name,
              sku_code: batch.sku_code,
              quantity: batch.submitted,
              priority: batch.priority || 'MEDIUM',
              status: 'PENDING',
              dispatched_at: new Date(),
              ready_date: new Date(),
              estimated_delivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            }
          });
        } catch (err) {
          // If scalar FKs are not accepted by this Prisma mapping, use relation connect for BOTH fks
          const msg = String(err.message || '');
          if (msg.includes('Unknown argument `provider_id`') || msg.includes('Unknown argument `batch_id`')) {
            await prisma.shipment.create({
              data: {
                shipment_number: `SHP-${Date.now()}-${batch_id.slice(-4)}`,
                batch: { connect: { batch_id } },
                provider: { connect: { provider_id } },
                customer_name: '',
                product_name: batch.product_name,
                sku_code: batch.sku_code,
                quantity: batch.submitted,
                priority: batch.priority || 'MEDIUM',
                status: 'PENDING',
                dispatched_at: new Date(),
                ready_date: new Date(),
                estimated_delivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
              }
            });
          } else if (msg.includes('Unknown argument `provider`') || msg.includes('Unknown argument `batch`')) {
            // Flip back to scalar as another fallback
            await prisma.shipment.create({
              data: {
                shipment_number: `SHP-${Date.now()}-${batch_id.slice(-4)}`,
                batch_id,
                provider_id,
                customer_name: '',
                product_name: batch.product_name,
                sku_code: batch.sku_code,
                quantity: batch.submitted,
                priority: batch.priority || 'MEDIUM',
                status: 'PENDING',
                dispatched_at: new Date(),
                ready_date: new Date(),
                estimated_delivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
              }
            });
          } else {
            throw err;
          }
        }
      }
    }

    res.status(201).json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save QC results', message: error.message });
  }
});

// Quality Inspections Routes

// GET /api/qc/inspections - Get all quality inspections
router.get('/inspections', authenticateToken, async (req, res) => {
  try {
    const inspections = await prisma.qualityInspection.findMany({
      include: {
        qc_batch: true
      },
      orderBy: { created_at: 'desc' }
    });
    res.json({ success: true, data: inspections });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch quality inspections', message: error.message });
  }
});

// POST /api/qc/inspections - Create quality inspection
router.post('/inspections', authenticateToken, async (req, res) => {
  try {
    const {
      inspection_type,
      inspector_name,
      inspection_date,
      overall_result,
      test_results,
      defects_found,
      comments,
      batch_id
    } = req.body;

    const inspection = await prisma.qualityInspection.create({
      data: {
        inspection_type,
        inspector_name,
        inspection_date: new Date(inspection_date),
        overall_result,
        test_results,
        defects_found,
        comments,
        batch_id
      }
    });

    res.status(201).json({ success: true, data: inspection });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create quality inspection', message: error.message });
  }
});

// GET /api/qc/inspections/:id - Get specific inspection details
router.get('/inspections/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const inspection = await prisma.qualityInspection.findUnique({
      where: { inspection_id: id },
      include: {
        qc_batch: {
          select: {
            batch_id: true,
            batch_number: true,
            product_name: true,
            sku_code: true
          }
        }
      }
    });

    if (!inspection) {
      return res.status(404).json({ error: 'Inspection not found' });
    }

    res.json({ success: true, data: inspection });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch inspection details', message: error.message });
  }
});

// PUT /api/qc/inspections/:id - Update quality inspection
router.put('/inspections/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      inspection_type,
      inspector_name,
      inspection_date,
      overall_result,
      test_results,
      defects_found,
      comments
    } = req.body;

    const updated = await prisma.qualityInspection.update({
      where: { inspection_id: id },
      data: {
        inspection_type,
        inspector_name,
        inspection_date: new Date(inspection_date),
        overall_result,
        test_results,
        defects_found,
        comments
      },
      include: {
        qc_batch: true
      }
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update quality inspection', message: error.message });
  }
});

// GET /api/qc/results/:id - Get specific QC result details
router.get('/results/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await prisma.qCResult.findUnique({
      where: { result_id: id },
      include: {
        qc_batch: {
          select: {
            batch_id: true,
            batch_number: true,
            product_name: true,
            sku_code: true
          }
        },
        qc_instruction: {
          select: {
            instruction_id: true,
            instruction_title: true,
            instruction_type: true
          }
        }
      }
    });

    if (!result) {
      return res.status(404).json({ error: 'QC result not found' });
    }

    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch QC result details', message: error.message });
  }
});

// Dashboard stats - Enhanced
router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    const [totalBatches, passedBatches, failedBatches, pendingBatches, totalInstructions, totalChecklists] = await Promise.all([
      prisma.qCBatch.count(),
      prisma.qCBatch.count({ where: { status: 'COMPLETED' } }),
      prisma.qCBatch.count({ where: { status: 'FAILED' } }),
      prisma.qCBatch.count({ where: { status: 'PENDING' } }),
      prisma.qCInstruction.count(),
      prisma.qCChecklist.count()
    ]);

    res.json({
      success: true,
      data: {
        totalBatches,
        passedBatches,
        failedBatches,
        pendingBatches,
        totalInstructions,
        totalChecklists
      }
    });
  } catch (error) {
    console.error('Error fetching QC dashboard data:', error);
    res.status(500).json({ error: 'Failed to fetch QC dashboard data', message: error.message });
  }
});

export default router;
 
