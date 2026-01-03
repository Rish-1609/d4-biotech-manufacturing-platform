import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';
import { sendStockAlert } from '../utils/mailer.js';
import multer from 'multer';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();
const upload = multer({ storage: multer.memoryStorage() });

// Helper to convert due scheduled reservations into consumption (OUT)
async function consumeDueReservations(prisma) {
  const now = new Date();
  // Find all scheduled movements due now or earlier
  const due = await prisma.stockmovement.findMany({
    where: {
      punch_in_out: 'SCHEDULED',
      date_of_movement: { lte: now },
    },
  });
  if (due.length === 0) return 0;
  let converted = 0;
  for (const m of due) {
    // Adjust stock
    const stock = await prisma.stock.findFirst({
      where: { raw_material_id: m.raw_material_id, location_id: m.location_id },
    });
    if (!stock) continue;
    const qty = Number(m.quantity) || 0;
    const newStock = Math.max(0, (stock.live_stock || 0) - qty);
    await prisma.stock.update({ where: { stock_id: stock.stock_id }, data: { live_stock: newStock } });
    // Flip movement to OUT
    await prisma.stockmovement.update({
      where: { movement_id: m.movement_id },
      data: {
        punch_in_out: 'OUT',
      },
    });
    converted += 1;
  }
  return converted;
}

// GET /api/stock - Get all stock items (basic list for UI)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const stocks = await prisma.stock.findMany({
      include: {
        rawmaterial: true,
        warehouse: true,
      },
      orderBy: { stock_id: 'asc' }
    });

    res.json(stocks);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stock', message: error.message });
  }
});

