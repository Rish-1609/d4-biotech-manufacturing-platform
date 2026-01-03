import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js'; // <-- FIXED import path

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// GET /api/production/bom - List all BOMs
router.get('/', authenticateToken, async (req, res) => {
  try {
    const boms = await prisma.bom.findMany({
      include: {
        finishedgood: true,
        bomitem: { include: { rawmaterial: true } },
        bomsubassembly_bomsubassembly_bom_idTobom: true
      },
      orderBy: { updated_at: 'desc' }
    });
    res.json({ success: true, data: boms });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch BOMs', message: error.message });
  }
});

// GET /api/production/bom/:id - Get BOM details
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const bom = await prisma.bom.findUnique({
      where: { bom_id: req.params.id },
      include: {
        finishedgood: true,
        bomitem: { include: { rawmaterial: true } },
        bomsubassembly_bomsubassembly_bom_idTobom: true
      }
    });
    if (!bom) return res.status(404).json({ error: 'BOM not found' });
    res.json({ success: true, data: bom });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch BOM', message: error.message });
  }
});

// POST /api/production/bom - Create BOM
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      finished_good_id,
      version,
      status,
      created_by,
      approved_by,
      items
    } = req.body;

    // Validation
    if (!finished_good_id) {
      return res.status(400).json({ 
        error: 'Missing finished_good_id',
        message: 'finished_good_id is required'
      });
    }

    // Generate BOM ID
    let nextBomNumber = 1;
    const lastBom = await prisma.bom.findFirst({
      where: { bom_id: { startsWith: 'BOM-' } },
      orderBy: { bom_id: 'desc' }
    });
    if (lastBom && lastBom.bom_id) {
      const match = lastBom.bom_id.match(/^BOM-(\d+)$/);
      if (match) {
        nextBomNumber = parseInt(match[1], 10) + 1;
      }
    }
    const bom_id = `BOM-${nextBomNumber.toString().padStart(4, '0')}`;

    // Create BOM with items if provided
    const bomData = {
      bom_id,
      finished_good_id,
      version: version || '1.0',
      status: status || 'Active',
      created_by: created_by || 'system',
      approved_by: approved_by || null,
      updated_at: new Date()
    };

    // Add items if provided
    if (items && Array.isArray(items) && items.length > 0) {
      bomData.bomitem = {
        create: items.map((item, index) => ({
          bom_item_id: `BOMI-${String(nextBomNumber).padStart(4, '0')}-${String(index + 1).padStart(2, '0')}`,
          raw_material_id: item.raw_material_id,
          raw_material_description: item.raw_material_description || '',
          quantity: Number(item.quantity) || 0,
          uom: item.uom || 'KG',
          unit_cost: item.unit_cost ? Number(item.unit_cost) : null,
          scrap_percent: item.scrap_percent ? Number(item.scrap_percent) : 0
        }))
      };
    }

    const bom = await prisma.bom.create({
      data: bomData,
      include: {
        finishedgood: true,
        bomitem: { include: { rawmaterial: true } }
      }
    });

    res.status(201).json({ success: true, data: bom });
    
  } catch (error) {
    console.error('BOM creation error:', error);
    res.status(500).json({ 
      error: 'Failed to create BOM', 
      message: error.message
    });
  }
});

// PUT /api/production/bom/:id - Update BOM
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const {
      version,
      status,
      approved_by,
      items
    } = req.body;

    // Update BOM header
    const bom = await prisma.bom.update({
      where: { bom_id: req.params.id },
      data: {
        version,
        status,
        approved_by,
        updated_at: new Date()
      }
    });

    // Update items (delete all and re-create)
    if (items) {
      await prisma.bomitem.deleteMany({ where: { bom_id: req.params.id } });
      await prisma.bomitem.createMany({
        data: items.map((item, index) => ({
          bom_item_id: `BOMI-${String(req.params.id).substring(4)}-${String(index + 1).padStart(2, '0')}`,
          bom_id: req.params.id,
          raw_material_id: item.raw_material_id,
          raw_material_description: item.raw_material_description || '',
          quantity: Number(item.quantity) || 0,
          uom: item.uom || 'KG',
          unit_cost: item.unit_cost ? Number(item.unit_cost) : null,
          scrap_percent: item.scrap_percent ? Number(item.scrap_percent) : 0
        }))
      });
    }

    res.json({ success: true, data: bom });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update BOM', message: error.message });
  }
});

// DELETE /api/production/bom/:id - Delete BOM
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    await prisma.bomitem.deleteMany({ where: { bom_id: req.params.id } });
    await prisma.bomsubassembly.deleteMany({ where: { bom_id: req.params.id } });
    await prisma.bom.delete({ where: { bom_id: req.params.id } });
    res.json({ success: true, message: 'BOM deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete BOM', message: error.message });
  }
});

