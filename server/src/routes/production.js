import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Helper to get next sequence value for a key like 'ORDER'
async function getNextSequence(key, { prefix = 'ORD-', padLength = 5 } = {}) {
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
    console.warn('NumberSequence table not available, using fallback');
    return `${prefix}${Date.now()}`;
  }
}

function parseDateFlexible(value) {
  if (!value) return null;
  // Accept ISO (YYYY-MM-DD)
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const d = new Date(value + 'T00:00:00Z');
    return isNaN(d.getTime()) ? null : d;
  }
  // Accept MM/DD/YYYY
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    const [mm, dd, yyyy] = value.split('/').map(Number);
    const d = new Date(Date.UTC(yyyy, mm - 1, dd));
    return isNaN(d.getTime()) ? null : d;
  }
  // Accept DD/MM/YYYY
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    const [dd, mm, yyyy] = value.split('/').map(Number);
    const d = new Date(Date.UTC(yyyy, mm - 1, dd));
    return isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

// Helper function to generate next order number
async function getNextOrderNumber() {
  const last = await prisma.productionOrder.findFirst({
    orderBy: { order_number: 'desc' },
    select: { order_number: true }
  });
  let next = 1;
  if (last && last.order_number && /^ORD-\d+$/.test(last.order_number)) {
    next = parseInt(last.order_number.split('-')[1], 10) + 1;
  }
  return `ORD-${next.toString().padStart(4, '0')}`;
}

// Helper function to generate next job number
async function getNextJobNumber() {
  const last = await prisma.job.findFirst({
    orderBy: { job_number: 'desc' },
    select: { job_number: true }
  });
  let next = 1;
  if (last && last.job_number && /^JOB-\d+$/.test(last.job_number)) {
    next = parseInt(last.job_number.split('-')[1], 10) + 1;
  }
  return `JOB-${next.toString().padStart(4, '0')}`;
}

// GET /api/production/orders - Get all production orders
router.get('/orders', authenticateToken, async (req, res) => {
  try {
    const { status, priority, customer } = req.query;
    const where = {};
    
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (customer) where.customer_name = { contains: customer, mode: 'insensitive' };

    const orders = await prisma.productionorder.findMany({
      where,
      include: {
        customer: true,
        finishedgood: true,
        job: true
      }
    });

    res.json({ success: true, data: orders });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch production orders', message: error.message });
  }
});

