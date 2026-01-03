import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';
import multer from 'multer';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();
const upload = multer({ storage: multer.memoryStorage() }); // Store PDFs in memory for DB storage

// GET /api/suppliers - Get all suppliers with filtering and sorting
router.get('/', authenticateToken, async (req, res) => {
  try {
    const ALLOWED_SORT_FIELDS = [
      'supplier_name', 'category', 'rating', 'on_time_delivery', 'quality_score',
      'total_orders', 'total_value', 'status', 'created_at', 'updated_at'
    ];
    let { search, category, status, sortBy = 'updated_at', order = 'desc',
      ratingAbove, ratingBelow, leadTimeAbove, leadTimeBelow } = req.query;

    if (!ALLOWED_SORT_FIELDS.includes(sortBy)) sortBy = 'updated_at';
    if (!['asc', 'desc'].includes(order)) order = 'desc';

    const where = {};
    if (search) {
      where.OR = [
        { supplier_name: { contains: search } },
        { category: { contains: search } },
        { email: { contains: search } },
        { contact_person: { contains: search } }
      ];
    }
    if (category) where.category = category;
    if (status) where.status = status;
    
    // Fix rating filters
    if (ratingAbove !== undefined && ratingAbove !== '') {
      where.rating = { ...(where.rating || {}), gte: parseFloat(ratingAbove) };
    }
    if (ratingBelow !== undefined && ratingBelow !== '') {
      where.rating = { ...(where.rating || {}), lte: parseFloat(ratingBelow) };
    }
    
    // Fix lead time filters
    if (leadTimeAbove !== undefined && leadTimeAbove !== '') {
      where.lead_time = { ...(where.lead_time || {}), gte: parseFloat(leadTimeAbove) };
    }
    if (leadTimeBelow !== undefined && leadTimeBelow !== '') {
      where.lead_time = { ...(where.lead_time || {}), lte: parseFloat(leadTimeBelow) };
    }

    const suppliers = await prisma.supplier.findMany({
      where,
      include: {
        supplierpoc: true,
        supplierrawmaterial: {
          include: {
            rawmaterial: true
          }
        }
      },
      orderBy: { [sortBy]: order }
    });

    // Map raw materials for each supplier for frontend compatibility
    const suppliersWithProducts = suppliers.map(supplier => ({
      ...supplier,
      pocs: supplier.supplierpoc,
      rawMaterials: supplier.supplierrawmaterial.map(link => ({
        raw_material_id: link.raw_material_id,
        rawMaterial: link.rawmaterial
      }))
    }));

    // Summary
    const totalSuppliers = suppliers.length;
    const activeSuppliers = suppliers.filter(s => s.status === 'ACTIVE').length;
    const blockedSuppliers = suppliers.filter(s => s.status === 'BLOCKED').length;
    const averageRating = suppliers.length > 0
      ? suppliers.reduce((sum, s) => sum + (s.rating || 0), 0) / suppliers.length
      : 0;
    const avgLeadTime = suppliers.length > 0
      ? suppliers.reduce((sum, s) => sum + (s.lead_time || 0), 0) / suppliers.length
      : 0;

    res.json({
      success: true,
      data: {
        suppliers: suppliersWithProducts,
        summary: {
          total: totalSuppliers,
          active: activeSuppliers,
          blocked: blockedSuppliers,
          averageRating: Math.round(averageRating * 10) / 10,
          avgLeadTime: Math.round(avgLeadTime * 10) / 10
        }
      }
    });
  } catch (error) {
    console.error('Get suppliers error:', error);
    res.status(500).json({ error: 'Failed to fetch suppliers', message: error.message });
  }
});

// GET /api/suppliers/raw-materials - Get raw materials linked to suppliers
router.get('/raw-materials', authenticateToken, async (req, res) => {
  try {
    const rawMaterials = await prisma.rawMaterial.findMany({
      include: {
        supplierLinks: {
          include: {
            supplier: true
          }
        }
      }
    });

    const formattedMaterials = rawMaterials.map(rm => ({
      raw_material_id: rm.raw_material_id,
      name: rm.name,
      category: rm.category,
      suppliers: rm.supplierLinks.map(link => link.supplier.supplier_name)
    }));

    res.json({ success: true, data: formattedMaterials });
  } catch (error) {
    console.error('Failed to fetch raw materials:', error);
    res.status(500).json({ error: 'Failed to fetch raw materials', message: error.message });
  }
});

// GET /api/suppliers/:id - Get supplier by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const supplier = await prisma.supplier.findUnique({
      where: { supplier_id: id },
      include: {
        pocs: true,
        rawMaterials: {
          include: {
            rawMaterial: true
          }
        }
      }
    });
    if (!supplier) {
      return res.status(404).json({ error: 'Supplier not found', message: `No supplier found with ID: ${id}` });
    }
    // Map raw materials for frontend compatibility
    const supplierWithProducts = {
      ...supplier,
      rawMaterials: supplier.rawMaterials.map(link => ({
        raw_material_id: link.raw_material_id,
        rawMaterial: link.rawMaterial
      }))
    };
    res.json({ success: true, data: supplierWithProducts });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch supplier', message: error.message });
  }
});

// GET /api/suppliers/:id/pocs - Get all POCs for a supplier
router.get('/:id/pocs', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const pocs = await prisma.supplierPOC.findMany({
      where: { supplier_id: id }
    });
    res.json({ pocs });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch POCs', message: error.message });
  }
});