// BOM Change Request Endpoints

// POST /api/production/bom/change-request - Create BOM change request
router.post('/change-request', authenticateToken, async (req, res) => {
  try {
    console.log('Creating BOM change request:', req.body);
    
    const {
      request_type,
      entity_id,
      requested_changes,
      current_values,
      justification,
      priority
    } = req.body;

    if (!request_type || !['CREATE', 'UPDATE', 'DELETE'].includes(request_type)) {
      return res.status(400).json({
        error: 'Invalid request_type',
        message: 'request_type must be CREATE, UPDATE, or DELETE'
      });
    }

    if (!requested_changes) {
      return res.status(400).json({
        error: 'Missing requested_changes',
        message: 'requested_changes is required'
      });
    }

    const changeRequest = await prisma.changeRequest.create({
      data: {
        request_type,
        entity_type: 'BOM',
        entity_id: entity_id || null,
        requested_changes: JSON.stringify(requested_changes),
        current_values: current_values ? JSON.stringify(current_values) : null,
        justification: justification || null,
        priority: priority || 'MEDIUM',
        requested_by: req.user.email,
        status: 'PENDING'
      }
    });

    res.status(201).json({ success: true, data: changeRequest });
  } catch (error) {
    console.error('BOM change request creation error:', error);
    res.status(500).json({ 
      error: 'Failed to create BOM change request', 
      message: error.message 
    });
  }
});

// GET /api/production/bom/change-requests - List BOM change requests
router.get('/change-requests', authenticateToken, async (req, res) => {
  try {
    const { status, request_type } = req.query;
    
    const whereClause = {
      entity_type: 'BOM'
    };
    
    if (status) {
      whereClause.status = status;
    }
    
    if (request_type) {
      whereClause.request_type = request_type;
    }

    const changeRequests = await prisma.changeRequest.findMany({
      where: whereClause,
      orderBy: { requested_at: 'desc' }
    });

    res.json({ success: true, data: changeRequests });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch BOM change requests', 
      message: error.message 
    });
  }
});

// GET /api/production/bom/change-requests/:id - Get specific BOM change request
router.get('/change-requests/:id', authenticateToken, async (req, res) => {
  try {
    const changeRequest = await prisma.changeRequest.findUnique({
      where: { 
        change_id: req.params.id,
        entity_type: 'BOM'
      }
    });

    if (!changeRequest) {
      return res.status(404).json({ error: 'Change request not found' });
    }

    res.json({ success: true, data: changeRequest });
  } catch (error) {
    res.status(500).json({ 
      error: 'Failed to fetch BOM change request', 
      message: error.message 
    });
  }
});

// PUT /api/production/bom/change-requests/:id/approve - Approve BOM change request
router.put('/change-requests/:id/approve', authenticateToken, async (req, res) => {
  try {
    const { change_id } = req.params;
    const { comments } = req.body;

    if (req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access denied',
        message: 'Only admins can approve change requests'
      });
    }

    const changeRequest = await prisma.changeRequest.findUnique({
      where: { change_id: req.params.id }
    });

    if (!changeRequest) {
      return res.status(404).json({ error: 'Change request not found' });
    }

    if (changeRequest.status !== 'PENDING') {
      return res.status(400).json({
        error: 'Invalid status',
        message: 'Only PENDING change requests can be approved'
      });
    }

    // Update the change request status
    const updatedChangeRequest = await prisma.changeRequest.update({
      where: { change_id: req.params.id },
      data: {
        status: 'APPROVED',
        reviewed_by: req.user.email,
        reviewed_at: new Date()
      }
    });

    // Apply the changes based on request type
    const requestedChanges = JSON.parse(changeRequest.requested_changes);
    
    if (changeRequest.request_type === 'CREATE') {
      // Create new BOM
      await createBOMFromChangeRequest(requestedChanges);
    } else if (changeRequest.request_type === 'UPDATE' && changeRequest.entity_id) {
      // Update existing BOM
      await updateBOMFromChangeRequest(changeRequest.entity_id, requestedChanges);
    } else if (changeRequest.request_type === 'DELETE' && changeRequest.entity_id) {
      // Delete BOM
      await deleteBOMFromChangeRequest(changeRequest.entity_id);
    }

    res.json({ success: true, data: updatedChangeRequest });
  } catch (error) {
    console.error('BOM change request approval error:', error);
    res.status(500).json({ 
      error: 'Failed to approve BOM change request', 
      message: error.message 
    });
  }
});

