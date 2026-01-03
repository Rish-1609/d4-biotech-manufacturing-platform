import express from 'express';
import pkg from '@prisma/client';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Get all test configurations
router.get('/test-configurations', async (req, res) => {
  try {
    const testConfigs = await prisma.qCTestConfiguration.findMany({
      include: {
        _count: {
          select: { material_assignments: true }
        }
      },
      orderBy: {
        created_at: 'desc'
      }
    });

    res.json({
      success: true,
      data: testConfigs
    });
  } catch (error) {
    console.error('Error fetching test configurations:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch test configurations'
    });
  }
});

// Create new test configuration
router.post('/test-configurations', async (req, res) => {
  try {
    const {
      test_name,
      test_code,
      category,
      test_method,
      expected_range,
      units,
      acceptance_criteria,
      is_mandatory,
      priority
    } = req.body;

    const testConfig = await prisma.qCTestConfiguration.create({
      data: {
        test_name,
        test_code,
        category,
        test_method,
        expected_range,
        units,
        acceptance_criteria,
        is_mandatory: is_mandatory || false,
        priority: priority || 'MEDIUM'
      }
    });

    res.status(201).json({
      success: true,
      data: testConfig
    });
  } catch (error) {
    console.error('Error creating test configuration:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create test configuration'
    });
  }
});

// Update test configuration
router.put('/test-configurations/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const testConfig = await prisma.qCTestConfiguration.update({
      where: { test_config_id: id },
      data: updateData
    });

    res.json({
      success: true,
      data: testConfig
    });
  } catch (error) {
    console.error('Error updating test configuration:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update test configuration'
    });
  }
});

// Delete test configuration
router.delete('/test-configurations/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.qCTestConfiguration.delete({
      where: { test_config_id: id }
    });

    res.json({
      success: true,
      message: 'Test configuration deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting test configuration:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete test configuration'
    });
  }
});

// Get all material test assignments
router.get('/material-assignments', async (req, res) => {
  try {
    const { material_type, page = '1', limit = '10' } = req.query;
    const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
    const pageSize = Math.max(1, Math.min(100, parseInt(String(limit), 10) || 10));

    const whereClause = material_type ? { material_type: String(material_type) } : {};

    // Fetch assignment rows and include results + test config
    const assignments = await prisma.qCMaterialTestAssignment.findMany({
      where: whereClause,
      include: {
        test_configuration: true,
        results: {
          orderBy: { created_at: 'desc' } // Get latest results first
        }
      },
      orderBy: { created_at: 'desc' }
    });

    // Group assignments by material_type + material_code
    const groupedMap = assignments.reduce((acc, assignment) => {
      const key = `${assignment.material_type}@@${assignment.material_code}`;
      if (!acc[key]) {
        acc[key] = {
          material_type: assignment.material_type,
          material_name: assignment.material_name,
          material_code: assignment.material_code,
          job_id: assignment.job_id,
          qc_status: assignment.qc_status,
          tests: []
        };
      }

      // Get the latest result for this assignment
      const latestResult = assignment.results && assignment.results.length > 0 
        ? assignment.results[0] // Already ordered by created_at desc
        : null;

      acc[key].tests.push({
        assignment_id: assignment.assignment_id,
        test_config_id: assignment.test_config_id,
        test_name: assignment.test_configuration?.test_name || '',
        test_code: assignment.test_configuration?.test_code || '',
        category: assignment.test_configuration?.category || '',
        status: assignment.status,
        is_assigned: assignment.is_assigned,
        // Include all results, not just the latest one
        results: assignment.results || [],
        // Also include the latest result separately for easy access
        latest_result: latestResult
      });
      return acc;
    }, {});

    const grouped = Object.values(groupedMap);

    // Pagination on grouped materials (server-side)
    const total = grouped.length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const start = (pageNum - 1) * pageSize;
    const paged = grouped.slice(start, start + pageSize);

    res.json({
      success: true,
      data: paged,
      pagination: {
        page: pageNum,
        limit: pageSize,
        total,
        pages
      }
    });
  } catch (error) {
    console.error('Error fetching material assignments:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch material assignments'
    });
  }
});

// --- NEW: Get results for an assignment ---
router.get('/material-assignments/:id/results', async (req, res) => {
  try {
    const { id } = req.params;
    const results = await prisma.qCMaterialTestResult.findMany({
      where: { assignment_id: id },
      orderBy: { created_at: 'desc' }
    });
    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Error fetching assignment results:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch results' });
  }
});