// POST /api/production/orders - Create new production order (via change request)
router.post('/orders', authenticateToken, async (req, res) => {
  try {
    const {
      order_number: provided_order_number,
      order_items, // Array of products with quantities and job_ids
      customer_id,
      customer_name: provided_customer_name,
      priority = 'MEDIUM',
      due_date,
      attachments,
      notes,
      justification,
      created_by
    } = req.body;

    const user = req.user;

    // Validate input data
    const validationErrors = validateMultiProductOrderData({
      order_number: provided_order_number,
      order_items,
      customer_name: provided_customer_name,
      customer_id,
      due_date,
      attachments,
      notes
    });

    if (validationErrors.length > 0) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validationErrors 
      });
    }

    let customer_name = provided_customer_name || '';
    if (customer_id && !customer_name) {
      const c = await prisma.customer.findUnique({ where: { customer_id } });
      customer_name = c?.name || '';
    }

    const order_number = provided_order_number && provided_order_number.length > 0
      ? provided_order_number
      : await getNextOrderNumber();

    // Prepare the data for change request
    const orderData = {
      order_number,
      customer_id: customer_id || null,
      customer_name,
      order_items: order_items || [], // Array of product items
      priority,
      due_date,
      attachments: attachments || null,
      notes: notes || null,
      created_by: created_by || user.id || 'system'
    };

    // Create change request instead of direct creation
    const changeRequest = await prisma.changeRequest.create({
      data: {
        request_type: 'CREATE',
        entity_type: 'PRODUCTION_ORDER',
        entity_id: null,
        requested_changes: JSON.stringify(orderData),
        current_values: null,
        justification: justification || 'New production order creation',
        status: 'PENDING',
        requested_by: user.id || 'system',
        priority: priority || 'MEDIUM'
      }
    });

    res.status(201).json({ 
      success: true, 
      data: changeRequest,
      message: 'Production order creation request submitted for admin approval',
      change_request_id: changeRequest.change_id
    });

    // For now, if user is admin, auto-approve the request
    if (user.role === 'admin') {
      try {
        // Create the production order directly
        const order = await prisma.productionOrder.create({
          data: {
            order_number: orderData.order_number,
            customer_id: orderData.customer_id,
            customer_name: orderData.customer_name,
            priority: orderData.priority,
            due_date: new Date(orderData.due_date),
            attachments: orderData.attachments ? JSON.stringify(orderData.attachments) : null,
            notes: orderData.notes,
            created_by: orderData.created_by
          }
        });

        // Create order items for each product
        const createdItems = [];
        for (const item of orderData.order_items) {
          // Generate job IDs for this product
          const jobIds = [];
          for (let i = 0; i < (item.job_count || 1); i++) {
            jobIds.push(await getNextJobId());
          }

          const orderItem = await prisma.productionOrderItem.create({
            data: {
              order_id: order.order_id,
              sku_product: item.sku_product,
              quantity: parseInt(item.quantity),
              job_ids: JSON.stringify(jobIds),
              status: 'PENDING'
            }
          });
          createdItems.push(orderItem);

          // Create corresponding job entries
          for (const jobId of jobIds) {
            await prisma.job.create({
              data: {
                job_number: jobId,
                production_order_id: order.order_id,
                finished_good_id: item.sku_product,
                quantity: Math.ceil(parseInt(item.quantity) / jobIds.length) // Distribute quantity across jobs
              }
            });
          }
        }

        // Update change request to approved
        await prisma.changeRequest.update({
          where: { change_id: changeRequest.change_id },
          data: {
            status: 'APPROVED',
            reviewed_by: user.id,
            reviewed_at: new Date()
          }
        });

        // Automatically create QA batch for this production order
        try {
          // Create QA batches for each product in the order
          for (const item of createdItems) {
            // Generate batch number (BAT-000001 format)
            const lastBatch = await prisma.qCBatch.findFirst({
              orderBy: { batch_number: 'desc' }
            });

            let batchNumber = 'BAT-000001';
            if (lastBatch) {
              const lastNumber = parseInt(lastBatch.batch_number.split('-')[1]);
              const nextNumber = (lastNumber + 1).toString().padStart(6, '0');
              batchNumber = `BAT-${nextNumber}`;
            }

            // Get product info
            const finishedGood = await prisma.finishedGood.findUnique({
              where: { finished_good_id: item.sku_product }
            });

            // Create QA batch
            const qaBatch = await prisma.qCBatch.create({
              data: {
                batch_number: batchNumber,
                production_order_id: order.order_id,
                product_name: finishedGood?.product_name || 'Unknown Product',
                batch_size: item.quantity,
                status: 'UNDER_TESTING'
              }
            });

            // Create default workflow steps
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

            await Promise.all(
              DEFAULT_WORKFLOW_STEPS.map(step =>
                prisma.qCWorkflowStep.create({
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
          }
        } catch (qaError) {
          console.error('❌ Failed to create QA batch for production order:', qaError);
          // Don't fail the production order creation if QA batch creation fails
        }

        return res.status(201).json({ 
          success: true, 
          data: order, 
          message: 'Production order created successfully (auto-approved)' 
        });
      } catch (autoApproveError) {
        console.error('Error in auto-approval:', autoApproveError);
        // Return the change request even if auto-approval fails
      }
    }

  } catch (error) {
    console.error('Error creating production order:', error);
    res.status(500).json({ error: 'Failed to create production order', message: error.message });
  }
});

// PUT /api/production/orders/:id - Update production order
router.put('/orders/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    if (updateData.quantity) updateData.quantity = parseInt(updateData.quantity);
    if (updateData.due_date) updateData.due_date = new Date(updateData.due_date);

    const order = await prisma.productionOrder.update({
      where: { order_id: id },
      data: updateData,
      include: {
        finished_good: true,
        jobs: true
      }
    });

    res.json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update production order', message: error.message });
  }
});

