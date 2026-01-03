import express from 'express';
import pkg from '@prisma/client';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/qc-materials';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|xls|xlsx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

// --- added helper to normalize supplier_id (may come as array/string/JSON) ---
function normalizeSingleStringField(value) {
  if (value === undefined || value === null) return null;
  // If it's an array, take the first non-empty value
  if (Array.isArray(value)) {
    const first = value.find(v => v !== undefined && v !== null && String(v).trim() !== '');
    return first ? String(first) : null;
  }
  // If it's a JSON array encoded as string, try to parse
  if (typeof value === 'string' && value.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        const first = parsed.find(v => v !== undefined && v !== null && String(v).trim() !== '');
        return first ? String(first) : null;
      }
    } catch (e) {
      // fallthrough
    }
  }
  // Otherwise return trimmed string or null for empty
  const s = String(value).trim();
  return s === '' ? null : s;
}

// Get all QC materials with filters
router.get('/', async (req, res) => {
  try {
    const { type } = req.query;
    
    const whereClause = type ? { material_type: type } : {};
    
    const materials = await prisma.qCMaterial.findMany({
      where: whereClause,
      include: {
        qc_tests: true,
        supplier_ref: {
          select: {
            supplier_id: true,
            supplier_name: true,
            email: true,
            phone: true
          }
        }
      },
      orderBy: {
        created_at: 'desc'
      }
    });

    // Add mock sampling data for demonstration until schema migration is complete
    const enhancedMaterials = materials.map(material => ({
      ...material,
      sampling_date: material.material_type === 'RAW_MATERIAL' || material.material_type === 'PACKAGING_MATERIAL' 
        ? new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000) // Random date within last week
        : null,
      sampling_location: material.material_type === 'RAW_MATERIAL' 
        ? `Warehouse ${['A', 'B', 'C'][Math.floor(Math.random() * 3)]}, Zone ${Math.floor(Math.random() * 5) + 1}`
        : material.material_type === 'PACKAGING_MATERIAL' 
        ? `Packaging Area, Station ${Math.floor(Math.random() * 5) + 1}`
        : null,
      sample_size: material.material_type === 'RAW_MATERIAL' 
        ? `${Math.floor(Math.random() * 900) + 100}g`
        : material.material_type === 'PACKAGING_MATERIAL' 
        ? `${Math.floor(Math.random() * 90) + 10} units`
        : null,
      sampling_method: material.material_type === 'RAW_MATERIAL' || material.material_type === 'PACKAGING_MATERIAL'
        ? ['Random sampling per USP <905>', 'Systematic sampling', 'Stratified sampling'][Math.floor(Math.random() * 3)]
        : null,
      sampled_by: material.material_type === 'RAW_MATERIAL' || material.material_type === 'PACKAGING_MATERIAL'
        ? ['John Smith, QC Analyst', 'Maria Garcia, QC Supervisor', 'David Lee, QC Technician'][Math.floor(Math.random() * 3)]
        : null
    }));

    res.json({
      success: true,
      data: enhancedMaterials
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
        },
        supplier_ref: true,
        qc_protocols: true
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
router.post('/', upload.single('image'), async (req, res) => {
  try {
    const {
      material_name,
      material_code,
      material_type,
      category,
      grade,
      supplier,
      supplier_id,
      initial_stock,
      quality_score,
      reference_number,
      batch_number,
      storage_conditions,
      description
    } = req.body;

    const image_url = req.file ? `/uploads/qc-materials/${req.file.filename}` : null;

    // Normalize supplier_id to a single string (or null) to satisfy Prisma schema
    const supplierIdNormalized = normalizeSingleStringField(supplier_id);

    // Auto-determine material_type based on category if not provided
    let finalMaterialType = material_type;
    if (!finalMaterialType && category) {
      if (category.toLowerCase().includes('packaging') || category === 'Packaging') {
        finalMaterialType = 'PACKAGING_MATERIAL';
      } else if (category.toLowerCase().includes('raw') || category === 'Chemical' || category === 'Excipient') {
        finalMaterialType = 'RAW_MATERIAL';
      } else if (category.toLowerCase().includes('final') || category.toLowerCase().includes('finished')) {
        finalMaterialType = 'FINAL_PRODUCT';
      } else {
        finalMaterialType = 'RAW_MATERIAL'; // default
      }
    }

    const material = await prisma.qCMaterial.create({
      data: {
        material_name,
        material_code,
        material_type: finalMaterialType,
        category: category ?? null,
        grade: grade ?? null,
        supplier: supplier ?? null,
        supplier_id: supplierIdNormalized,
        initial_stock: initial_stock ? parseInt(initial_stock, 10) : 0,
        current_stock: initial_stock ? parseInt(initial_stock, 10) : 0,
        quality_score: quality_score ? parseFloat(quality_score) : 0,
        reference_number: reference_number ?? null,
        batch_number: batch_number ?? null,
        storage_conditions: storage_conditions ?? null,
        description: description ?? null,
        image_url
      },
      include: {
        supplier_ref: true,
        qc_tests: true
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
      error: 'Failed to create QC material',
      details: error.message
    });
  }
});

// Add endpoint to fetch materials from stock overview
router.get('/from-stock', async (req, res) => {
  try {
    const { type } = req.query;
    
    // Get all stock items with raw material details and recent movements
    const stockItems = await prisma.stock.findMany({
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

    // Get recent stock movements (last 24 hours) to check for quality issues
    const recentMovements = await prisma.stockMovement.findMany({
      where: {
        date_of_movement: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
        }
      },
      orderBy: {
        date_of_movement: 'desc'
      }
    });

    // Convert stock items to QC material format
    const qcMaterials = stockItems.map(stock => {
      const supplier = stock.raw_material.supplierLinks[0]?.supplier;
      const materialType = stock.raw_material.category === 'Packaging' ? 'PACKAGING_MATERIAL' : 'RAW_MATERIAL';
      
      // Filter by type if specified
      if (type && materialType !== type) {
        return null;
      }

      // Check for recent quality issues in movements
      const recentMovement = recentMovements.find(m => 
        m.raw_material_id === stock.raw_material_id && 
        m.location_id === stock.location_id
      );

      const hasQualityIssue = recentMovement?.quality_issue;

      return {
        qc_material_id: `stock-${stock.stock_id}`,
        material_name: stock.raw_material.name,
        material_code: stock.raw_material.item_id,
        material_type: materialType,
        category: stock.raw_material.category,
        supplier: supplier?.supplier_name || null,
        supplier_id: supplier?.supplier_id || null,
        current_stock: stock.live_stock,
        batch_number: stock.batch_no,
        quality_status: hasQualityIssue ? 'FAILED' : 'PENDING',
        reference_number: recentMovement?.reference || null,
        description: hasQualityIssue ? `Quality Issue: ${recentMovement.quality_issue}` : null,
        created_at: new Date(),
        qc_tests: [],
        supplier_ref: supplier,
        last_movement: recentMovement ? {
          movement_id: recentMovement.movement_id,
          date: recentMovement.date_of_movement,
          type: recentMovement.punch_in_out,
          quantity: recentMovement.quantity,
          quality_issue: recentMovement.quality_issue
        } : null
      };
    }).filter(Boolean);

    res.json({
      success: true,
      data: qcMaterials
    });
  } catch (error) {
    console.error('Error fetching materials from stock:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch materials from stock'
    });
  }
});

// Update QC material
router.put('/:id', upload.single('image'), async (req, res) => {
  try {
    const { id } = req.params;
    const {
      material_name,
      material_code,
      material_type,
      category,
      grade,
      supplier,
      supplier_id,
      initial_stock,
      quality_score,
      reference_number,
      batch_number,
      storage_conditions,
      description
    } = req.body;

    const updateData = {
      material_name: material_name ?? undefined,
      material_code: material_code ?? undefined,
      material_type: material_type ?? undefined,
      category: category ?? undefined,
      grade: grade ?? undefined,
      supplier: supplier ?? undefined,
      // supplier_id must be a single string or null
      supplier_id: normalizeSingleStringField(supplier_id) ?? undefined,
      initial_stock: initial_stock ? parseInt(initial_stock, 10) : undefined,
      quality_score: quality_score ? parseFloat(quality_score) : undefined,
      reference_number: reference_number ?? undefined,
      batch_number: batch_number ?? undefined,
      storage_conditions: storage_conditions ?? undefined,
      description: description ?? undefined
    };

    if (req.file) {
      updateData.image_url = `/uploads/qc-materials/${req.file.filename}`;
    }

    const material = await prisma.qCMaterial.update({
      where: { qc_material_id: id },
      data: updateData,
      include: {
        supplier_ref: true,
        qc_tests: true
      }
    });

    res.json({
      success: true,
      data: material
    });
  } catch (error) {
    console.error('Error updating QC material:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update QC material',
      details: error.message
    });
  }
});

// Delete QC material
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.qCMaterial.delete({
      where: { qc_material_id: id }
    });

    res.json({
      success: true,
      message: 'QC material deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting QC material:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete QC material'
    });
  }
});