// --- NEW: Create result for an assignment ---
router.post('/material-assignments/:id/results', async (req, res) => {
  try {
    const { id } = req.params;
    const { measured_value, sample_value, remarks, status, tested_by, test_date, test_config_id } = req.body;

    // First verify the assignment exists
    const assignmentExists = await prisma.qCMaterialTestAssignment.findUnique({
      where: { assignment_id: id }
    });

    if (!assignmentExists) {
      return res.status(404).json({ 
        success: false, 
        error: 'Assignment not found',
        details: `No assignment found with ID: ${id}`
      });
    }

    const created = await prisma.qCMaterialTestResult.create({
      data: {
        assignment_id: id,
        test_config_id: test_config_id || null,
        measured_value: measured_value !== undefined && measured_value !== null && measured_value !== '' 
          ? parseFloat(measured_value) 
          : null,
        sample_value: sample_value ?? null,
        remarks: remarks ?? null,
        status: status ?? 'DRAFT',
        tested_by: tested_by ?? null,
        test_date: test_date ? new Date(test_date) : new Date()
      }
    });

    // Update assignment.test_results JSON and qc_status/status
    const allResults = await prisma.qCMaterialTestResult.findMany({
      where: { assignment_id: id },
      orderBy: { created_at: 'desc' }
    });

    const latest = allResults[0];
    const qcStatus = latest && latest.status === 'PASS' ? 'QC-PASSED' : (latest && latest.status === 'FAIL' ? 'QC-FAILED' : 'QC-PENDING');
    const assignmentStatus = latest && (latest.status === 'PASS' || latest.status === 'FAIL') ? 'COMPLETED' : 'IN_PROGRESS';

    await prisma.qCMaterialTestAssignment.update({
      where: { assignment_id: id },
      data: {
        test_results: JSON.stringify(allResults),
        qc_status: qcStatus,
        status: assignmentStatus,
        completed_date: assignmentStatus === 'COMPLETED' ? new Date() : null
      }
    });

    res.status(201).json({ success: true, data: created });
  } catch (error) {
    console.error('Error creating assignment result:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to create result', 
      details: error.message || String(error)
    });
  }
});