// POST /api/production/orders/:id/schedule - Schedule production order (create job)
router.post('/orders/:id/schedule', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      quantity,
      equipment_id,
      equipment_ids = [],
      operators = [],
      scheduled_date,
      time_from,
      time_to,
      production_planned_qty
    } = req.body;

    // Get all selected equipment IDs
    const selectedEquipmentIds = equipment_ids.length > 0 ? equipment_ids : (equipment_id ? [equipment_id] : []);
    
    if (selectedEquipmentIds.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'At least one equipment must be selected',
        message: 'Equipment is required' 
      });
    }

    if (!scheduled_date) {
      return res.status(400).json({ 
        success: false, 
        error: 'Scheduled date is required',
        message: 'Please select a scheduled date' 
      });
    }

    if (!time_from || !time_to) {
      return res.status(400).json({ 
        success: false, 
        error: 'Start and end time are required',
        message: 'Please enter start and end time' 
      });
    }

    if (!quantity || isNaN(parseInt(quantity))) {
      return res.status(400).json({ 
        success: false, 
        error: 'Valid quantity is required',
        message: 'Please enter a valid quantity' 
      });
    }

    // Get production order
    const order = await prisma.productionOrder.findUnique({
      where: { order_id: id },
      include: { finished_good: true }
    });

    if (!order) {
      return res.status(404).json({ 
        success: false, 
        error: 'Production order not found',
        message: 'Order not found' 
      });
    }

    // Parse and validate date
    const dateParsed = parseDateFlexible(scheduled_date);
    if (!dateParsed) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid scheduled_date format',
        message: 'Please enter a valid date' 
      });
    }

    // Generate job number
    let job_number;
    try {
      job_number = await getNextSequence('JOB', { prefix: 'JOB-', padLength: 5 });
    } catch (err) {
      job_number = await getNextJobNumber();
    }

    // Create job
    const job = await prisma.job.create({
      data: {
        job_number,
        production_order_id: id,
        finished_good_id: order.sku_product,
        quantity: parseInt(quantity),
        status: 'SCHEDULED'
      }
    });

    // Calculate quantity per equipment (distribute evenly)
    const totalQuantity = parseInt(quantity);
    const quantityPerEquipment = Math.floor(totalQuantity / selectedEquipmentIds.length);
    const remainingQuantity = totalQuantity % selectedEquipmentIds.length;

    // Create production schedules for each selected equipment
    const schedules = [];
    for (let i = 0; i < selectedEquipmentIds.length; i++) {
      const equipmentId = selectedEquipmentIds[i];
      // Distribute remaining quantity to first few equipment
      const assignedQuantity = quantityPerEquipment + (i < remainingQuantity ? 1 : 0);
      
      const schedule = await prisma.productionSchedule.create({
        data: {
          equipment_id: equipmentId,
          job_id: job.job_id,
          finished_good_id: order.sku_product,
          balanced_qty_to_process: assignedQuantity,
          production_planned_qty: parseInt(production_planned_qty || quantity),
          scheduled_date: dateParsed,
          time_from,
          time_to,
          status: 'SCHEDULED'
        }
      });
      
      schedules.push(schedule);
    }

    // Update order status
    await prisma.productionOrder.update({
      where: { order_id: id },
      data: { status: 'IN_PROGRESS' }
    });

    // --- Reserve raw materials as SCHEDULED stock movements tied to this JOB ---
    try {
      // Remove any existing reservations for this job to avoid duplicates (e.g., re-schedule)
      await prisma.stockmovement.deleteMany({ where: { punch_in_out: 'SCHEDULED', reference: job.job_number } });

      // Find an active BOM for the finished good
      const bom = await prisma.bOM.findFirst({
        where: { finished_good_id: order.sku_product, status: { in: ['Active', 'ACTIVE'] } },
        include: { items: true },
        orderBy: { created_at: 'desc' },
      });
      if (bom && Array.isArray(bom.items) && bom.items.length > 0) {
        const requiredPerUnit = bom.items.map(i => ({ raw_material_id: i.raw_material_id, qtyPerUnit: Number(i.quantity) || 0 }));
        const totalUnits = parseInt(production_planned_qty || quantity);
        for (const item of requiredPerUnit) {
          const totalRequired = Math.ceil(item.qtyPerUnit * totalUnits);
          if (totalRequired <= 0) continue;
          // Choose a stock record (largest live stock) for this raw material
          const stock = await prisma.stock.findFirst({
            where: { raw_material_id: item.raw_material_id },
            orderBy: { live_stock: 'desc' },
          });
          if (!stock) continue; // No stock to reserve against
          // Record SCHEDULED reservation (does not deduct live_stock now)
          await prisma.stockmovement.create({
            data: {
              date_of_movement: dateParsed,
              month: (dateParsed.getMonth?.() || new Date().getMonth()) + 1,
              year: (dateParsed.getFullYear?.() || new Date().getFullYear()),
              raw_material_id: item.raw_material_id,
              quantity: totalRequired,
              live_stock: stock.live_stock,
              punch_in_out: 'SCHEDULED',
              location_id: stock.location_id,
              reference: job.job_number, // JOB-xxxxx
              user: 'system',
              from: 'Warehouse',
              to: 'Production',
              image: null,
              time: time_from || null,
              quality_issue: null,
            },
          });
        }
      }
    } catch (e) {
      // Soft-fail reservation logic; do not block scheduling
      console.warn('Reservation generation failed:', e?.message || e);
    }

    res.status(201).json({ 
      success: true, 
      data: { job, schedules },
      message: `Job scheduled successfully across ${selectedEquipmentIds.length} equipment` 
    });

  } catch (error) {
    console.error('Schedule job error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to schedule job', 
      message: error.message,
      details: error.stack 
    });
  }
});