// POST /api/suppliers - Create new supplier (with docs, POCs, raw materials)
router.post(
  '/',
  authenticateToken,
  upload.fields([
    { name: 'gst_certificate', maxCount: 1 },
    { name: 'iso_certificate', maxCount: 1 },
    // Add more doc fields as needed
  ]),
  async (req, res) => {
    try {
      let {
        supplier_name, category, rating, on_time_delivery, quality_score,
        total_orders, total_value, status, email, phone, address, contact_person,
        raw_material_ids, pocs, lead_time, certifications // <-- Added lead_time, certifications
      } = req.body;

      // Accept category as array or comma-separated string, store as comma-separated string
      if (Array.isArray(category)) {
        category = category.join(',');
      } else if (typeof category === 'string' && category.includes(',')) {
        category = category.split(',').map(s => s.trim()).join(',');
      }

      // Handle file uploads
      const gst_certificate = req.files['gst_certificate']?.[0];
      const iso_certificate = req.files['iso_certificate']?.[0];

      // Create supplier
      const supplier = await prisma.supplier.create({
        data: {
          supplier_name, category, rating: Number(rating), on_time_delivery: Number(on_time_delivery),
          quality_score: Number(quality_score), total_orders: Number(total_orders),
          total_value: Number(total_value), status, email, phone, address, contact_person,
          gst_certificate: gst_certificate ? gst_certificate.buffer : null,
          iso_certificate: iso_certificate ? iso_certificate.buffer : null,
          lead_time: lead_time !== undefined ? Number(lead_time) : null, // <-- Added
          certifications: certifications || null
        }
      });

      // Add POCs (if any)
      if (pocs) {
        const pocList = JSON.parse(pocs);
        for (const poc of pocList) {
          await prisma.supplierPOC.create({
            data: {
              supplier_id: supplier.supplier_id,
              name: poc.name,
              email: poc.email,
              phone: poc.phone,
              designation: poc.designation,
            }
          });
        }
      }

      // Link raw materials (if any)
      if (raw_material_ids) {
        const ids = JSON.parse(raw_material_ids);
        const rawMaterialNames = req.body.raw_material_names ? JSON.parse(req.body.raw_material_names) : {};
        for (const rm_id of ids) {
          let rawMaterial = await prisma.rawMaterial.findUnique({
            where: { raw_material_id: rm_id }
          });
          // If not found and looks like a "new-" id, create it
          if (!rawMaterial && rm_id.startsWith('new-')) {
            const rawMaterialName = rawMaterialNames[rm_id] || 'Unnamed Raw Material';
            rawMaterial = await prisma.rawMaterial.create({
              data: {
                raw_material_id: rm_id,
                item_id: `RM${Date.now()}`,
                name: rawMaterialName,
                category: 'Uncategorized',
                type: 'RM',
                uom: 'pcs',
                moq: 1,
                specification: '',
              }
            });
          }
          if (rawMaterial) {
            await prisma.supplierRawMaterial.create({
              data: {
                supplier_id: supplier.supplier_id,
                raw_material_id: rawMaterial.raw_material_id,
              }
            });
          }
        }
      }

      res.status(201).json({ success: true, message: 'Supplier created successfully', data: supplier });
    } catch (error) {
      res.status(500).json({ error: 'Failed to create supplier', message: error.message });
    }
  }
);

// PUT /api/suppliers/:id - Update supplier (now supports file upload)
router.put('/:id', authenticateToken, upload.fields([
  { name: 'gst_certificate', maxCount: 1 },
  { name: 'iso_certificate', maxCount: 1 },
]), async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };

    // Convert numeric fields if present
    if (updateData.rating !== undefined) updateData.rating = Number(updateData.rating);
    if (updateData.on_time_delivery !== undefined) updateData.on_time_delivery = Number(updateData.on_time_delivery);
    if (updateData.quality_score !== undefined) updateData.quality_score = Number(updateData.quality_score);
    if (updateData.total_orders !== undefined) updateData.total_orders = Number(updateData.total_orders);
    if (updateData.total_value !== undefined) updateData.total_value = Number(updateData.total_value);
    if (updateData.lead_time !== undefined) updateData.lead_time = Number(updateData.lead_time); // <-- Added
    // Certifications is a string of comma separated values; keep as-is

    // Handle file uploads (replace old files)
    const gst_certificate = req.files?.['gst_certificate']?.[0];
    const iso_certificate = req.files?.['iso_certificate']?.[0];
    if (gst_certificate) updateData.gst_certificate = gst_certificate.buffer;
    if (iso_certificate) updateData.iso_certificate = iso_certificate.buffer;

    const supplier = await prisma.supplier.update({
      where: { supplier_id: id },
      data: updateData
    });
    res.json({ success: true, message: 'Supplier updated successfully', data: supplier });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update supplier', message: error.message });
  }
});

// PATCH /api/suppliers/:id/status - Update supplier status
router.patch('/:id/status', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const supplier = await prisma.supplier.update({
      where: { supplier_id: id },
      data: { status }
    });
    res.json({ success: true, message: `Supplier status updated to ${status}`, data: supplier });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update supplier status', message: error.message });
  }
});

// DELETE /api/suppliers/:id - Soft delete (set status to BLOCKED)
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const supplier = await prisma.supplier.delete({
      where: { supplier_id: id },
    });
    res.json({ success: true, message: 'Supplier deactivated successfully', data: supplier });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete supplier', message: error.message });
  }
});

export default router;