// Submit QC test results (with draft support)
router.post('/:id/tests', async (req, res) => {
  try {
    const { id } = req.params;
    const { tests, draft } = req.body;

    // Convert measured_value to float and set status
    const processedTests = tests.map(test => {
      let measuredValue = test.measured_value;
      if (measuredValue === '' || measuredValue === null || measuredValue === undefined) {
        measuredValue = null;
      } else {
        measuredValue = parseFloat(measuredValue);
      }

      let status = draft ? 'DRAFT' : test.status;
      if (!draft && measuredValue !== null && test.acceptance_criteria) {
        // Auto-evaluate pass/fail based on acceptance criteria
        const match = test.acceptance_criteria.match(/(\d+\.?\d*)-(\d+\.?\d*)%/);
        if (match) {
          const min = parseFloat(match[1]);
          const max = parseFloat(match[2]);
          status = (measuredValue >= min && measuredValue <= max) ? 'PASS' : 'FAIL';
        }
      }
      return { ...test, measured_value: measuredValue, status };
    });

    // Save all test results
    const testResults = await Promise.all(
      processedTests.map(test =>
        prisma.qCMaterialTest.upsert({
          where: {
            test_id: test.test_id || 'new-' + Date.now() + Math.random()
          },
          create: {
            qc_material_id: id,
            test_name: test.test_name,
            test_type: test.test_type,
            acceptance_criteria: test.acceptance_criteria,
            sample_value: test.sample_value,
            measured_value: test.measured_value,
            remarks: test.remarks,
            status: test.status,
            tested_by: test.tested_by || 'Guest User'
          },
          update: {
            sample_value: test.sample_value,
            measured_value: test.measured_value,
            remarks: test.remarks,
            status: test.status,
            tested_by: test.tested_by || 'Guest User'
          }
        })
      )
    );

    // Update material quality status based on test results
    let qualityStatus = 'PENDING';
    if (draft) {
      qualityStatus = 'DRAFT';
    } else {
      const allPassed = testResults.every(test => test.status === 'PASS');
      const anyFailed = testResults.some(test => test.status === 'FAIL');
      if (allPassed) qualityStatus = 'APPROVED';
      else if (anyFailed) qualityStatus = 'FAILED';
      else qualityStatus = 'PENDING';
    }

    await prisma.qCMaterial.update({
      where: { qc_material_id: id },
      data: { 
        quality_status: qualityStatus,
        tested_by: testResults[0]?.tested_by,
        test_date: new Date()
      }
    });

    res.json({
      success: true,
      message: draft ? 'QC draft saved successfully.' : (qualityStatus === 'APPROVED' ? 'QC results submitted and approved.' : 'QC results submitted.'),
      data: testResults
    });
  } catch (error) {
    console.error('Error submitting QC tests:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to submit QC tests',
      details: error.message
    });
  }
});