// GET /api/stock/overview - Stock overview with metrics
router.get('/overview', authenticateToken, async (req, res) => {
  try {
    // Compute future reservations to derive available stock
    const futureReservations = await prisma.stockmovement.findMany({
      where: {
        punch_in_out: 'SCHEDULED',
        date_of_movement: { gt: new Date() },
      },
      select: { raw_material_id: true, location_id: true, quantity: true },
    });
    const reservedMap = new Map(); // key `${raw_material_id}__${location_id}` -> sum qty
    for (const r of futureReservations) {
      const key = `${r.raw_material_id}__${r.location_id}`;
      reservedMap.set(key, (reservedMap.get(key) || 0) + Number(r.quantity || 0));
    }
    // Get all stock items with raw material and warehouse
    const stocks = await prisma.stock.findMany({
      include: {
        rawmaterial: true,
        warehouse: true,
      },
    });

    // Map supplier info and data for each stock
    const items = stocks.map(stock => {
      const key = `${stock.raw_material_id}__${stock.location_id}`;
      const reserved = reservedMap.get(key) || 0;
      const available = Math.max(0, (stock.live_stock || 0) - reserved);
      return {
        ...stock,
        item_id: stock.rawmaterial?.item_id,
        category: stock.rawmaterial?.category,
        type: stock.rawmaterial?.type,
        moq: stock.moq ?? stock.rawmaterial?.moq,
        uom: stock.uom ?? stock.rawmaterial?.uom,
        specification: stock.specification ?? stock.rawmaterial?.specification,
        supplier_name: '',
        supplier_pocs: [],
        lead_time: stock.lead_time ?? null,
        image: stock.image ?? stock.rawmaterial?.image,
        reserved_stock: reserved,
        available_stock: available,
      };
    });

    // Metrics
    const totalItems = items.length;
    const totalValue = items.reduce((sum, s) => sum + ((s.available_stock ?? s.live_stock) * s.rate), 0);
    const lowStockItems = items.filter(s => s.live_stock <= s.minimum_level).length;
    const outOfStockItems = items.filter(s => s.live_stock === 0).length;

    res.json({
      success: true,
      data: {
        metrics: {
          totalItems,
          totalValue,
          lowStockItems,
          outOfStockItems,
        },
        items,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stock overview', message: error.message });
  }
});

// GET /api/stock/movements - List stock movements with filtering/sorting/search
router.get('/movements', authenticateToken, async (req, res) => {
  try {
    // Before listing, auto-consume any due scheduled reservations
    try { await consumeDueReservations(prisma); } catch (e) { /* soft fail */ }
    const {
      search,
      type,
      category,
      sortBy = 'date_of_movement',
      order = 'desc',
      from,
      to,
      item_id,
      fromDateTime,
      toDateTime,
    } = req.query;

    const where = {};
    // Multi-select support for type
    if (type) {
      if (Array.isArray(type)) where.punch_in_out = { in: type };
      else if (typeof type === 'string' && type) where.punch_in_out = { in: [type] };
    }
    // Multi-select support for category
    if (category) {
      if (Array.isArray(category)) where.raw_material = { category: { in: category } };
      else if (typeof category === 'string' && category) where.raw_material = { category: { in: [category] } };
    }
    // Multi-select support for item_id
    if (item_id) {
      if (Array.isArray(item_id)) where.raw_material = { ...(where.raw_material || {}), item_id: { in: item_id } };
      else if (typeof item_id === 'string' && item_id) where.raw_material = { ...(where.raw_material || {}), item_id: { in: [item_id] } };
    }
    if (from) where.from = { contains: from, mode: 'insensitive' };
    if (to) where.to = { contains: to, mode: 'insensitive' };

    // Date-time range filter
    if (fromDateTime || toDateTime) {
      where.date_of_movement = {};
      if (fromDateTime) where.date_of_movement.gte = new Date(fromDateTime);
      if (toDateTime) where.date_of_movement.lte = new Date(toDateTime);
    }

    if (search) {
      where.OR = [
        { reference: { contains: search, mode: 'insensitive' } },
        { user: { contains: search, mode: 'insensitive' } },
        { from: { contains: search, mode: 'insensitive' } },
        { to: { contains: search, mode: 'insensitive' } },
      ];
    }

    const movements = await prisma.stockmovement.findMany({
      where,
      include: {
        raw_material: true,
        warehouse: true,
      },
      orderBy: { [sortBy]: order },
    });

    res.json({ success: true, data: movements });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stock movements', message: error.message });
  }
});

// POST /api/stock/movement - Add new movement (with image upload)
router.post('/movement', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const {
      raw_material_id,
      location_id,
      quantity,
      punch_in_out,
      reference,
      user,
      from,
      to,
      time,
      quality_issue
    } = req.body;

    // Validate required fields
    if (!raw_material_id || !location_id || !quantity || !punch_in_out) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const qty = Number(quantity);
    if (isNaN(qty) || qty <= 0) {
      return res.status(400).json({ error: 'Quantity must be a positive number' });
    }
    if (!['IN', 'OUT', 'SCHEDULED'].includes(punch_in_out)) {
      return res.status(400).json({ error: 'Invalid punch_in_out value' });
    }

    // Find the stock record
    const stock = await prisma.stock.findFirst({
      where: { raw_material_id, location_id },
    });
    if (!stock) return res.status(404).json({ error: 'Stock record not found' });

    // Update stock based on type
    let newStock = stock.live_stock;
    if (punch_in_out === 'IN') {
      newStock += qty;
      await prisma.stock.update({ where: { stock_id: stock.stock_id }, data: { live_stock: newStock } });
    } else if (punch_in_out === 'OUT') {
      if (stock.live_stock < qty) return res.status(400).json({ error: 'Insufficient stock' });
      newStock -= qty;
      await prisma.stock.update({ where: { stock_id: stock.stock_id }, data: { live_stock: newStock } });
    } else if (punch_in_out === 'SCHEDULED') {
      // Do not change live_stock now; reservation reflected in overview
      // Required: reference should include JOB-xxxx to tie to job
      if (!reference || !reference.startsWith('JOB-')) {
        return res.status(400).json({ error: 'SCHEDULED movements must reference a JOB-xxxx' });
      }
    }

    // Record movement
    const movement = await prisma.stockmovement.create({
      data: {
        // For SCHEDULED, use provided future date in `from` or `time`? We keep current date; frontend should pass schedule datetime via fromDateTime not yet supported. Use now for audit.
        date_of_movement: new Date(),
        month: new Date().getMonth() + 1,
        year: new Date().getFullYear(),
        raw_material_id,
        quantity: qty,
        live_stock: newStock,
        punch_in_out,
        location_id,
        reference,
        user,
        from,
        to,
        image: req.file ? req.file.buffer.toString('base64') : null,
        time: time || null,
        quality_issue: quality_issue || null
      },
    });

    // Auto-sync to QC Materials when new stock movement is created
    try {
      await syncStockMovementToQC(raw_material_id, location_id, movement);
    } catch (error) {
      console.warn('Failed to sync stock movement to QC:', error);
      // Don't fail the main operation if QC sync fails
    }

    res.status(201).json({ success: true, message: 'Stock movement recorded', data: movement });
  } catch (error) {
    console.error('Failed to record stock movement:', error);
    res.status(500).json({ error: 'Failed to record stock movement', message: error.message });
  }
});

// Helper function to sync stock movements to QC materials
async function syncStockMovementToQC(rawMaterialId, locationId, movement) {
  try {
    // Get stock item with raw material details
    const stock = await prisma.stock.findFirst({
      where: { 
        raw_material_id: rawMaterialId,
        location_id: locationId 
      },
      include: {
        raw_material: {
          include: {
            supplierLinks: {
              include: {
                supplier: true
              }
            }
          }
        },
        warehouse: true
      }
    });

    if (!stock) return;

    const supplier = stock.raw_material.supplierLinks[0]?.supplier;
    const materialType = stock.raw_material.category === 'Packaging' ? 'PACKAGING_MATERIAL' : 'RAW_MATERIAL';
    
    // Check if QC material already exists for this raw material
    const existingQCMaterial = await prisma.QCMaterial.findFirst({
      where: {
        material_code: stock.raw_material.item_id
      }
    });

    if (!existingQCMaterial) {
      // Create new QC material entry
      await prisma.QCMaterial.create({
        data: {
          material_name: stock.raw_material.name,
          material_code: stock.raw_material.item_id,
          material_type: materialType,
          category: stock.raw_material.category,
          supplier: supplier?.supplier_name || null,
          supplier_id: supplier?.supplier_id || null,
          current_stock: stock.live_stock,
          initial_stock: stock.live_stock,
          batch_number: stock.batch_no,
          quality_status: movement.quality_issue ? 'FAILED' : 'PENDING',
          reference_number: movement.reference,
          description: movement.quality_issue ? `Quality Issue: ${movement.quality_issue}` : null
        }
      });
    } else {
      // Update existing QC material with current stock and status
      const updateData = {
        current_stock: stock.live_stock,
      };

      // If there's a quality issue in the movement, update status
      if (movement.quality_issue) {
        updateData.quality_status = 'FAILED';
        updateData.description = `Quality Issue: ${movement.quality_issue}`;
      }

      await prisma.QCMaterial.update({
        where: { qc_material_id: existingQCMaterial.qc_material_id },
        data: updateData
      });
    }
  } catch (error) {
    console.error('Error syncing stock movement to QC:', error);
    throw error;
  }
}

// DELETE /api/stock/movement/:id - Delete movement and revert stock
router.delete('/movement/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const movement = await prisma.stockmovement.findUnique({ where: { movement_id: id } });
    if (!movement) return res.status(404).json({ error: 'Movement not found' });

    // Find the stock record
    const stock = await prisma.stock.findFirst({
      where: { raw_material_id: movement.raw_material_id, location_id: movement.location_id },
    });
    if (!stock) return res.status(404).json({ error: 'Stock record not found' });

    // Revert live_stock
    let revertedStock = stock.live_stock;
    if (movement.punch_in_out === 'IN') revertedStock -= movement.quantity;
    else if (movement.punch_in_out === 'OUT') revertedStock += movement.quantity;

    if (revertedStock < 0) revertedStock = 0;
    await prisma.stock.update({
      where: { stock_id: stock.stock_id },
      data: { live_stock: revertedStock },
    });

    await prisma.stockmovement.delete({ where: { movement_id: id } });

    res.json({ success: true, message: 'Stock movement deleted and stock reverted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete stock movement', message: error.message });
  }
});

