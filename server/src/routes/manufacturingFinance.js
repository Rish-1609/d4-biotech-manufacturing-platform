import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// ============ PRODUCTION COSTS ENDPOINTS ============

// Get all production costs
router.get('/production-costs', authenticateToken, async (req, res) => {
  try {
    const { status, batch_number, product_id } = req.query;
    const where = {};
    if (status) where.status = status;
    if (batch_number) where.batch_number = { contains: batch_number };
    if (product_id) where.product_id = product_id;

    const costs = await prisma.productionCost.findMany({
      where,
      orderBy: { created_at: 'desc' },
    });
    res.json(costs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get production cost by ID
router.get('/production-costs/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const cost = await prisma.productionCost.findUnique({
      where: { production_cost_id: id },
    });
    if (!cost) {
      return res.status(404).json({ error: 'Production cost not found' });
    }
    res.json(cost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create production cost
router.post('/production-costs', authenticateToken, async (req, res) => {
  try {
    const {
      batch_number,
      product_id,
      product_name,
      material_cost,
      material_qty,
      material_uom,
      labor_hours,
      labor_cost_per_hour,
      manufacturing_overhead,
      allocation_method,
      status,
      completion_percentage,
      notes,
    } = req.body;

    // Validate required fields
    if (!batch_number || !product_name) {
      return res.status(400).json({ error: 'batch_number and product_name are required' });
    }

    // Calculate total costs
    const total_labor_cost = (labor_hours || 0) * (labor_cost_per_hour || 0);
    const total_production_cost = material_cost + total_labor_cost + manufacturing_overhead;
    const cost_per_unit = material_qty > 0 ? total_production_cost / material_qty : 0;

    // Check if batch already exists
    const existing = await prisma.productionCost.findUnique({
      where: { batch_number },
    });

    if (existing) {
      return res.status(400).json({ error: 'Batch number already exists' });
    }

    const productionCost = await prisma.productionCost.create({
      data: {
        batch_number,
        product_id,
        product_name,
        material_cost: parseFloat(material_cost) || 0,
        material_qty: parseFloat(material_qty) || 0,
        material_uom: material_uom || 'KG',
        labor_hours: parseFloat(labor_hours) || 0,
        labor_cost_per_hour: parseFloat(labor_cost_per_hour) || 0,
        total_labor_cost,
        manufacturing_overhead: parseFloat(manufacturing_overhead) || 0,
        allocation_method: allocation_method || 'machine_hours',
        total_production_cost,
        cost_per_unit,
        status: status || 'in-progress',
        completion_percentage: parseInt(completion_percentage) || 0,
        notes,
        created_by: req.user?.id || 'system',
      },
    });

    res.json(productionCost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update production cost
router.put('/production-costs/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      material_cost,
      material_qty,
      labor_hours,
      labor_cost_per_hour,
      manufacturing_overhead,
      status,
      completion_percentage,
      notes,
    } = req.body;

    // Recalculate totals if costs changed
    const updateData = { ...req.body };

    if (material_cost !== undefined || labor_hours !== undefined || manufacturing_overhead !== undefined) {
      const matCost = material_cost !== undefined ? parseFloat(material_cost) : undefined;
      const labHours = labor_hours !== undefined ? parseFloat(labor_hours) : undefined;
      const labCostPerHr = labor_cost_per_hour !== undefined ? parseFloat(labor_cost_per_hour) : undefined;
      const overhead = manufacturing_overhead !== undefined ? parseFloat(manufacturing_overhead) : undefined;

      // Get existing values
      const existing = await prisma.productionCost.findUnique({
        where: { production_cost_id: id },
      });

      const finalMatCost = matCost !== undefined ? matCost : existing.material_cost;
      const finalLabHours = labHours !== undefined ? labHours : existing.labor_hours;
      const finalLabCostPerHr = labCostPerHr !== undefined ? labCostPerHr : existing.labor_cost_per_hour;
      const finalOverhead = overhead !== undefined ? overhead : existing.manufacturing_overhead;

      const total_labor_cost = finalLabHours * finalLabCostPerHr;
      const total_production_cost = finalMatCost + total_labor_cost + finalOverhead;
      const cost_per_unit = existing.material_qty > 0 ? total_production_cost / existing.material_qty : 0;

      updateData.total_labor_cost = total_labor_cost;
      updateData.total_production_cost = total_production_cost;
      updateData.cost_per_unit = cost_per_unit;
    }

    const productionCost = await prisma.productionCost.update({
      where: { production_cost_id: id },
      data: updateData,
    });

    res.json(productionCost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete production cost
router.delete('/production-costs/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.productionCost.delete({
      where: { production_cost_id: id },
    });
    res.json({ message: 'Production cost deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ INVENTORY VALUATION ENDPOINTS ============

// Get all inventory valuations
router.get('/inventory-valuation', authenticateToken, async (req, res) => {
  try {
    const { category, item_code, valuation_method } = req.query;
    const where = {};
    if (category) where.category = category;
    if (item_code) where.item_code = { contains: item_code };
    if (valuation_method) where.valuation_method = valuation_method;

    const items = await prisma.inventoryValuation.findMany({
      where,
      orderBy: { created_at: 'desc' },
    });
    res.json(items);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get inventory valuation by ID
router.get('/inventory-valuation/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const item = await prisma.inventoryValuation.findUnique({
      where: { valuation_id: id },
    });
    if (!item) {
      return res.status(404).json({ error: 'Inventory item not found' });
    }
    res.json(item);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create inventory valuation
router.post('/inventory-valuation', authenticateToken, async (req, res) => {
  try {
    const { item_code, item_name, category, quantity_on_hand, unit_cost, valuation_method } = req.body;

    if (!item_code || !item_name) {
      return res.status(400).json({ error: 'item_code and item_name are required' });
    }

    const existing = await prisma.inventoryValuation.findUnique({
      where: { item_code },
    });

    if (existing) {
      return res.status(400).json({ error: 'Item code already exists' });
    }

    const total_value = parseFloat(quantity_on_hand) * parseFloat(unit_cost);

    const item = await prisma.inventoryValuation.create({
      data: {
        item_code,
        item_name,
        category: category || 'raw_material',
        quantity_on_hand: parseInt(quantity_on_hand) || 0,
        unit_cost: parseFloat(unit_cost) || 0,
        total_value,
        valuation_method: valuation_method || 'FIFO',
      },
    });

    res.json(item);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update inventory valuation
router.put('/inventory-valuation/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity_on_hand, unit_cost } = req.body;

    const updateData = { ...req.body };

    if (quantity_on_hand !== undefined || unit_cost !== undefined) {
      const existing = await prisma.inventoryValuation.findUnique({
        where: { valuation_id: id },
      });

      const qty = quantity_on_hand !== undefined ? parseInt(quantity_on_hand) : existing.quantity_on_hand;
      const cost = unit_cost !== undefined ? parseFloat(unit_cost) : existing.unit_cost;

      updateData.total_value = qty * cost;
    }

    const item = await prisma.inventoryValuation.update({
      where: { valuation_id: id },
      data: updateData,
    });

    res.json(item);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete inventory valuation
router.delete('/inventory-valuation/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.inventoryValuation.delete({
      where: { valuation_id: id },
    });
    res.json({ message: 'Inventory item deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ COGS ENTRIES ENDPOINTS ============

// Get all COGS entries
router.get('/cogs-entries', authenticateToken, async (req, res) => {
  try {
    const { period } = req.query;
    const where = period ? { period: { contains: period } } : {};

    const entries = await prisma.cogsEntry.findMany({
      where,
      orderBy: { period: 'desc' },
    });
    res.json(entries);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get COGS entry by period
router.get('/cogs-entries/period/:period', authenticateToken, async (req, res) => {
  try {
    const { period } = req.params;
    const entry = await prisma.cogsEntry.findUnique({
      where: { period },
    });
    if (!entry) {
      return res.status(404).json({ error: 'COGS entry not found' });
    }
    res.json(entry);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create COGS entry
router.post('/cogs-entries', authenticateToken, async (req, res) => {
  try {
    const {
      period,
      direct_materials,
      direct_labor,
      manufacturing_overhead,
      units_produced,
      units_sold,
      notes,
    } = req.body;

    if (!period) {
      return res.status(400).json({ error: 'period is required' });
    }

    const existing = await prisma.cogsEntry.findUnique({
      where: { period },
    });

    if (existing) {
      return res.status(400).json({ error: 'COGS entry for this period already exists' });
    }

    const total_cogs = parseFloat(direct_materials) + parseFloat(direct_labor) + parseFloat(manufacturing_overhead);
    const cost_per_unit = units_produced > 0 ? total_cogs / units_produced : 0;

    // Calculate percentages
    const materials_percent = total_cogs > 0 ? (parseFloat(direct_materials) / total_cogs) * 100 : 0;
    const labor_percent = total_cogs > 0 ? (parseFloat(direct_labor) / total_cogs) * 100 : 0;
    const overhead_percent = total_cogs > 0 ? (parseFloat(manufacturing_overhead) / total_cogs) * 100 : 0;

    const entry = await prisma.cogsEntry.create({
      data: {
        period,
        direct_materials: parseFloat(direct_materials) || 0,
        direct_labor: parseFloat(direct_labor) || 0,
        manufacturing_overhead: parseFloat(manufacturing_overhead) || 0,
        total_cogs,
        units_produced: parseInt(units_produced) || 0,
        units_sold: parseInt(units_sold) || 0,
        cost_per_unit,
        materials_percent,
        labor_percent,
        overhead_percent,
        notes,
        created_by: req.user?.id || 'system',
      },
    });

    res.json(entry);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update COGS entry
router.put('/cogs-entries/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      direct_materials,
      direct_labor,
      manufacturing_overhead,
      units_produced,
      units_sold,
      notes,
    } = req.body;

    const updateData = { ...req.body };

    if (direct_materials !== undefined || direct_labor !== undefined || manufacturing_overhead !== undefined) {
      const materials = parseFloat(direct_materials) || 0;
      const labor = parseFloat(direct_labor) || 0;
      const overhead = parseFloat(manufacturing_overhead) || 0;

      const total_cogs = materials + labor + overhead;
      const unitsProduced = parseInt(units_produced) || 1;
      const cost_per_unit = total_cogs / unitsProduced;

      const materials_percent = total_cogs > 0 ? (materials / total_cogs) * 100 : 0;
      const labor_percent = total_cogs > 0 ? (labor / total_cogs) * 100 : 0;
      const overhead_percent = total_cogs > 0 ? (overhead / total_cogs) * 100 : 0;

      updateData.total_cogs = total_cogs;
      updateData.cost_per_unit = cost_per_unit;
      updateData.materials_percent = materials_percent;
      updateData.labor_percent = labor_percent;
      updateData.overhead_percent = overhead_percent;
    }

    const entry = await prisma.cogsEntry.update({
      where: { cogs_entry_id: id },
      data: updateData,
    });

    res.json(entry);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete COGS entry
router.delete('/cogs-entries/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.cogsEntry.delete({
      where: { cogs_entry_id: id },
    });
    res.json({ message: 'COGS entry deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ COST ALLOCATION ENDPOINTS ============

// Get all cost allocations
router.get('/cost-allocations', authenticateToken, async (req, res) => {
  try {
    const { status, cost_type } = req.query;
    const where = {};
    if (status) where.status = status;
    if (cost_type) where.cost_type = cost_type;

    const allocations = await prisma.costAllocation.findMany({
      where,
      orderBy: { created_at: 'desc' },
    });
    res.json(allocations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create cost allocation
router.post('/cost-allocations', authenticateToken, async (req, res) => {
  try {
    const {
      cost_center_id,
      cost_center_name,
      cost_type,
      base_amount,
      allocation_method,
      allocation_percentage,
      allocated_to,
      effective_from,
      effective_to,
      status,
      notes,
    } = req.body;

    if (!cost_center_name || !cost_type || !base_amount) {
      return res.status(400).json({ error: 'cost_center_name, cost_type, and base_amount are required' });
    }

    const allocation = await prisma.costAllocation.create({
      data: {
        cost_center_id,
        cost_center_name,
        cost_type,
        base_amount: parseFloat(base_amount),
        allocation_method: allocation_method || 'PERCENTAGE',
        allocation_percentage: parseFloat(allocation_percentage) || 0,
        allocated_to: allocated_to ? JSON.stringify(allocated_to) : null,
        allocation_date: new Date(),
        effective_from: new Date(effective_from) || new Date(),
        effective_to: effective_to ? new Date(effective_to) : null,
        status: status || 'active',
        notes,
        created_by: req.user?.id || 'system',
      },
    });

    res.json(allocation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update cost allocation
router.put('/cost-allocations/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };

    if (req.body.allocated_to && typeof req.body.allocated_to === 'object') {
      updateData.allocated_to = JSON.stringify(req.body.allocated_to);
    }

    const allocation = await prisma.costAllocation.update({
      where: { allocation_id: id },
      data: updateData,
    });

    res.json(allocation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete cost allocation
router.delete('/cost-allocations/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.costAllocation.delete({
      where: { allocation_id: id },
    });
    res.json({ message: 'Cost allocation deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ COST VARIANCE ENDPOINTS ============

// Get all cost variances
router.get('/cost-variances', authenticateToken, async (req, res) => {
  try {
    const { batch_number, variance_type, variance_status } = req.query;
    const where = {};
    if (batch_number) where.batch_number = { contains: batch_number };
    if (variance_type) where.variance_type = variance_type;
    if (variance_status) where.variance_status = variance_status;

    const variances = await prisma.costVariance.findMany({
      where,
      orderBy: { created_at: 'desc' },
    });
    res.json(variances);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create cost variance (typically auto-created from batch costing)
router.post('/cost-variances', authenticateToken, async (req, res) => {
  try {
    const { batch_number, product_name, variance_type, standard_cost, actual_cost, analysis } = req.body;

    if (!batch_number || !variance_type || standard_cost === undefined || actual_cost === undefined) {
      return res.status(400).json({ error: 'Required fields missing' });
    }

    const variance_amount = actual_cost - standard_cost;
    const variance_percentage = standard_cost > 0 ? (variance_amount / standard_cost) * 100 : 0;
    const variance_status = variance_amount < 0 ? 'FAVORABLE' : 'UNFAVORABLE';

    const variance = await prisma.costVariance.create({
      data: {
        batch_number,
        product_name,
        variance_type,
        standard_cost: parseFloat(standard_cost),
        actual_cost: parseFloat(actual_cost),
        variance_amount,
        variance_percentage,
        variance_status,
        analysis,
        created_by: req.user?.id || 'system',
      },
    });

    res.json(variance);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ ANALYTICS & REPORTS ENDPOINTS ============

// Get manufacturing summary
router.get('/manufacturing-summary', authenticateToken, async (req, res) => {
  try {
    const productionCount = await prisma.productionCost.count();
    const batchCount = await prisma.productionBatchCost.count();
    const inventoryCount = await prisma.inventoryValuation.count();

    const totalProductionCost = await prisma.productionCost.aggregate({
      _sum: { total_production_cost: true },
    });

    const totalInventoryValue = await prisma.inventoryValuation.aggregate({
      _sum: { total_value: true },
    });

    const completedBatches = await prisma.productionBatchCost.count({
      where: { status: 'completed' },
    });

    res.json({
      production_costs_count: productionCount,
      batch_costing_count: batchCount,
      completed_batches: completedBatches,
      total_production_cost: totalProductionCost._sum.total_production_cost || 0,
      inventory_items_count: inventoryCount,
      total_inventory_value: totalInventoryValue._sum.total_value || 0,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get cost variance report
router.get('/cost-variance-report', authenticateToken, async (req, res) => {
  try {
    const variances = await prisma.costVariance.findMany({
      orderBy: { created_at: 'desc' },
      take: 50,
    });

    const summary = {
      total_favorable: variances.filter((v) => v.variance_status === 'FAVORABLE').length,
      total_unfavorable: variances.filter((v) => v.variance_status === 'UNFAVORABLE').length,
      total_variance_amount: variances.reduce((sum, v) => sum + v.variance_amount, 0),
      average_variance_percentage:
        variances.length > 0 ? variances.reduce((sum, v) => sum + v.variance_percentage, 0) / variances.length : 0,
      by_type: {},
    };

    // Group by variance type
    variances.forEach((v) => {
      if (!summary.by_type[v.variance_type]) {
        summary.by_type[v.variance_type] = { count: 0, total_amount: 0 };
      }
      summary.by_type[v.variance_type].count++;
      summary.by_type[v.variance_type].total_amount += v.variance_amount;
    });

    res.json({
      summary,
      variances,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get inventory valuation report
router.get('/inventory-valuation-report', authenticateToken, async (req, res) => {
  try {
    const byCategory = await prisma.inventoryValuation.groupBy({
      by: ['category'],
      _sum: { total_value: true, quantity_on_hand: true },
      _count: true,
    });

    const byMethod = await prisma.inventoryValuation.groupBy({
      by: ['valuation_method'],
      _sum: { total_value: true },
      _count: true,
    });

    const totalValue = await prisma.inventoryValuation.aggregate({
      _sum: { total_value: true },
    });

    res.json({
      total_inventory_value: totalValue._sum.total_value || 0,
      by_category: byCategory,
      by_valuation_method: byMethod,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get COGS breakdown
router.get('/cogs-breakdown', authenticateToken, async (req, res) => {
  try {
    const entries = await prisma.cogsEntry.findMany({
      orderBy: { period: 'desc' },
      take: 12, // Last 12 months
    });

    const breakdown = entries.map((entry) => ({
      period: entry.period,
      direct_materials: entry.direct_materials,
      direct_labor: entry.direct_labor,
      manufacturing_overhead: entry.manufacturing_overhead,
      total_cogs: entry.total_cogs,
      materials_percent: entry.materials_percent,
      labor_percent: entry.labor_percent,
      overhead_percent: entry.overhead_percent,
      cost_per_unit: entry.cost_per_unit,
    }));

    res.json({
      breakdown,
      total_periods: entries.length,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get cost flow analysis
router.get('/cost-flow-analysis', authenticateToken, async (req, res) => {
  try {
    const rawMaterials = await prisma.inventoryValuation.aggregate({
      where: { category: 'raw_material' },
      _sum: { total_value: true },
    });

    const wipInventory = await prisma.inventoryValuation.aggregate({
      where: { category: 'wip' },
      _sum: { total_value: true },
    });

    const finishedGoods = await prisma.inventoryValuation.aggregate({
      where: { category: 'finished_goods' },
      _sum: { total_value: true },
    });

    const latestCOGS = await prisma.cogsEntry.findFirst({
      orderBy: { period: 'desc' },
    });

    res.json({
      raw_materials_value: rawMaterials._sum.total_value || 0,
      wip_value: wipInventory._sum.total_value || 0,
      finished_goods_value: finishedGoods._sum.total_value || 0,
      latest_cogs_period: latestCOGS?.period || 'N/A',
      latest_cogs_value: latestCOGS?.total_cogs || 0,
      flow_summary: {
        raw_to_wip: wipInventory._sum.total_value || 0,
        wip_to_finished: finishedGoods._sum.total_value || 0,
        finished_to_cogs: latestCOGS?.total_cogs || 0,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