// PUT /api/production/bom/change-requests/:id/reject - Reject BOM change request
router.put('/change-requests/:id/reject', authenticateToken, async (req, res) => {
  try {
    const { comments } = req.body;

    if (req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access denied',
        message: 'Only admins can reject change requests'
      });
    }

    const changeRequest = await prisma.changeRequest.findUnique({
      where: { change_id: req.params.id }
    });

    if (!changeRequest) {
      return res.status(404).json({ error: 'Change request not found' });
    }

    if (changeRequest.status !== 'PENDING') {
      return res.status(400).json({
        error: 'Invalid status',
        message: 'Only PENDING change requests can be rejected'
      });
    }

    const updatedChangeRequest = await prisma.changeRequest.update({
      where: { change_id: req.params.id },
      data: {
        status: 'REJECTED',
        reviewed_by: req.user.email,
        reviewed_at: new Date()
      }
    });

    res.json({ success: true, data: updatedChangeRequest });
  } catch (error) {
    console.error('BOM change request rejection error:', error);
    res.status(500).json({ 
      error: 'Failed to reject BOM change request', 
      message: error.message 
    });
  }
});

// POST /api/production/bom/:id/request-update - Request BOM update via change request
router.post('/:id/request-update', authenticateToken, async (req, res) => {
  try {
    const bomId = req.params.id;
    const {
      requested_changes,
      justification,
      priority
    } = req.body;

    // Get current BOM data for comparison
    const currentBOM = await prisma.bOM.findUnique({
      where: { bom_id: bomId },
      include: {
        finished_good: true,
        items: { include: { raw_material: true } },
        packingMaterials: true,
        subAssemblies: { include: { sub_bom: true } }
      }
    });

    if (!currentBOM) {
      return res.status(404).json({ error: 'BOM not found' });
    }

    // Create the change request
    const changeRequest = await prisma.changeRequest.create({
      data: {
        request_type: 'UPDATE',
        entity_type: 'BOM',
        entity_id: bomId,
        requested_changes: JSON.stringify(requested_changes),
        current_values: JSON.stringify({
          version: currentBOM.version,
          status: currentBOM.status,
          approved_by: currentBOM.approved_by,
          items: currentBOM.items,
          packingMaterials: currentBOM.packingMaterials,
          subAssemblies: currentBOM.subAssemblies
        }),
        justification: justification || null,
        priority: priority || 'MEDIUM',
        requested_by: req.user.email,
        status: 'PENDING'
      }
    });

    res.status(201).json({ success: true, data: changeRequest });
  } catch (error) {
    console.error('BOM update request error:', error);
    res.status(500).json({ 
      error: 'Failed to create BOM update request', 
      message: error.message 
    });
  }
});

// POST /api/production/bom/:id/request-delete - Request BOM deletion via change request
router.post('/:id/request-delete', authenticateToken, async (req, res) => {
  try {
    const bomId = req.params.id;
    const {
      justification,
      priority
    } = req.body;

    // Get current BOM data for audit trail
    const currentBOM = await prisma.bOM.findUnique({
      where: { bom_id: bomId },
      include: {
        finished_good: true,
        items: { include: { raw_material: true } },
        packingMaterials: true,
        subAssemblies: { include: { sub_bom: true } }
      }
    });

    if (!currentBOM) {
      return res.status(404).json({ error: 'BOM not found' });
    }

    // Create the deletion change request
    const changeRequest = await prisma.changeRequest.create({
      data: {
        request_type: 'DELETE',
        entity_type: 'BOM',
        entity_id: bomId,
        requested_changes: JSON.stringify({ action: 'DELETE_BOM' }),
        current_values: JSON.stringify(currentBOM),
        justification: justification || 'BOM deletion requested',
        priority: priority || 'HIGH',
        requested_by: req.user.email,
        status: 'PENDING'
      }
    });

    res.status(201).json({ success: true, data: changeRequest });
  } catch (error) {
    console.error('BOM deletion request error:', error);
    res.status(500).json({ 
      error: 'Failed to create BOM deletion request', 
      message: error.message 
    });
  }
});

