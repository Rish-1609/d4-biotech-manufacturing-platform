import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// ============ ITEM MASTER ENDPOINTS ============

// GET all items with pagination and filters
router.get('/items', authenticateToken, async (req, res) => {
  try {
    const { category, status = 'active', search, skip = 0, take = 50 } = req.query;
    
    const where = {};
    if (status) where.status = status;
    if (category) where.category = category;
    if (search) {
      where.OR = [
        { item_code: { contains: search } },
        { item_name: { contains: search } },
        { description: { contains: search } }
      ];
    }

    const items = await prisma.inventoryItem.findMany({
      where,
      skip: parseInt(skip),
      take: parseInt(take),
      orderBy: { created_at: 'desc' },
    });

    const total = await prisma.inventoryItem.count({ where });

    res.json({ items, total, page: Math.floor(skip / take) + 1, pages: Math.ceil(total / take) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single item with batches and locations
router.get('/items/:item_id', authenticateToken, async (req, res) => {
  try {
    const item = await prisma.inventoryItem.findUnique({
      where: { item_id: req.params.item_id },
      include: {
        batches: true,
        stock_locations: {
          include: { warehouse: true, bin: true, batch: true },
        },
      },
    });

    if (!item) return res.status(404).json({ error: 'Item not found' });
    res.json(item);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create new item
router.post('/items', authenticateToken, async (req, res) => {
  try {
    const { item_code, item_name, category, description, unit_of_measure, batch_enabled, reorder_level, reorder_quantity, unit_cost, lead_time_days } = req.body;

    if (!item_code || !item_name || !category || !unit_of_measure) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const item = await prisma.inventoryItem.create({
      data: {
        item_code,
        item_name,
        category,
        description,
        unit_of_measure,
        batch_enabled: batch_enabled ?? true,
        reorder_level: reorder_level || 10,
        reorder_quantity: reorder_quantity || 50,
        unit_cost: unit_cost || 0,
        lead_time_days: lead_time_days || 14,
      },
    });

    res.status(201).json(item);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update item
router.put('/items/:item_id', authenticateToken, async (req, res) => {
  try {
    const item = await prisma.inventoryItem.update({
      where: { item_id: req.params.item_id },
      data: req.body,
    });
    res.json(item);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ BATCH ENDPOINTS ============

// GET batches for an item
router.get('/batches', authenticateToken, async (req, res) => {
  try {
    const { item_id, status = 'active' } = req.query;
    
    const where = {};
    if (item_id) where.item_id = item_id;
    if (status) where.status = status;

    const batches = await prisma.inventoryBatch.findMany({
      where,
      include: { item: true },
      orderBy: { created_at: 'desc' },
    });

    res.json(batches);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create batch
router.post('/batches', authenticateToken, async (req, res) => {
  try {
    const { item_id, batch_number, manufacturing_date, expiry_date, quantity_produced } = req.body;

    if (!item_id || !batch_number || !quantity_produced) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const batch = await prisma.inventoryBatch.create({
      data: {
        item_id,
        batch_number,
        manufacturing_date: manufacturing_date ? new Date(manufacturing_date) : undefined,
        expiry_date: expiry_date ? new Date(expiry_date) : undefined,
        quantity_produced,
        quantity_on_hand: quantity_produced,
      },
      include: { item: true },
    });

    res.status(201).json(batch);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ WAREHOUSE ENDPOINTS ============

// GET all warehouses
router.get('/warehouses', authenticateToken, async (req, res) => {
  try {
    const warehouses = await prisma.inventoryWarehouse.findMany({
      include: {
        bins: true,
        stock_locations: true,
      },
      orderBy: { warehouse_name: 'asc' },
    });

    res.json(warehouses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create warehouse
router.post('/warehouses', authenticateToken, async (req, res) => {
  try {
    const { warehouse_name, location_code, address, contact_person, phone } = req.body;

    if (!warehouse_name || !location_code) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const warehouse = await prisma.inventoryWarehouse.create({
      data: { warehouse_name, location_code, address, contact_person, phone },
    });

    res.status(201).json(warehouse);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ BIN ENDPOINTS ============

// GET bins for warehouse
router.get('/warehouses/:warehouse_id/bins', authenticateToken, async (req, res) => {
  try {
    const bins = await prisma.inventoryBin.findMany({
      where: { warehouse_id: req.params.warehouse_id },
      orderBy: { bin_code: 'asc' },
    });

    res.json(bins);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create bin
router.post('/warehouses/:warehouse_id/bins', authenticateToken, async (req, res) => {
  try {
    const { bin_code, bin_name, aisle, shelf, level, bin_type, capacity_units } = req.body;

    if (!bin_code || !bin_name) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const bin = await prisma.inventoryBin.create({
      data: {
        warehouse_id: req.params.warehouse_id,
        bin_code,
        bin_name,
        aisle,
        shelf,
        level,
        bin_type: bin_type || 'standard',
        capacity_units: capacity_units || 100,
      },
    });

    res.status(201).json(bin);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ STOCK LOCATION ENDPOINTS ============

// GET stock locations with filters
router.get('/stock-locations', authenticateToken, async (req, res) => {
  try {
    const { item_id, warehouse_id, bin_id } = req.query;

    const where = {};
    if (item_id) where.item_id = item_id;
    if (warehouse_id) where.warehouse_id = warehouse_id;
    if (bin_id) where.bin_id = bin_id;

    const locations = await prisma.inventoryStockLocation.findMany({
      where,
      include: {
        item: true,
        warehouse: true,
        bin: true,
        batch: true,
      },
    });

    res.json(locations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ TRANSACTION ENDPOINTS ============

// GET all transactions with filters
router.get('/transactions', authenticateToken, async (req, res) => {
  try {
    const { item_id, transaction_type, from_date, to_date, skip = 0, take = 50 } = req.query;

    const where = {};
    if (item_id) where.item_id = item_id;
    if (transaction_type) where.transaction_type = transaction_type;
    if (from_date || to_date) {
      where.transaction_date = {};
      if (from_date) where.transaction_date.gte = new Date(from_date);
      if (to_date) where.transaction_date.lte = new Date(to_date);
    }

    const transactions = await prisma.inventoryTransaction.findMany({
      where,
      include: { item: true, batch: true },
      skip: parseInt(skip),
      take: parseInt(take),
      orderBy: { transaction_date: 'desc' },
    });

    const total = await prisma.inventoryTransaction.count({ where });

    res.json({ transactions, total, page: Math.floor(skip / take) + 1, pages: Math.ceil(total / take) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST stock IN
router.post('/transactions/in', authenticateToken, async (req, res) => {
  try {
    const { item_id, batch_id, to_warehouse_id, to_bin_id, quantity, unit_cost, reference_number, reference_type, notes } = req.body;

    if (!item_id || !to_warehouse_id || !quantity) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const transaction = await prisma.inventoryTransaction.create({
      data: {
        transaction_type: 'IN',
        item_id,
        batch_id,
        to_warehouse_id,
        to_bin_id,
        quantity,
        unit_cost: unit_cost || 0,
        reference_number,
        reference_type,
        notes,
        transaction_date: new Date(),
        created_by: req.user.email,
      },
      include: { item: true, batch: true },
    });

    // Update stock location
    if (batch_id && to_bin_id) {
      await prisma.inventoryStockLocation.upsert({
        where: {
          stock_location_id: `${item_id}_${to_warehouse_id}_${to_bin_id}_${batch_id}`,
        },
        update: {
          quantity_on_hand: { increment: quantity },
          quantity_available: { increment: quantity },
        },
        create: {
          item_id,
          warehouse_id: to_warehouse_id,
          bin_id: to_bin_id,
          batch_id,
          quantity_on_hand: quantity,
          quantity_available: quantity,
        },
      });
    }

    res.status(201).json(transaction);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST stock OUT
router.post('/transactions/out', authenticateToken, async (req, res) => {
  try {
    const { item_id, batch_id, from_warehouse_id, from_bin_id, quantity, unit_cost, reference_number, reference_type, notes } = req.body;

    if (!item_id || !from_warehouse_id || !quantity) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const transaction = await prisma.inventoryTransaction.create({
      data: {
        transaction_type: 'OUT',
        item_id,
        batch_id,
        from_warehouse_id,
        from_bin_id,
        quantity,
        unit_cost: unit_cost || 0,
        reference_number,
        reference_type,
        notes,
        transaction_date: new Date(),
        created_by: req.user.email,
      },
      include: { item: true, batch: true },
    });

    // Update stock location
    if (batch_id && from_bin_id) {
      const location = await prisma.inventoryStockLocation.findFirst({
        where: { item_id, warehouse_id: from_warehouse_id, bin_id: from_bin_id, batch_id },
      });

      if (location) {
        await prisma.inventoryStockLocation.update({
          where: { stock_location_id: location.stock_location_id },
          data: {
            quantity_on_hand: { decrement: quantity },
            quantity_available: { decrement: Math.min(quantity, location.quantity_available) },
          },
        });
      }
    }

    res.status(201).json(transaction);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST stock TRANSFER
router.post('/transactions/transfer', authenticateToken, async (req, res) => {
  try {
    const { item_id, batch_id, from_warehouse_id, to_warehouse_id, from_bin_id, to_bin_id, quantity, unit_cost, notes } = req.body;

    if (!item_id || !from_warehouse_id || !to_warehouse_id || !quantity) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const transaction = await prisma.inventoryTransaction.create({
      data: {
        transaction_type: 'TRANSFER',
        item_id,
        batch_id,
        from_warehouse_id,
        to_warehouse_id,
        from_bin_id,
        to_bin_id,
        quantity,
        unit_cost: unit_cost || 0,
        reference_type: 'Transfer',
        notes,
        transaction_date: new Date(),
        created_by: req.user.email,
      },
      include: { item: true, batch: true },
    });

    res.status(201).json(transaction);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ ADJUSTMENT ENDPOINTS ============

// GET all adjustments
router.get('/adjustments', authenticateToken, async (req, res) => {
  try {
    const { item_id, approval_status, adjustment_type, skip = 0, take = 50 } = req.query;

    const where = {};
    if (item_id) where.item_id = item_id;
    if (approval_status) where.approval_status = approval_status;
    if (adjustment_type) where.adjustment_type = adjustment_type;

    const adjustments = await prisma.inventoryAdjustment.findMany({
      where,
      include: { item: true, batch: true },
      skip: parseInt(skip),
      take: parseInt(take),
      orderBy: { created_at: 'desc' },
    });

    const total = await prisma.inventoryAdjustment.count({ where });

    res.json({ adjustments, total, page: Math.floor(skip / take) + 1, pages: Math.ceil(total / take) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create adjustment
router.post('/adjustments', authenticateToken, async (req, res) => {
  try {
    const { adjustment_type, item_id, batch_id, warehouse_id, bin_id, quantity_counted, quantity_expected, variance_reason, notes } = req.body;

    if (!adjustment_type || !item_id || !warehouse_id || quantity_counted === undefined || quantity_expected === undefined) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const adjustment = await prisma.inventoryAdjustment.create({
      data: {
        adjustment_type,
        item_id,
        batch_id,
        warehouse_id,
        bin_id,
        quantity_counted,
        quantity_expected,
        variance_qty: quantity_counted - quantity_expected,
        variance_reason,
        adjusted_by: req.user.email,
        adjustment_date: new Date(),
        notes,
      },
      include: { item: true, batch: true },
    });

    res.status(201).json(adjustment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT approve adjustment
router.put('/adjustments/:adjustment_id/approve', authenticateToken, async (req, res) => {
  try {
    const adjustment = await prisma.inventoryAdjustment.update({
      where: { adjustment_id: req.params.adjustment_id },
      data: {
        approval_status: 'approved',
        approved_by: req.user.email,
      },
      include: { item: true, batch: true },
    });

    res.json(adjustment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT reject adjustment
router.put('/adjustments/:adjustment_id/reject', authenticateToken, async (req, res) => {
  try {
    const adjustment = await prisma.inventoryAdjustment.update({
      where: { adjustment_id: req.params.adjustment_id },
      data: {
        approval_status: 'rejected',
        approved_by: req.user.email,
      },
      include: { item: true, batch: true },
    });

    res.json(adjustment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ DASHBOARD ENDPOINTS ============

// GET dashboard summary
router.get('/dashboard/summary', authenticateToken, async (req, res) => {
  try {
    const totalItems = await prisma.inventoryItem.count({ where: { status: 'active' } });
    const totalBatches = await prisma.inventoryBatch.count();
    const totalLocations = await prisma.inventoryStockLocation.count();
    
    const lowStockItems = await prisma.inventoryStockLocation.findMany({
      where: {
        quantity_on_hand: {
          lte: prisma.raw('item.reorder_level'),
        },
      },
      include: { item: true },
    });

    const recentTransactions = await prisma.inventoryTransaction.findMany({
      take: 10,
      orderBy: { transaction_date: 'desc' },
      include: { item: true },
    });

    const pendingAdjustments = await prisma.inventoryAdjustment.count({
      where: { approval_status: 'pending' },
    });

    res.json({
      totalItems,
      totalBatches,
      totalLocations,
      lowStockItems: lowStockItems.length,
      pendingAdjustments,
      recentTransactions,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET inventory alerts
router.get('/dashboard/alerts', authenticateToken, async (req, res) => {
  try {
    const alerts = [];

    // Low stock alerts
    const lowStock = await prisma.inventoryStockLocation.findMany({
      where: {
        quantity_available: {
          lte: 50, // Simple threshold for demo
        },
      },
      include: { item: true, warehouse: true },
    });

    alerts.push(...lowStock.map(loc => ({
      type: 'LOW_STOCK',
      severity: 'warning',
      message: `${loc.item.item_name} is low in ${loc.warehouse.warehouse_name}`,
      item_id: loc.item_id,
    })));

    // Expiry alerts
    const expiring = await prisma.inventoryBatch.findMany({
      where: {
        expiry_date: {
          lte: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days
          gte: new Date(),
        },
      },
      include: { item: true },
    });

    alerts.push(...expiring.map(batch => ({
      type: 'EXPIRY_WARNING',
      severity: 'warning',
      message: `${batch.item.item_name} batch ${batch.batch_number} expires on ${batch.expiry_date.toLocaleDateString()}`,
      batch_id: batch.batch_id,
    })));

    // Pending adjustments
    const pendingAdj = await prisma.inventoryAdjustment.findMany({
      where: { approval_status: 'pending' },
      include: { item: true },
      take: 5,
    });

    alerts.push(...pendingAdj.map(adj => ({
      type: 'PENDING_APPROVAL',
      severity: 'info',
      message: `${adj.adjustment_type} adjustment for ${adj.item.item_name} pending approval`,
      adjustment_id: adj.adjustment_id,
    })));

    res.json(alerts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
