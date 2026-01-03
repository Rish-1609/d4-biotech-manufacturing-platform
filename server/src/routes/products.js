import express from 'express';
import pkg from '@prisma/client';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// GET /api/products/skus - Get all SKUs (RawMaterials)
router.get('/skus', async (req, res) => {
  try {
    const { search, category, type } = req.query;
    const where = {};
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { item_id: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } }
      ];
    }
    if (category && category !== 'All') where.category = category;
    if (type && type !== 'All') where.type = type;

    const skus = await prisma.rawMaterial.findMany({
      where,
      orderBy: { name: 'asc' },
      select: {
        raw_material_id: true,
        item_id: true,
        name: true,
        category: true,
        type: true,
        uom: true,
        moq: true,
        specification: true
      }
    });

    res.json({
      success: true,
      data: skus
    });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to load SKUs', 
      message: err.message 
    });
  }
});

// GET /api/products/boms - Get all BOMs (FinishedGoods)
router.get('/boms', async (req, res) => {
  try {
    const { search, status } = req.query;
    const where = {};
    
    if (search) {
      where.OR = [
        { product_name: { contains: search, mode: 'insensitive' } },
        { version: { contains: search, mode: 'insensitive' } }
      ];
    }
    if (status && status !== 'All') where.status = status;

    const boms = await prisma.finishedGood.findMany({
      where,
      orderBy: { product_name: 'asc' },
      select: {
        finished_good_id: true,
        product_name: true,
        version: true,
        status: true,
        created_at: true
      }
    });

    res.json({
      success: true,
      data: boms
    });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to load BOMs', 
      message: err.message 
    });
  }
});

// GET /api/products/all - Get all products (SKUs + BOMs)
router.get('/all', async (req, res) => {
  try {
    const { search, category, type, status } = req.query;
    
    const [skus, boms] = await Promise.all([
      prisma.rawMaterial.findMany({
        where: {
          ...(search && {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { item_id: { contains: search, mode: 'insensitive' } },
              { category: { contains: search, mode: 'insensitive' } }
            ]
          }),
          ...(category && category !== 'All' && { category }),
          ...(type && type !== 'All' && { type })
        },
        orderBy: { name: 'asc' },
        select: {
          raw_material_id: true,
          item_id: true,
          name: true,
          category: true,
          type: true,
          uom: true,
          moq: true,
          specification: true
        }
      }),
      prisma.finishedGood.findMany({
        where: {
          ...(search && {
            OR: [
              { product_name: { contains: search, mode: 'insensitive' } },
              { version: { contains: search, mode: 'insensitive' } }
            ]
          }),
          ...(status && status !== 'All' && { status })
        },
        orderBy: { product_name: 'asc' },
        select: {
          finished_good_id: true,
          product_name: true,
          version: true,
          status: true,
          created_at: true
        }
      })
    ]);

    // Transform data to have consistent structure
    const transformedSkus = skus.map(sku => ({
      id: sku.raw_material_id,
      sku: sku.item_id,
      name: sku.name,
      category: sku.category,
      type: `SKU_${sku.type}`,
      uom: sku.uom,
      moq: sku.moq,
      specification: sku.specification,
      product_type: 'SKU'
    }));

    const transformedBoms = boms.map(bom => ({
      id: bom.finished_good_id,
      sku: bom.product_name,
      name: bom.product_name,
      category: 'Finished Goods',
      type: 'BOM',
      uom: 'PCS',
      moq: 1,
      specification: `Version ${bom.version}`,
      product_type: 'BOM'
    }));

    const allProducts = [...transformedSkus, ...transformedBoms];

    res.json({
      success: true,
      data: allProducts
    });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to load products', 
      message: err.message 
    });
  }
});

export default router;