// Helper functions for applying approved changes
async function createBOMFromChangeRequest(requestedChanges) {
  console.log('Creating BOM from change request:', requestedChanges);
  
  const {
    finished_good_id,
    version,
    status,
    created_by,
    approved_by,
    items,
    packingMaterials,
    subAssemblies
  } = requestedChanges;

  // Process items, packing materials, and sub-assemblies
  const processedItems = items?.map(item => ({
    raw_material_id: item.raw_material_id,
    raw_material_description: item.raw_material_description || '',
    quantity: parseFloat(item.quantity) || 0,
    uom: item.uom || 'KG',
    unit_cost: item.unit_cost ? parseFloat(item.unit_cost) : null,
    scrap_percent: parseFloat(item.scrap_percent) || 0
  }));

  const processedPackingMaterials = packingMaterials?.map(pm => ({
    material_type: pm.material_type,
    material_name: pm.material_name,
    material_description: pm.material_description || '',
    quantity: parseFloat(pm.quantity) || 0,
    uom: pm.uom || 'PCS',
    unit_cost: pm.unit_cost ? parseFloat(pm.unit_cost) : null,
    supplier_name: pm.supplier_name || null
  }));

  const processedSubAssemblies = subAssemblies?.map(sa => ({
    sub_bom_id: sa.sub_bom_id,
    quantity_required: parseFloat(sa.quantity_required) || 1
  }));

  // Generate BOM ID
  let nextBomNumber = 1;
  const lastBom = await prisma.bOM.findFirst({
    where: { bom_id: { startsWith: 'SKU-' } },
    orderBy: { bom_id: 'desc' }
  });
  
  if (lastBom && lastBom.bom_id) {
    const match = lastBom.bom_id.match(/^SKU-(\d{6})$/);
    if (match) {
      nextBomNumber = parseInt(match[1], 10) + 1;
    }
  }
  const bom_id = `SKU-${nextBomNumber.toString().padStart(6, '0')}`;

  return await prisma.bOM.create({
    data: {
      bom_id,
      finished_good_id,
      version: version || '1.0',
      status: status || 'Active',
      created_by: created_by || 'system',
      approved_by,
      items: processedItems ? { create: processedItems } : undefined,
      packingMaterials: processedPackingMaterials ? { create: processedPackingMaterials } : undefined,
      subAssemblies: processedSubAssemblies ? { create: processedSubAssemblies } : undefined
    },
    include: {
      finished_good: true,
      items: { include: { raw_material: true } },
      packingMaterials: true,
      subAssemblies: { include: { sub_bom: true } }
    }
  });
}

async function updateBOMFromChangeRequest(bomId, requestedChanges) {
  console.log('Updating BOM from change request:', bomId, requestedChanges);
  
  const {
    version,
    status,
    approved_by,
    items,
    packingMaterials,
    subAssemblies
  } = requestedChanges;

  // Update BOM header
  const updateData = {};
  if (version !== undefined) updateData.version = version;
  if (status !== undefined) updateData.status = status;
  if (approved_by !== undefined) updateData.approved_by = approved_by;

  await prisma.bOM.update({
    where: { bom_id: bomId },
    data: updateData
  });

  // Update items if provided
  if (items) {
    await prisma.bOMItem.deleteMany({ where: { bom_id: bomId } });
    
    const processedItems = items.map(item => ({
      bom_id: bomId,
      raw_material_id: item.raw_material_id,
      raw_material_description: item.raw_material_description || '',
      quantity: parseFloat(item.quantity) || 0,
      uom: item.uom || 'KG',
      unit_cost: item.unit_cost ? parseFloat(item.unit_cost) : null,
      scrap_percent: parseFloat(item.scrap_percent) || 0
    }));
    
    await prisma.bOMItem.createMany({ data: processedItems });
  }

  // Update packing materials if provided
  if (packingMaterials) {
    await prisma.bOMPackingMaterial.deleteMany({ where: { bom_id: bomId } });
    
    const processedPackingMaterials = packingMaterials.map(pm => ({
      bom_id: bomId,
      material_type: pm.material_type,
      material_name: pm.material_name,
      material_description: pm.material_description || '',
      quantity: parseFloat(pm.quantity) || 0,
      uom: pm.uom || 'PCS',
      unit_cost: pm.unit_cost ? parseFloat(pm.unit_cost) : null,
      supplier_name: pm.supplier_name || null
    }));
    
    await prisma.bOMPackingMaterial.createMany({ data: processedPackingMaterials });
  }

  // Update subAssemblies if provided
  if (subAssemblies) {
    await prisma.bOMSubAssembly.deleteMany({ where: { bom_id: bomId } });
    
    const processedSubAssemblies = subAssemblies.map(sa => ({
      bom_id: bomId,
      sub_bom_id: sa.sub_bom_id,
      quantity_required: parseFloat(sa.quantity_required) || 1
    }));
    
    await prisma.bOMSubAssembly.createMany({ data: processedSubAssemblies });
  }

  return await prisma.bOM.findUnique({
    where: { bom_id: bomId },
    include: {
      finished_good: true,
      items: { include: { raw_material: true } },
      packingMaterials: true,
      subAssemblies: { include: { sub_bom: true } }
    }
  });
}

async function deleteBOMFromChangeRequest(bomId) {
  console.log('Deleting BOM from change request:', bomId);
  
  // Delete related records first (cascade delete)
  await prisma.bOMItem.deleteMany({ where: { bom_id: bomId } });
  await prisma.bOMPackingMaterial.deleteMany({ where: { bom_id: bomId } });
  await prisma.bOMSubAssembly.deleteMany({ where: { bom_id: bomId } });
  
  // Delete the BOM itself
  return await prisma.bOM.delete({ where: { bom_id: bomId } });
}

export default router;