// --- NEW: Update a result ---
router.put('/material-assignments/:id/results/:resultId', async (req, res) => {
  try {
    const { id, resultId } = req.params;
    const { measured_value, sample_value, remarks, status, tested_by, test_date } = req.body;

    const updated = await prisma.qCMaterialTestResult.update({
      where: { result_id: resultId },
      data: {
        measured_value: measured_value !== undefined ? parseFloat(measured_value) : undefined,
        sample_value: sample_value ?? undefined,
        remarks: remarks ?? undefined,
        status: status ?? undefined,
        tested_by: tested_by ?? undefined,
        test_date: test_date ? new Date(test_date) : undefined
      }
    });

    // Refresh assignment.test_results and qc_status
    const allResults = await prisma.qCMaterialTestResult.findMany({
      where: { assignment_id: id },
      orderBy: { created_at: 'desc' }
    });

    const latest = allResults[0];
    const qcStatus = latest && latest.status === 'PASS' ? 'QC-PASSED' : (latest && latest.status === 'FAIL' ? 'QC-FAILED' : 'QC-PENDING');
    const assignmentStatus = latest && (latest.status === 'PASS' || latest.status === 'FAIL') ? 'COMPLETED' : 'IN_PROGRESS';

    await prisma.qCMaterialTestAssignment.update({
      where: { assignment_id: id },
      data: {
        test_results: JSON.stringify(allResults),
        qc_status: qcStatus,
        status: assignmentStatus,
        completed_date: assignmentStatus === 'COMPLETED' ? new Date() : null
      }
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating result:', error);
    res.status(500).json({ success: false, error: 'Failed to update result' });
  }
});

// Get available materials from production orders/materials
router.get('/available-materials', async (req, res) => {
  try {
    // Get all raw materials from RawMaterial table
    const rawMaterials = await prisma.rawMaterial.findMany({
      select: {
        raw_material_id: true,
        item_id: true,
        name: true,
        category: true,
        type: true
      }
    });

    // Get all stock items with raw material details
    const stockItems = await prisma.stock.findMany({
      include: {
        raw_material: {
          select: {
            raw_material_id: true,
            item_id: true,
            name: true,
            category: true,
            type: true
          }
        }
      }
    });

    // Get production orders with job numbers
    const productionOrders = await prisma.productionOrder.findMany({
      include: {
        finished_good: true
      }
    });

    // Get existing QC material assignments to avoid duplicates
    const existingAssignments = await prisma.qCMaterialTestAssignment.findMany({
      select: {
        material_code: true,
        material_type: true
      }
    });
    const assignedMaterials = new Set(existingAssignments.map(a => `${a.material_type}-${a.material_code}`));

    const materials = [];
    
    // Raw materials from RawMaterial table
    rawMaterials.forEach(rm => {
      const materialType = rm.category === 'Packaging' ? 'PACKAGING_MATERIAL' : 'RAW_MATERIAL';
      const key = `${materialType}-${rm.item_id}`;
      
      // Only add if not already assigned
      if (!assignedMaterials.has(key)) {
        materials.push({
          material_name: rm.name,
          material_code: rm.item_id,
          material_type: materialType,
          job_id: null,
          raw_material_id: rm.raw_material_id,
          source: 'raw_materials'
        });
      }
    });
    
    // Stock items (convert to QC material format)
    stockItems.forEach(stock => {
      const materialType = stock.raw_material.category === 'Packaging' ? 'PACKAGING_MATERIAL' : 'RAW_MATERIAL';
      const key = `${materialType}-${stock.raw_material.item_id}`;
      
      // Only add if not already assigned and not already added from raw materials
      const alreadyExists = materials.some(m => m.material_code === stock.raw_material.item_id);
      if (!assignedMaterials.has(key) && !alreadyExists) {
        materials.push({
          material_name: stock.raw_material.name,
          material_code: stock.raw_material.item_id,
          material_type: materialType,
          job_id: null,
          raw_material_id: stock.raw_material.raw_material_id,
          batch_no: stock.batch_no,
          live_stock: stock.live_stock,
          source: 'stock'
        });
      }
    });
    
    // Production orders for IN_PROCESS materials
    productionOrders.forEach(po => {
      const key = `IN_PROCESS-${po.sku_product}`;
      if (!assignedMaterials.has(key)) {
        materials.push({
          material_name: po.finished_good.product_name,
          material_code: po.sku_product,
          material_type: 'IN_PROCESS',
          job_id: `JOB-${po.order_number}`,
          source: 'production'
        });
      }
    });

    res.json({
      success: true,
      data: materials
    });
  } catch (error) {
    console.error('Error fetching available materials:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch available materials'
    });
  }
});

// Create material test assignment with auto-mandatory assignment
router.post('/material-assignments', async (req, res) => {
  try {
    const {
      material_type,
      material_name,
      material_code,
      job_id,
      test_config_ids
    } = req.body;

    // Get mandatory tests for this material type/category
    const mandatoryTests = await prisma.qCTestConfiguration.findMany({
      where: { is_mandatory: true }
    });

    // Combine selected tests with mandatory tests
    const allTestIds = [...new Set([
      ...(test_config_ids || []),
      ...mandatoryTests.map(t => t.test_config_id)
    ])];

    // Create assignments for each test
    const assignments = await Promise.all(
      allTestIds.map(test_config_id =>
        prisma.qCMaterialTestAssignment.create({
          data: {
            material_type,
            material_name,
            material_code,
            job_id,
            test_config_id,
            is_assigned: true
          },
          include: {
            test_configuration: true
          }
        })
      )
    );

    res.status(201).json({
      success: true,
      data: assignments,
      message: `Assigned ${assignments.length} tests (including ${mandatoryTests.length} mandatory tests)`
    });
  } catch (error) {
    console.error('Error creating material assignments:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create material assignments'
    });
  }
});