// PUT /api/stock/:id - Update stock item
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    // Only allow updating fields that exist in the Stock model
    const allowedFields = [
      'batch_no',
      'live_stock',
      'uom',
      'expiry',
      'minimum_level',
      'maximum_level',
      'rate',
      'moq',
      'specification',
      'lead_time',
      'image'
    ];
    const updateData = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (['live_stock', 'minimum_level', 'maximum_level', 'moq'].includes(field)) {
          updateData[field] = Number(req.body[field]);
        } else if (field === 'rate' || field === 'lead_time') {
          updateData[field] = parseFloat(req.body[field]);
        } else if (field === 'expiry') {
          updateData[field] = req.body[field] ? new Date(req.body[field]) : null;
        } else {
          updateData[field] = req.body[field];
        }
      }
    }

    const stock = await prisma.stock.update({
      where: { stock_id: id },
      data: updateData,
    });
    res.json({ success: true, message: 'Stock item updated successfully', data: stock });

    // After updating stock, check for low stock and send email to POC(s) and company email
    if (updateData.live_stock !== undefined) {
      const stockFull = await prisma.stock.findUnique({
        where: { stock_id: id },
        include: {
          raw_material: {
            include: {
              supplierLinks: {
                include: {
                  supplier: {
                    include: {
                      pocs: true
                    }
                  }
                }
              }
            }
          },
          warehouse: true,
        },
      });

      // Find supplier and POCs
      const supplierLink = stockFull.raw_material.supplierLinks[0];
      const supplier = supplierLink?.supplier;
      const pocs = supplier?.pocs || [];
      const companyEmail = supplier?.email;

      // Alert threshold: min_level + 10
      if (stockFull.live_stock <= stockFull.minimum_level + 10) {
        const subject = `Stock Alert: ${stockFull.raw_material.name} is low`;
        const text = `Stock for ${stockFull.raw_material.name} (Batch: ${stockFull.batch_no}) is at ${stockFull.live_stock}, which is at or below the alert threshold (${stockFull.minimum_level + 10}). Please review and initiate RFQ/PO if needed.`;
        const html = `<p>${text}</p>`;

        // Collect all recipient emails (POCs + company email, unique)
        const recipients = [
          ...pocs.map(poc => poc.email).filter(Boolean),
          ...(companyEmail ? [companyEmail] : [])
        ];
        const uniqueRecipients = [...new Set(recipients)];

        // Send email to all recipients
        for (const to of uniqueRecipients) {
          await sendStockAlert({
            to,
            subject,
            text,
            html,
          });
        }
      }
    }
  } catch (error) {
    console.error('Update stock error:', error);
    res.status(500).json({ error: 'Failed to update stock item', message: error.message });
  }
});

