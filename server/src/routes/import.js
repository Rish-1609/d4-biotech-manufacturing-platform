import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';
import XLSX from 'xlsx';
import multer from 'multer';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();
const upload = multer({ storage: multer.memoryStorage() });

// GET /api/import/template - Download template for specific table
router.get('/template', authenticateToken, async (req, res) => {
  try {
    const { table } = req.query;
    
    if (!table) {
      return res.status(400).json({ error: 'Table parameter is required' });
    }

    // Define template structures for each table
    const templates = {
      suppliers: [
        {
          supplier_name: 'Example Supplier Ltd',
          category: 'Raw Materials',
          rating: 4.5,
          on_time_delivery: 95,
          quality_score: 90,
          total_orders: 50,
          total_value: 100000,
          status: 'ACTIVE',
          email: 'contact@example.com',
          phone: '+1-555-0123',
          address: '123 Business St, City, State',
          contact_person: 'John Doe',
          lead_time: 7.5
        }
      ],
      raw_materials: [
        {
          item_id: 'RM001',
          name: 'Steel Rod',
          category: 'Raw Materials',
          type: 'RM',
          uom: 'kg',
          moq: 100,
          specification: 'High tensile steel'
        }
      ],
      warehouses: [
        {
          location_id: 'WH001',
          name: 'Main Warehouse',
          capacity: 10000,
          type: 'Central',
          latitude: 40.7128,
          longitude: -74.0060
        }
      ],
      stock: [
        {
          raw_material_id: 'RM001',
          location_id: 'WH001',
          batch_no: 'BATCH001',
          live_stock: 500,
          uom: 'kg',
          minimum_level: 100,
          maximum_level: 1000,
          rate: 50.00,
          moq: 100,
          specification: 'High quality steel'
        }
      ],
      equipment: [
        {
          equipment_name: 'CNC Machine 1',
          equipment_code: 'CNC001',
          type: 'CNC',
          capacity: 100,
          status: 'AVAILABLE'
        }
      ]
    };

    const templateData = templates[table] || [{ example_field: 'Please check table name' }];
    
    // Create Excel workbook
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(templateData);
    XLSX.utils.book_append_sheet(workbook, worksheet, table);
    
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=${table}_template.xlsx`);
    res.send(buffer);
    
  } catch (error) {
    console.error('Template download error:', error);
    res.status(500).json({ error: 'Failed to generate template', message: error.message });
  }
});

// POST /api/import - Import data from uploaded file
router.post('/', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    const { table, mode } = req.body;
    const file = req.file;
    
    if (!table || !mode || !file) {
      return res.status(400).json({ error: 'Table, mode, and file are required' });
    }

    if (!['create', 'update', 'delete'].includes(mode)) {
      return res.status(400).json({ error: 'Invalid mode. Must be create, update, or delete' });
    }

    // Parse uploaded file
    let data = [];
    const fileExtension = file.originalname.split('.').pop()?.toLowerCase();
    
    if (fileExtension === 'csv') {
      const csvText = file.buffer.toString();
      data = parseCSV(csvText);
    } else if (['xlsx', 'xls'].includes(fileExtension)) {
      const workbook = XLSX.read(file.buffer);
      const sheetName = workbook.SheetNames[0];
      data = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
    } else if (fileExtension === 'json') {
      data = JSON.parse(file.buffer.toString());
    } else {
      return res.status(400).json({ error: 'Unsupported file format' });
    }

    if (!Array.isArray(data) || data.length === 0) {
      return res.status(400).json({ error: 'No valid data found in file' });
    }

    let result;
    
    switch (mode) {
      case 'create':
        result = await handleCreate(table, data);
        break;
      case 'update':
        result = await handleUpdate(table, data);
        break;
      case 'delete':
        result = await handleDelete(table, data);
        break;
    }
    
    res.json({
      success: true,
      message: `${mode} operation completed successfully`,
      processed: result.count,
      data: result
    });
    
  } catch (error) {
    console.error('Import error:', error);
    res.status(500).json({ error: 'Import failed', message: error.message });
  }
});

// Helper functions
function parseCSV(csvText) {
  const lines = csvText.split('\n').filter(line => line.trim());
  if (lines.length < 2) return [];
  
  const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
  const rows = lines.slice(1).map(line => {
    const values = line.split(',').map(v => v.trim().replace(/"/g, ''));
    const obj = {};
    headers.forEach((header, index) => {
      obj[header] = values[index] || '';
    });
    return obj;
  });
  
  return rows;
}

async function handleCreate(table, data) {
  switch (table) {
    case 'suppliers':
      return await prisma.supplier.createMany({ data, skipDuplicates: true });
    case 'raw_materials':
      return await prisma.rawMaterial.createMany({ data, skipDuplicates: true });
    case 'warehouses':
      return await prisma.warehouse.createMany({ data, skipDuplicates: true });
    case 'equipment':
      return await prisma.equipment.createMany({ data, skipDuplicates: true });
    case 'stock':
      return await prisma.stock.createMany({ data, skipDuplicates: true });
    default:
      throw new Error(`Create not supported for table: ${table}`);
  }
}

async function handleUpdate(table, data) {
  let updated = 0;
  
  for (const row of data) {
    try {
      switch (table) {
        case 'suppliers':
          if (row.supplier_id) {
            await prisma.supplier.update({
              where: { supplier_id: row.supplier_id },
              data: row
            });
            updated++;
          }
          break;
        case 'stock':
          if (row.stock_id) {
            await prisma.stock.update({
              where: { stock_id: row.stock_id },
              data: row
            });
            updated++;
          }
          break;
        default:
          throw new Error(`Update not supported for table: ${table}`);
      }
    } catch (error) {
      console.error(`Failed to update record:`, error);
    }
  }
  
  return { count: updated };
}

async function handleDelete(table, data) {
  let deleted = 0;
  
  for (const row of data) {
    try {
      switch (table) {
        case 'suppliers':
          if (row.supplier_id) {
            await prisma.supplier.delete({
              where: { supplier_id: row.supplier_id }
            });
            deleted++;
          }
          break;
        case 'stock':
          if (row.stock_id) {
            await prisma.stock.delete({
              where: { stock_id: row.stock_id }
            });
            deleted++;
          }
          break;
        default:
          throw new Error(`Delete not supported for table: ${table}`);
      }
    } catch (error) {
      console.error(`Failed to delete record:`, error);
    }
  }
  
  return { count: deleted };
}

export default router;