// Add endpoint to auto-sync stock materials to QC materials with mandatory tests
router.post('/sync-stock-materials', async (req, res) => {
  try {
    // Get all stock items that are not yet in QC assignments
    const stockItems = await prisma.stock.findMany({
      include: {
        raw_material: true
      }
    });

    const existingAssignments = await prisma.qCMaterialTestAssignment.findMany({
      select: {
        material_code: true,
        material_type: true
      }
    });
    const assignedMaterials = new Set(existingAssignments.map(a => `${a.material_type}-${a.material_code}`));

    // Get mandatory tests
    const mandatoryTests = await prisma.qCTestConfiguration.findMany({
      where: { is_mandatory: true }
    });

    let syncedCount = 0;
    
    for (const stock of stockItems) {
      const materialType = stock.raw_material.category === 'Packaging' ? 'PACKAGING_MATERIAL' : 'RAW_MATERIAL';
      const key = `${materialType}-${stock.raw_material.item_id}`;
      
      if (!assignedMaterials.has(key)) {
        // Create assignments for mandatory tests
        if (mandatoryTests.length > 0) {
          await Promise.all(
            mandatoryTests.map(test =>
              prisma.qCMaterialTestAssignment.create({
                data: {
                  material_type: materialType,
                  material_name: stock.raw_material.name,
                  material_code: stock.raw_material.item_id,
                  job_id: null,
                  test_config_id: test.test_config_id,
                  is_assigned: true
                }
              })
            )
          );
        }
        syncedCount++;
      }
    }

    res.json({
      success: true,
      message: `Synced ${syncedCount} new materials from stock with mandatory tests`,
      data: { syncedCount }
    });

  } catch (error) {
    console.error('Error syncing stock materials:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to sync stock materials'
    });
  }
});

// =====================================================
// CHANGE REQUEST ENDPOINTS FOR TEST CONFIGURATIONS
// =====================================================

// POST /api/qc-setup/test-configurations/change-request - Create test configuration change request
router.post('/test-configurations/change-request', async (req, res) => {
  try {
    console.log('Creating test configuration change request:', req.body);
    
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
        entity_type: 'TEST_CONFIGURATION',
        entity_id: entity_id || null,
        requested_changes: JSON.stringify(requested_changes),
        current_values: current_values ? JSON.stringify(current_values) : null,
        justification: justification || null,
        priority: priority || 'MEDIUM',
        requested_by: req.user?.email || 'system',
        status: 'PENDING'
      }
    });

    res.status(201).json({ success: true, data: changeRequest });
  } catch (error) {
    console.error('Test configuration change request creation error:', error);
    res.status(500).json({ 
      error: 'Failed to create test configuration change request', 
      message: error.message 
    });
  }
});

// GET /api/qc-setup/test-configurations/change-requests - List test configuration change requests
router.get('/test-configurations/change-requests', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      status = 'all',
      priority = 'all',
      request_type = 'all'
    } = req.query;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    let whereClause = {
      entity_type: 'TEST_CONFIGURATION'
    };

    if (status !== 'all') {
      whereClause.status = status;
    }

    if (priority !== 'all') {
      whereClause.priority = priority;
    }

    if (request_type !== 'all') {
      whereClause.request_type = request_type;
    }

    const changeRequests = await prisma.changeRequest.findMany({
      where: whereClause,
      skip,
      take,
      orderBy: { created_at: 'desc' }
    });

    res.json({ success: true, data: changeRequests });
  } catch (error) {
    console.error('Error fetching test configuration change requests:', error);
    res.status(500).json({ 
      error: 'Failed to fetch test configuration change requests', 
      message: error.message 
    });
  }
});

// GET /api/qc-setup/test-configurations/change-requests/:id - Get specific test configuration change request
router.get('/test-configurations/change-requests/:id', async (req, res) => {
  try {
    const changeRequest = await prisma.changeRequest.findUnique({
      where: {
        change_id: req.params.id,
        entity_type: 'TEST_CONFIGURATION'
      }
    });

    if (!changeRequest) {
      return res.status(404).json({ error: 'Test configuration change request not found' });
    }

    res.json({ success: true, data: changeRequest });
  } catch (error) {
    console.error('Error fetching test configuration change request:', error);
    res.status(500).json({ 
      error: 'Failed to fetch test configuration change request', 
      message: error.message 
    });
  }
});