// QC Protocols routes
router.get('/protocols', async (req, res) => {
  try {
    const protocols = await prisma.qCProtocol.findMany({
      include: {
        qc_material: {
          select: {
            material_name: true,
            material_code: true,
            material_type: true
          }
        }
      },
      orderBy: {
        created_at: 'desc'
      }
    });

    res.json({
      success: true,
      data: protocols
    });
  } catch (error) {
    console.error('Error fetching QC protocols:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch QC protocols'
    });
  }
});

router.post('/protocols', upload.array('attachments', 10), async (req, res) => {
  try {
    const {
      material_type,
      priority,
      material_id,
      material_code,
      protocol_name,
      qc_tests,
      acceptance_criteria,
      sampling_plan,
      test_frequency,
      pharma_compliance,
      ip_reference,
      bp_reference,
      gmp_guideline,
      fda_guideline
    } = req.body;

    const attachments = req.files ? req.files.map(file => `/uploads/qc-materials/${file.filename}`) : [];

    const protocol = await prisma.qCProtocol.create({
      data: {
        material_type,
        priority,
        material_id,
        material_code,
        protocol_name,
        qc_tests,
        acceptance_criteria,
        sampling_plan,
        test_frequency,
        pharma_compliance,
        ip_reference,
        bp_reference,
        gmp_guideline,
        fda_guideline,
        attachments: JSON.stringify(attachments),
        created_by: 'Guest User'
      },
      include: {
        qc_material: true
      }
    });

    res.status(201).json({
      success: true,
      data: protocol
    });
  } catch (error) {
    console.error('Error creating QC protocol:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create QC protocol'
    });
  }
});