// GET /api/production/jobs - Get all jobs
router.get('/jobs', authenticateToken, async (req, res) => {
  try {
    const jobs = await prisma.job.findMany({
      include: {
        production_order: true,
        finished_good: true,
        schedules: {
          include: {
            equipment: true
          }
        }
      },
      orderBy: { created_at: 'desc' }
    });

    res.json({ success: true, data: jobs });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch jobs', message: error.message });
  }
});

// GET /api/production/equipment - Get all equipment
router.get('/equipment', authenticateToken, async (req, res) => {
  try {
    const equipment = await prisma.equipment.findMany({
      include: {
        schedules: {
          where: {
            scheduled_date: {
              gte: new Date()
            }
          }
        }
      },
      orderBy: { equipment_name: 'asc' }
    });

    res.json({ success: true, data: equipment });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch equipment', message: error.message });
  }
});

// GET /api/production/schedule - Get production schedule (for Gantt chart)
router.get('/schedule', authenticateToken, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const where = {};
    if (startDate && endDate) {
      where.scheduled_date = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      };
    }

    const schedules = await prisma.productionSchedule.findMany({
      where,
      include: {
        equipment: true,
        job: {
          include: {
            production_order: true,
            finished_good: true
          }
        },
        finished_good: true
      },
      orderBy: { scheduled_date: 'asc' }
    });

    // Enrich schedules with batch and materials data
    const enrichedSchedules = await Promise.all(
      schedules.map(async (schedule) => {
        let batchData = null;
        let materialsData = [];
        let stagesData = [];

        // Try to find the batch for this job (batch may be linked via job or production_order)
        if (schedule.job?.finished_good_id) {
          // Find batch that has this finished good
          const batch = await prisma.ProductionBatch.findFirst({
            where: {
              OR: [
                { product_code: schedule.job.finished_good?.sku },
                { product_name: schedule.job.finished_good?.name }
              ]
            },
            include: {
              stages: true
            }
          });

          if (batch) {
            batchData = batch;

            // Extract BOM from batch notes and get materials
            if (batch.notes && batch.notes.includes('BOM_ID:')) {
              const bomMatch = batch.notes.match(/BOM_ID:([a-f0-9-]+)/);
              if (bomMatch && bomMatch[1]) {
                const bomId = bomMatch[1];
                const bom = await prisma.bom.findUnique({
                  where: { bom_id: bomId },
                  include: {
                    bomitem: {
                      include: {
                        rawmaterial: true
                      }
                    }
                  }
                });

                if (bom && bom.bomitem) {
                  materialsData = bom.bomitem.map((item) => ({
                    raw_material_id: item.raw_material_id,
                    material_name: item.rawmaterial.material_name,
                    quantity_per_unit: item.quantity,
                    uom: item.rawmaterial.uom || 'units',
                    total_required: (schedule.production_planned_qty || 0) * item.quantity,
                    specifications: item.rawmaterial.specifications
                  }));
                }
              }
            }

            // Get stage details for this batch, focused on equipment
            stagesData = batch.stages.map((stage) => ({
              stage_id: stage.stage_id,
              stage_name: stage.stage_name,
              equipment_used: stage.equipment_used,
              status: stage.status
            }));
          }
        }

        return {
          ...schedule,
          batch_data: batchData ? {
            batch_id: batchData.batch_id,
            batch_number: batchData.batch_number,
            product_name: batchData.product_name,
            product_code: batchData.product_code,
            status: batchData.status,
            progress_percentage: batchData.progress_percentage,
            stages: stagesData
          } : null,
          materials_required: materialsData
        };
      })
    );

    res.json({ success: true, data: enrichedSchedules });
  } catch (error) {
    console.error('Schedule fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch production schedule', message: error.message });
  }
});

