import express from 'express';
import pkg from '@prisma/client';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Get all QC materials with filters
router.get('/', async (req, res) => {
  try {
    const { type } = req.query;
    
    const whereClause = type ? { material_type: type } : {};
    
    const materials = await prisma.qCMaterial.findMany({
      where: whereClause,
      include: {
        qc_tests: true
      },
      orderBy: {
        created_at: 'desc'
      }
    });

    res.json({
      success: true,
      data: materials
    });
  } catch (error) {
    console.error('Error fetching QC materials:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch QC materials'
    });
  }
});

// Get single QC material with tests
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const material = await prisma.qCMaterial.findUnique({
      where: { qc_material_id: id },
      include: {
        qc_tests: {
          orderBy: {
            created_at: 'desc'
          }
        }
      }
    });

    if (!material) {
      return res.status(404).json({
        success: false,
        error: 'QC material not found'
      });
    }

    res.json({
      success: true,
      data: material
    });
  } catch (error) {
    console.error('Error fetching QC material:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch QC material'
    });
  }
});

// Create new QC material
router.post('/', async (req, res) => {
  try {
    const {
      material_name,
      material_code,
      material_type,
      grade,
      supplier,
      reference_number
    } = req.body;

    const material = await prisma.qCMaterial.create({
      data: {
        material_name,
        material_code,
        material_type,
        grade,
        supplier,
        reference_number
      }
    });

    res.status(201).json({
      success: true,
      data: material
    });
  } catch (error) {
    console.error('Error creating QC material:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create QC material'
    });
  }
});

// Submit QC test results (with draft support)
router.post('/:id/tests', async (req, res) => {
  try {
    const { id } = req.params;
    const { tests, draft = false } = req.body;

    if (!Array.isArray(tests) || tests.length === 0) {
      return res.status(400).json({ success: false, error: 'Invalid tests array' });
    }

    const createdTests = [];

    for (const t of tests) {
      // coerce measured value
      let measuredValue = t.measured_value;
      if (measuredValue === '' || measuredValue === null || measuredValue === undefined) measuredValue = null;
      else measuredValue = parseFloat(measuredValue);

      // determine status: draft => DRAFT, otherwise try to auto-evaluate using acceptance_criteria
      let status = draft ? 'DRAFT' : (t.status || 'PENDING');

      if (!draft && measuredValue !== null && t.acceptance_criteria) {
        // try to parse a numeric range like "95.0 - 105.0" or "98-102%"
        const match = String(t.acceptance_criteria).match(/(\d+\.?\d*)\s*-\s*(\d+\.?\d*)/);
        if (match) {
          const min = parseFloat(match[1]);
          const max = parseFloat(match[2]);
          if (!Number.isNaN(min) && !Number.isNaN(max)) {
            status = (measuredValue >= min && measuredValue <= max) ? 'PASS' : 'FAIL';
          }
        }
      }

      // create a QCMaterialTest entry
      const created = await prisma.qCMaterialTest.create({
        data: {
          qc_material_id: id,
          test_name: t.test_name || t.test_type || 'Unnamed Test',
          test_type: t.test_type || 'GENERIC',
          acceptance_criteria: t.acceptance_criteria || null,
          sample_value: t.sample_value ?? null,
          measured_value: measuredValue,
          remarks: t.remarks ?? null,
          status,
          tested_by: t.tested_by ?? null,
          test_date: t.test_date ? new Date(t.test_date) : new Date()
        }
      });

      createdTests.push(created);
    }

    // Update QCMaterial summary fields (tested_by, test_date, quality_status)
    const nonDraft = createdTests.filter(ct => ct.status !== 'DRAFT');
    let qualityStatus = 'DRAFT';
    if (nonDraft.length > 0) {
      qualityStatus = nonDraft.some(ct => ct.status === 'FAIL') ? 'FAILED' : 'APPROVED';
    }

    // use latest test to set tested_by/test_date
    const latest = createdTests[createdTests.length - 1];
    await prisma.qCMaterial.update({
      where: { qc_material_id: id },
      data: {
        tested_by: latest?.tested_by ?? undefined,
        test_date: latest ? latest.test_date : undefined,
        quality_status: qualityStatus
      }
    });

    return res.status(201).json({ success: true, data: createdTests });
  } catch (error) {
    console.error('Error saving QC tests for material:', error);
    return res.status(500).json({ success: false, error: 'Failed to save tests', details: error?.message || String(error) });
  }
});

export default router;