// PUT /api/qc-setup/test-configurations/change-requests/:id/approve - Approve test configuration change request
router.put('/test-configurations/change-requests/:id/approve', async (req, res) => {
  try {
    const { change_id } = req.params;
    const { approved_by_comments } = req.body;

    // Start transaction
    const result = await prisma.$transaction(async (tx) => {
      // Get the change request
      const changeRequest = await tx.changeRequest.findUnique({
        where: { change_id, entity_type: 'TEST_CONFIGURATION' }
      });

      if (!changeRequest) {
        throw new Error('Test configuration change request not found');
      }

      if (changeRequest.status !== 'PENDING') {
        throw new Error(`Change request is already ${changeRequest.status.toLowerCase()}`);
      }

      const requestedChanges = JSON.parse(changeRequest.requested_changes);

      let testConfiguration = null;

      // Apply changes based on request type
      switch (changeRequest.request_type) {
        case 'CREATE':
          testConfiguration = await tx.qCTestConfiguration.create({
            data: {
              test_name: requestedChanges.test_name,
              test_code: requestedChanges.test_code,
              category: requestedChanges.category,
              test_method: requestedChanges.test_method,
              expected_range: requestedChanges.expected_range,
              units: requestedChanges.units,
              acceptance_criteria: requestedChanges.acceptance_criteria,
              is_mandatory: requestedChanges.is_mandatory || false,
              priority: requestedChanges.priority || 'MEDIUM'
            }
          });
          break;

        case 'UPDATE':
          if (!changeRequest.entity_id) {
            throw new Error('Entity ID is required for UPDATE requests');
          }
          
          testConfiguration = await tx.qCTestConfiguration.update({
            where: { test_config_id: changeRequest.entity_id },
            data: {
              ...(requestedChanges.test_name && { test_name: requestedChanges.test_name }),
              ...(requestedChanges.test_code && { test_code: requestedChanges.test_code }),
              ...(requestedChanges.category && { category: requestedChanges.category }),
              ...(requestedChanges.test_method && { test_method: requestedChanges.test_method }),
              ...(requestedChanges.expected_range !== undefined && { expected_range: requestedChanges.expected_range }),
              ...(requestedChanges.units !== undefined && { units: requestedChanges.units }),
              ...(requestedChanges.acceptance_criteria !== undefined && { acceptance_criteria: requestedChanges.acceptance_criteria }),
              ...(requestedChanges.is_mandatory !== undefined && { is_mandatory: requestedChanges.is_mandatory }),
              ...(requestedChanges.priority && { priority: requestedChanges.priority })
            }
          });
          break;

        case 'DELETE':
          if (!changeRequest.entity_id) {
            throw new Error('Entity ID is required for DELETE requests');
          }
          
          // Check if test configuration is assigned to any materials
          const assignmentCount = await tx.qCMaterialTestAssignment.count({
            where: { test_config_id: changeRequest.entity_id }
          });

          if (assignmentCount > 0) {
            throw new Error(`Cannot delete test configuration: ${assignmentCount} material assignments exist`);
          }

          await tx.qCTestConfiguration.delete({
            where: { test_config_id: changeRequest.entity_id }
          });
          break;

        default:
          throw new Error(`Invalid request type: ${changeRequest.request_type}`);
      }

      // Update change request status
      const updatedChangeRequest = await tx.changeRequest.update({
        where: { change_id },
        data: {
          status: 'APPROVED',
          approved_by: req.user?.email || 'system',
          approved_at: new Date(),
          approved_by_comments: approved_by_comments || null
        }
      });

      return { changeRequest: updatedChangeRequest, testConfiguration };
    });

    res.json({ 
      success: true, 
      data: result.changeRequest,
      testConfiguration: result.testConfiguration,
      message: 'Test configuration change request approved and applied successfully' 
    });

  } catch (error) {
    console.error('Error approving test configuration change request:', error);
    res.status(500).json({ 
      error: 'Failed to approve test configuration change request', 
      message: error.message 
    });
  }
});

// PUT /api/qc-setup/test-configurations/change-requests/:id/reject - Reject test configuration change request
router.put('/test-configurations/change-requests/:id/reject', async (req, res) => {
  try {
    const { change_id } = req.params;
    const { rejection_reason } = req.body;

    const changeRequest = await prisma.changeRequest.update({
      where: { 
        change_id,
        entity_type: 'TEST_CONFIGURATION'
      },
      data: {
        status: 'REJECTED',
        approved_by: req.user?.email || 'system',
        approved_at: new Date(),
        approved_by_comments: rejection_reason || null
      }
    });

    res.json({ 
      success: true, 
      data: changeRequest,
      message: 'Test configuration change request rejected' 
    });
  } catch (error) {
    console.error('Error rejecting test configuration change request:', error);
    res.status(500).json({ 
      error: 'Failed to reject test configuration change request', 
      message: error.message 
    });
  }
});

// Note: If your Prisma client uses different relation names adjust include keys accordingly.

export default router;
    