// GET /api/production/finished-goods - Get all finished goods
router.get('/finished-goods', authenticateToken, async (req, res) => {
  try {
    const finishedGoods = await prisma.finishedGood.findMany({
      orderBy: {
        created_at: 'desc'
      }
    });

    res.json({
      success: true,
      data: finishedGoods
    });
  } catch (error) {
    console.error('Error fetching finished goods:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch finished goods',
      message: error.message
    });
  }
});

// Helper function to generate next job ID
async function getNextJobId() {
  try {
    const lastJob = await prisma.job.findFirst({
      orderBy: { job_number: 'desc' }
    });
    
    if (!lastJob) {
      return 'JOB-000001';
    }
    
    const lastNumber = parseInt(lastJob.job_number.split('-')[1]);
    const nextNumber = (lastNumber + 1).toString().padStart(6, '0');
    return `JOB-${nextNumber}`;
  } catch (error) {
    console.error('Error generating job ID:', error);
    return `JOB-${Date.now()}`;
  }
}

// Enhanced validation helper for multi-product orders
function validateMultiProductOrderData(data, isUpdate = false) {
  const errors = [];
  
  if (!isUpdate && !data.order_number) {
    errors.push('Order Number is required');
  }
  
  if (!data.order_items || !Array.isArray(data.order_items) || data.order_items.length === 0) {
    errors.push('At least one product item is required');
  } else {
    data.order_items.forEach((item, index) => {
      if (!item.sku_product) {
        errors.push(`Item ${index + 1}: SKU/Product is mandatory and must exist in Product Master`);
      }
      
      if (!item.quantity || isNaN(parseInt(item.quantity)) || parseInt(item.quantity) <= 0) {
        errors.push(`Item ${index + 1}: Quantity is mandatory and must be numeric`);
      }
    });
  }
  
  if (!data.customer_name && !data.customer_id) {
    errors.push('Customer Name is mandatory and must exist in Customer Master');
  }
  
  if (!data.due_date) {
    errors.push('Due Date is mandatory');
  }
  
  if (data.notes && data.notes.length > 250) {
    errors.push('Notes must not exceed 250 characters');
  }
  
  // Validate attachments if provided
  if (data.attachments) {
    const allowedFormats = ['pdf', 'docx', 'xlsx', 'doc', 'xls'];
    const attachments = Array.isArray(data.attachments) ? data.attachments : JSON.parse(data.attachments || '[]');
    
    for (const attachment of attachments) {
      const ext = attachment.split('.').pop().toLowerCase();
      if (!allowedFormats.includes(ext)) {
        errors.push(`Attachment ${attachment} has invalid format. Allowed: PDF, DOCX, XLSX`);
      }
    }
  }
  
  return errors;
}

// Legacy validation helper for backward compatibility
function validateProductionOrderData(data, isUpdate = false) {
  const errors = [];
  
  if (!isUpdate && !data.order_number) {
    errors.push('Order Number is required');
  }
  
  if (!data.sku_product) {
    errors.push('SKU/Product is mandatory and must exist in Product Master');
  }
  
  if (!data.customer_name && !data.customer_id) {
    errors.push('Customer Name is mandatory and must exist in Customer Master');
  }
  
  if (!data.quantity || isNaN(parseInt(data.quantity)) || parseInt(data.quantity) <= 0) {
    errors.push('Quantity is mandatory and must be numeric');
  }
  
  if (!data.due_date) {
    errors.push('Due Date is mandatory');
  }
  
  if (data.notes && data.notes.length > 250) {
    errors.push('Notes must not exceed 250 characters');
  }
  
  // Validate attachments if provided
  if (data.attachments) {
    const allowedFormats = ['pdf', 'docx', 'xlsx', 'doc', 'xls'];
    const attachments = Array.isArray(data.attachments) ? data.attachments : JSON.parse(data.attachments || '[]');
    
    for (const attachment of attachments) {
      const ext = attachment.split('.').pop().toLowerCase();
      if (!allowedFormats.includes(ext)) {
        errors.push(`Attachment ${attachment} has invalid format. Allowed: PDF, DOCX, XLSX`);
      }
    }
  }
  
  return errors;
}