// POST /api/stock - Add new stock item
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      raw_material_id,
      location_id,
      batch_no,
      live_stock,
      uom,
      expiry,
      minimum_level,
      maximum_level,
      rate,
      moq,
      specification,
      lead_time,
      image,
      supplier_id // <-- Accept supplier_id
    } = req.body;

    // Validate required fields
    if (!raw_material_id || !location_id || !batch_no || !uom || !supplier_id) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'raw_material_id, location_id, batch_no, uom, and supplier_id are required'
      });
    }

    // Check if supplier exists
    const supplier = await prisma.supplier.findUnique({
      where: { supplier_id }
    });
    if (!supplier) {
      return res.status(400).json({
        error: 'Invalid supplier',
        message: 'Supplier not found'
      });
    }

    // Check if warehouse exists (fix for Foreign key constraint error)
    const warehouse = await prisma.warehouse.findUnique({
      where: { location_id }
    });
    if (!warehouse) {
      return res.status(400).json({
        error: 'Invalid warehouse',
        message: 'Warehouse not found'
      });
    }

    // Link supplier to raw material if not already linked
    const existingLink = await prisma.supplierRawMaterial.findFirst({
      where: {
        supplier_id,
        raw_material_id
      }
    });
    if (!existingLink) {
      await prisma.supplierRawMaterial.create({
        data: {
          supplier_id,
          raw_material_id
        }
      });
    }

    // Create stock
    const stock = await prisma.stock.create({
      data: {
        raw_material_id,
        location_id,
        batch_no,
        live_stock: Number(live_stock),
        uom,
        expiry: expiry ? new Date(expiry) : null,
        minimum_level: Number(minimum_level),
        maximum_level: Number(maximum_level),
        rate: parseFloat(rate),
        moq: moq !== undefined ? Number(moq) : 0,
        specification: specification || '',
        lead_time: lead_time !== undefined ? parseFloat(lead_time) : null,
        image: image || null,
      }
    });

    res.status(201).json({ success: true, message: 'Stock item added successfully', data: stock });
  } catch (error) {
    res.status(500).json({ error: 'Failed to add stock item', message: error.message });
  }
});

export default router;

