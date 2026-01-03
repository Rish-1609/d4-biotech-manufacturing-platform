import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';
import multer from 'multer';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();
const upload = multer({ storage: multer.memoryStorage() });

// Helpers
async function getEquipmentMetrics() {
  const total = await prisma.equipment.count();
  const active = await prisma.equipment.count({ where: { status: { in: ['RUNNING', 'AVAILABLE'] } } });
  const underMaintenance = await prisma.equipment.count({ where: { status: 'MAINTENANCE' } });
  // Average efficiency over equipment that have value
  const equipments = await prisma.equipment.findMany({ select: { efficiency: true } });
  const efficiencies = equipments.map(e => e.efficiency).filter(e => typeof e === 'number');
  const avgEfficiency = efficiencies.length
    ? Number((efficiencies.reduce((a, b) => a + b, 0) / efficiencies.length).toFixed(1))
    : 0;
  return { total, active, underMaintenance, avgEfficiency };
}

// GET /api/equipment/metrics
router.get('/metrics', authenticateToken, async (req, res) => {
  try {
    const metrics = await getEquipmentMetrics();
    res.json({ success: true, data: metrics });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch metrics', message: error.message });
  }
});

// GET /api/equipment
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { type, status, location_id, search } = req.query;
    const where = {};
    if (type) where.type = type;
    if (status) where.status = status;
    if (location_id) where.location_id = location_id;
    if (search) {
      where.OR = [
        { equipment_name: { contains: search, mode: 'insensitive' } },
        { equipment_code: { contains: search, mode: 'insensitive' } },
        { manufacturer: { contains: search, mode: 'insensitive' } },
        { model: { contains: search, mode: 'insensitive' } },
      ];
    }
    const equipment = await prisma.equipment.findMany({
      where,
      orderBy: { equipment_name: 'asc' }
    });
    const metrics = await getEquipmentMetrics();
    res.json({ success: true, data: { items: equipment, metrics } });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch equipment', message: error.message });
  }
});

// POST /api/equipment
router.post('/', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const {
      equipment_name,
      equipment_code,
      type,
      status,
      manufacturer,
      model,
      location_id,
      department,
      capacity_per_hour,
      operating_cost_per_hour,
      power_consumption_kw,
      installation_date,
      warranty_expiry_date,
      efficiency,
      image,
    } = req.body;

    if (!equipment_name || !equipment_code || !type || !location_id) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const created = await prisma.equipment.create({
      data: {
        equipment_name,
        equipment_code,
        type,
        status: status || 'AVAILABLE',
        manufacturer: manufacturer || null,
        model: model || null,
        location_id,
        department: department || null,
        capacity_per_hour: capacity_per_hour ? parseFloat(capacity_per_hour) : null,
        operating_cost_per_hour: operating_cost_per_hour ? parseFloat(operating_cost_per_hour) : null,
        power_consumption_kw: power_consumption_kw ? parseFloat(power_consumption_kw) : null,
        installation_date: installation_date ? new Date(installation_date) : null,
        warranty_expiry_date: warranty_expiry_date ? new Date(warranty_expiry_date) : null,
        efficiency: efficiency ? parseFloat(efficiency) : null,
        image: req.file ? req.file.buffer.toString('base64') : image || null,
      }
    });
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create equipment', message: error.message });
  }
});

// PUT /api/equipment/:id
router.put('/:id', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const { id } = req.params;
    const data = { ...req.body };

    const floatFields = ['capacity_per_hour','operating_cost_per_hour','power_consumption_kw','efficiency'];
    for (const f of floatFields) {
      if (data[f] !== undefined) data[f] = data[f] === null || data[f] === '' ? null : parseFloat(data[f]);
    }
    const dateFields = ['installation_date','warranty_expiry_date'];
    for (const f of dateFields) {
      if (data[f] !== undefined) data[f] = data[f] ? new Date(data[f]) : null;
    }
    if (req.file) data.image = req.file.buffer.toString('base64');

    const updated = await prisma.equipment.update({ where: { equipment_id: id }, data });
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update equipment', message: error.message });
  }
});

// DELETE /api/equipment/:id
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.equipment.delete({ where: { equipment_id: id } });
    res.json({ success: true, message: 'Equipment deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete equipment', message: error.message });
  }
});

// POST /api/equipment/:id/maintenance
router.post('/:id/maintenance', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      maintenance_type,
      category,
      priority,
      scheduled_date,
      assigned_to,
      description,
      parts_cost,
      labor_cost,
      external_service_cost,
    } = req.body;

    if (!maintenance_type || !scheduled_date || !description) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const maintenance = await prisma.equipmentMaintenance.create({
      data: {
        equipment_id: id,
        maintenance_type,
        category: category || null,
        priority: priority || 'Medium',
        scheduled_date: new Date(scheduled_date),
        assigned_to: assigned_to || null,
        description,
        parts_cost: parts_cost ? parseFloat(parts_cost) : 0,
        labor_cost: labor_cost ? parseFloat(labor_cost) : 0,
        external_service_cost: external_service_cost ? parseFloat(external_service_cost) : 0,
      }
    });
    // Mark equipment as under maintenance so KPIs and scheduling reflect it
    await prisma.equipment.update({
      where: { equipment_id: id },
      data: { status: 'MAINTENANCE' }
    });
    res.status(201).json({ success: true, data: maintenance });
  } catch (error) {
    res.status(500).json({ error: 'Failed to schedule maintenance', message: error.message });
  }
});

// GET /api/equipment/maintenance
router.get('/maintenance/list', authenticateToken, async (req, res) => {
  try {
    const items = await prisma.equipmentMaintenance.findMany({
      include: { equipment: true },
      orderBy: { scheduled_date: 'asc' }
    });
    res.json({ success: true, data: items });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch maintenance', message: error.message });
  }
});

// PUT /api/equipment/maintenance/:id - update status or fields
router.put('/maintenance/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await prisma.equipmentMaintenance.update({
      where: { maintenance_id: id },
      data: req.body
    });
    // Toggle equipment status based on maintenance status
    if (req.body.status) {
      const maintenance = await prisma.equipmentMaintenance.findUnique({ where: { maintenance_id: id } });
      if (maintenance) {
        if (req.body.status === 'COMPLETED') {
          await prisma.equipment.update({ where: { equipment_id: maintenance.equipment_id }, data: { status: 'AVAILABLE' } });
        } else if (['SCHEDULED', 'IN_PROGRESS'].includes(req.body.status)) {
          await prisma.equipment.update({ where: { equipment_id: maintenance.equipment_id }, data: { status: 'MAINTENANCE' } });
        }
      }
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update maintenance', message: error.message });
  }
});

// DELETE /api/equipment/maintenance/:id
router.delete('/maintenance/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.equipmentMaintenance.findUnique({ where: { maintenance_id: id } });
    await prisma.equipmentMaintenance.delete({ where: { maintenance_id: id } });
    // If no other open maintenance remains, mark equipment as available
    if (existing) {
      const openCount = await prisma.equipmentMaintenance.count({
        where: { equipment_id: existing.equipment_id, NOT: { status: 'COMPLETED' } }
      });
      if (openCount === 0) {
        await prisma.equipment.update({ where: { equipment_id: existing.equipment_id }, data: { status: 'AVAILABLE' } });
      }
    }
    res.json({ success: true, message: 'Maintenance deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete maintenance', message: error.message });
  }
});

export default router;