// Submit test results for a QC material
router.post('/:qc_material_id/test-results', async (req, res) => {
  try {
    const { qc_material_id } = req.params;
    const { testResults } = req.body;

    console.log('Submitting test results for material:', qc_material_id);
    console.log('Test results:', testResults);

    // Validate material exists
    const material = await prisma.qCMaterial.findUnique({
      where: { qc_material_id }
    });

    if (!material) {
      return res.status(404).json({
        success: false,
        error: 'QC Material not found'
      });
    }

    // Create test result records
    const createdResults = [];
    for (const result of testResults) {
      const testResult = await prisma.qCMaterialTest.create({
        data: {
          qc_material_id,
          test_name: result.test_name,
          test_type: result.test_method || 'GENERAL',
          acceptance_criteria: result.acceptance_criteria,
          sample_value: result.measured_value,
          measured_value: parseFloat(result.measured_value) || null,
          status: result.result_status,
          tested_by: result.tested_by,
          remarks: result.remarks || null
        }
      });
      createdResults.push(testResult);
    }

    // Update material status based on test results
    const hasFailures = testResults.some(r => r.result_status === 'FAIL');
    const hasPending = testResults.some(r => r.result_status === 'PENDING');
    
    let materialStatus = 'APPROVED';
    if (hasFailures) {
      materialStatus = 'FAILED';
    } else if (hasPending) {
      materialStatus = 'IN_TESTING';
    }

    await prisma.qCMaterial.update({
      where: { qc_material_id },
      data: { 
        quality_status: materialStatus,
        tested_by: testResults[0]?.tested_by,
        test_date: new Date()
      }
    });

    res.json({
      success: true,
      data: {
        results: createdResults,
        material_status: materialStatus,
        total_tests: testResults.length,
        passed_tests: testResults.filter(r => r.result_status === 'PASS').length,
        failed_tests: testResults.filter(r => r.result_status === 'FAIL').length
      }
    });

  } catch (error) {
    console.error('Error submitting test results:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to submit test results'
    });
  }
});

// Generate Certificate of Analysis (COA)
router.get('/:qc_material_id/certificate-of-analysis', async (req, res) => {
  try {
    const { qc_material_id } = req.params;

    // Get material with all test results
    const material = await prisma.qCMaterial.findUnique({
      where: { qc_material_id },
      include: {
        qc_tests: true,
        supplier_ref: true
      }
    });

    if (!material) {
      return res.status(404).json({
        success: false,
        error: 'QC Material not found'
      });
    }

    // Check if material is approved for COA generation
    if (material.quality_status !== 'APPROVED') {
      return res.status(400).json({
        success: false,
        error: 'Material must be approved before generating Certificate of Analysis'
      });
    }

    // Get passed tests only
    const passedTests = material.qc_tests.filter(test => test.status === 'PASS');

    if (passedTests.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No passed tests available for Certificate of Analysis'
      });
    }

    // Generate COA data
    const coaData = {
      coa_number: `COA-${material.material_code}-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
      material_information: {
        material_name: material.material_name,
        material_code: material.material_code,
        batch_number: material.batch_number,
        material_type: material.material_type,
        category: material.category,
        supplier: material.supplier,
        description: material.description
      },
      test_results: passedTests.map(test => ({
        test_name: test.test_name,
        test_method: test.test_type,
        acceptance_criteria: test.acceptance_criteria,
        result: test.sample_value,
        measured_value: test.measured_value,
        status: test.status,
        tested_by: test.tested_by,
        test_date: test.test_date
      })),
      quality_assessment: {
        overall_status: material.quality_status,
        quality_score: material.quality_score,
        approved_by: material.tested_by,
        approval_date: material.test_date,
        remarks: `All ${passedTests.length} tests passed specification requirements`
      },
      generated_on: new Date(),
      generated_by: 'QC Department',
      total_tests_performed: material.qc_tests.length,
      tests_passed: passedTests.length,
      compliance_statement: 'This material meets all specified quality requirements and is approved for use.'
    };

    res.json({
      success: true,
      data: coaData
    });

  } catch (error) {
    console.error('Error generating COA:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate Certificate of Analysis'
    });
  }
});

export default router;