// POST /api/production/change-requests - Create a change request
router.post('/change-requests', authenticateToken, async (req, res) => {
  try {
    const {
      request_type,
      entity_id,
      requested_changes,
      current_values,
      justification,
      priority = 'MEDIUM',
      change_category,
      change_reason
    } = req.body;
    
    const user = req.user;
    
    // Validate the requested changes for production orders
    if (request_type !== 'CREATE' && request_type !== 'UPDATE' && request_type !== 'DELETE') {
      return res.status(400).json({ error: 'Invalid request type. Must be CREATE, UPDATE, or DELETE' });
    }
    
    // For production order changes, basic validation only
    if (request_type === 'UPDATE' && !entity_id) {
      return res.status(400).json({ error: 'Entity ID is required for UPDATE requests' });
    }
    
    // Create enhanced justification with category and reason
    const enhancedJustification = {
      justification: justification || null,
      change_category: change_category || null,
      change_reason: change_reason || null
    };

    const changeRequest = await prisma.changeRequest.create({
      data: {
        request_type,
        entity_type: 'PRODUCTION_ORDER',
        entity_id: entity_id || null,
        requested_changes: JSON.stringify(requested_changes),
        current_values: current_values ? JSON.stringify(current_values) : null,
        justification: JSON.stringify(enhancedJustification),
        status: 'PENDING',
        requested_by: user.id,
        priority
      }
    });
    
    res.status(201).json({ 
      success: true, 
      data: changeRequest,
      message: 'Change request submitted for admin approval'
    });
  } catch (error) {
    console.error('Error creating change request:', error);
    res.status(500).json({ error: 'Failed to create change request', message: error.message });
  }
});

// GET /api/production/change-requests - Get all change requests
router.get('/change-requests', authenticateToken, async (req, res) => {
  try {
    const { status, request_type } = req.query;
    const where = { entity_type: 'PRODUCTION_ORDER' };
    
    if (status) where.status = status;
    if (request_type) where.request_type = request_type;
    
    const changeRequests = await prisma.changeRequest.findMany({
      where,
      include: {
        production_order: {
          include: {
            order_items: {
              include: {
                finished_good: true
              }
            },
            jobs: true,
            customer: true
          }
        }
      },
      orderBy: { requested_at: 'desc' }
    });
    
    res.json({ success: true, data: changeRequests });
  } catch (error) {
    console.error('Error fetching change requests:', error);
    res.status(500).json({ error: 'Failed to fetch change requests', message: error.message });
  }
});

// PUT /api/production/change-requests/:id/approve - Approve a change request
router.put('/change-requests/:id/approve', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;
    
    // Check if user is admin
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Only administrators can approve change requests' });
    }
    
    const changeRequest = await prisma.changeRequest.findUnique({
      where: { change_id: id }
    });
    
    if (!changeRequest) {
      return res.status(404).json({ error: 'Change request not found' });
    }
    
    if (changeRequest.status !== 'PENDING') {
      return res.status(400).json({ error: 'Change request has already been processed' });
    }
    
    // Process the change request
    const requestedChanges = JSON.parse(changeRequest.requested_changes);
    
    if (changeRequest.request_type === 'CREATE') {
      // Check if this is a multi-product order
      if (requestedChanges.order_items && Array.isArray(requestedChanges.order_items)) {
        // Multi-product order creation
        const order = await prisma.productionOrder.create({
          data: {
            order_number: requestedChanges.order_number,
            customer_id: requestedChanges.customer_id,
            customer_name: requestedChanges.customer_name,
            priority: requestedChanges.priority,
            due_date: new Date(requestedChanges.due_date),
            attachments: requestedChanges.attachments ? JSON.stringify(requestedChanges.attachments) : null,
            notes: requestedChanges.notes,
            created_by: changeRequest.requested_by
          }
        });

        // Create order items for each product
        for (const item of requestedChanges.order_items) {
          // Generate job IDs for this product
          const jobIds = [];
          for (let i = 0; i < (item.job_count || 1); i++) {
            jobIds.push(await getNextJobId());
          }

          await prisma.productionOrderItem.create({
            data: {
              order_id: order.order_id,
              sku_product: item.sku_product,
              quantity: parseInt(item.quantity),
              job_ids: JSON.stringify(jobIds),
              status: 'PENDING'
            }
          });

          // Create corresponding job entries
          for (const jobId of jobIds) {
            await prisma.job.create({
              data: {
                job_number: jobId,
                production_order_id: order.order_id,
                finished_good_id: item.sku_product,
                quantity: Math.ceil(parseInt(item.quantity) / jobIds.length)
              }
            });
          }
        }
      } else {
        // Legacy single-product order creation
        const jobId = await getNextJobId();
        
        const order = await prisma.productionOrder.create({
          data: {
            ...requestedChanges,
            due_date: new Date(requestedChanges.due_date),
            attachments: requestedChanges.attachments ? JSON.stringify(requestedChanges.attachments) : null,
            created_by: changeRequest.requested_by
          }
        });

        // Create single order item for backward compatibility
        if (requestedChanges.sku_product && requestedChanges.quantity) {
          await prisma.productionOrderItem.create({
            data: {
              order_id: order.order_id,
              sku_product: requestedChanges.sku_product,
              quantity: parseInt(requestedChanges.quantity),
              job_ids: JSON.stringify([jobId]),
              status: 'PENDING'
            }
          });

          await prisma.job.create({
            data: {
              job_number: jobId,
              production_order_id: order.order_id,
              finished_good_id: requestedChanges.sku_product,
              quantity: parseInt(requestedChanges.quantity)
            }
          });
        }
      }
      
    } else if (changeRequest.request_type === 'UPDATE') {
      // Update existing production order
      const updateData = {
        ...requestedChanges,
        due_date: requestedChanges.due_date ? new Date(requestedChanges.due_date) : undefined,
        attachments: requestedChanges.attachments ? JSON.stringify(requestedChanges.attachments) : undefined,
        updated_at: new Date()
      };
      
      // Remove order_items from main update data if present
      delete updateData.order_items;
      
      await prisma.productionOrder.update({
        where: { order_id: changeRequest.entity_id },
        data: updateData
      });

      // Handle order items updates if provided
      if (requestedChanges.order_items && Array.isArray(requestedChanges.order_items)) {
        // For simplicity, we'll delete existing items and create new ones
        // In a production system, you might want more sophisticated update logic
        await prisma.productionOrderItem.deleteMany({
          where: { order_id: changeRequest.entity_id }
        });

        for (const item of requestedChanges.order_items) {
          const jobIds = [];
          for (let i = 0; i < (item.job_count || 1); i++) {
            jobIds.push(await getNextJobId());
          }

          await prisma.productionOrderItem.create({
            data: {
              order_id: changeRequest.entity_id,
              sku_product: item.sku_product,
              quantity: parseInt(item.quantity),
              job_ids: JSON.stringify(jobIds),
              status: item.status || 'PENDING'
            }
          });
        }
      }
    }
    
    // Update change request status
    await prisma.changeRequest.update({
      where: { change_id: id },
      data: {
        status: 'APPROVED',
        reviewed_by: user.id,
        reviewed_at: new Date()
      }
    });
    
    res.json({ 
      success: true, 
      message: 'Change request approved and changes applied successfully'
    });
    
  } catch (error) {
    console.error('Error approving change request:', error);
    res.status(500).json({ error: 'Failed to approve change request', message: error.message });
  }
});

// PUT /api/production/change-requests/:id/reject - Reject a change request
router.put('/change-requests/:id/reject', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { rejection_reason } = req.body;
    const user = req.user;
    
    // Check if user is admin
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Only administrators can reject change requests' });
    }
    
    const changeRequest = await prisma.changeRequest.findUnique({
      where: { change_id: id }
    });
    
    if (!changeRequest) {
      return res.status(404).json({ error: 'Change request not found' });
    }
    
    if (changeRequest.status !== 'PENDING') {
      return res.status(400).json({ error: 'Change request has already been processed' });
    }
    
    await prisma.changeRequest.update({
      where: { change_id: id },
      data: {
        status: 'REJECTED',
        reviewed_by: user.id,
        reviewed_at: new Date(),
        justification: rejection_reason ? `${changeRequest.justification || ''}\n\nRejection Reason: ${rejection_reason}` : changeRequest.justification
      }
    });
    
    res.json({ 
      success: true, 
      message: 'Change request rejected successfully'
    });
    
  } catch (error) {
    console.error('Error rejecting change request:', error);
    res.status(500).json({ error: 'Failed to reject change request', message: error.message });
  }
});

export default router;


