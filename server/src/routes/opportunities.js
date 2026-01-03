import express from 'express';
import pkg from '@prisma/client';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Build where clause from filters
function buildFilters(query) {
  const { search, status, interest_level, industry, company_size } = query;
  const where = {};
  
  if (search) {
    where.OR = [
      { company_name: { contains: search, mode: 'insensitive' } },
      { contact_person: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search, mode: 'insensitive' } },
    ];
  }
  if (status && status !== 'All') where.status = status;
  if (interest_level && interest_level !== 'All') where.interest_level = interest_level;
  if (industry && industry !== 'All') where.industry = industry;
  if (company_size && company_size !== 'All') where.company_size = company_size;
  
  return where;
}

// GET /api/opportunities
router.get('/', async (req, res) => {
  try {
    const { sort = 'recent', page = 1, limit = 50 } = req.query;
    const where = buildFilters(req.query);
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const orderBy = sort === 'value' ? { deal_value: 'desc' } : { created_at: 'desc' };

    const [opportunities, total] = await Promise.all([
      prisma.opportunity.findMany({
        where,
        orderBy,
        skip,
        take: parseInt(limit),
        include: {
          products: true
        }
      }),
      prisma.opportunity.count({ where })
    ]);

    // Calculate total value for each opportunity
    const opportunitiesWithValue = opportunities.map(opp => {
      const totalValue = opp.products.reduce((sum, product) => {
        return sum + (product.total_amount || 0);
      }, 0);
      
      return {
        ...opp,
        total_value: totalValue
      };
    });

    res.json({
      success: true,
      data: opportunitiesWithValue,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to load opportunities', 
      message: err.message 
    });
  }
});

// GET /api/opportunities/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const opportunity = await prisma.opportunity.findUnique({
      where: { opportunity_id: id },
      include: {
        products: true,
        activities: {
          orderBy: { created_at: 'desc' }
        }
      }
    });

    if (!opportunity) {
      return res.status(404).json({ 
        success: false, 
        error: 'Opportunity not found' 
      });
    }

    res.json({ success: true, data: opportunity });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to load opportunity', 
      message: err.message 
    });
  }
});

// POST /api/opportunities
router.post('/', async (req, res) => {
  try {
    const {
      company_name,
      contact_person,
      email,
      phone,
      title,
      industry,
      company_size,
      lead_source,
      interest_level,
      expected_budget_min,
      expected_budget_max,
      status,
      probability,
      expected_close_date,
      deal_value,
      notes,
      assigned_to,
      products
    } = req.body;

    // Validate required fields
    if (!company_name || !contact_person || !email) {
      return res.status(400).json({
        success: false,
        error: 'Company name, contact person, and email are required'
      });
    }

    // Create opportunity with products
    const opportunity = await prisma.opportunity.create({
      data: {
        company_name,
        contact_person,
        email,
        phone,
        title,
        industry,
        company_size,
        lead_source,
        interest_level,
        expected_budget_min: parseFloat(expected_budget_min) || 0,
        expected_budget_max: parseFloat(expected_budget_max) || 0,
        status: status || 'PROSPECTING',
        probability: parseInt(probability) || 25,
        expected_close_date: expected_close_date ? new Date(expected_close_date) : null,
        deal_value: parseFloat(deal_value) || 0,
        notes,
        assigned_to,
        products: {
          create: products?.map(product => ({
            product_id: product.product_id,
            product_name: product.product_name,
            product_type: product.product_type,
            quantity: parseInt(product.quantity) || 1,
            unit_price: parseFloat(product.unit_price) || 0,
            discount_percent: parseFloat(product.discount_percent) || 0,
            total_amount: parseFloat(product.total_amount) || 0
          })) || []
        }
      },
      include: {
        products: true
      }
    });

    res.status(201).json({ success: true, data: opportunity });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to create opportunity', 
      message: err.message 
    });
  }
});

// PUT /api/opportunities/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { products, ...incoming } = req.body;

    // Allowed fields for update (whitelist)
    const allowed = [
      'company_name','contact_person','email','phone','title','industry','company_size',
      'lead_source','interest_level','expected_budget_min','expected_budget_max',
      'status','probability','expected_close_date','actual_close_date',
      'deal_value','notes','assigned_to'
    ];

    const dataToUpdate = {};
    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(incoming, key)) {
        let val = incoming[key];
        // Normalize empty strings to null for optional fields
        if (val === '') {
          val = null;
        }
        // Convert numeric fields
        if (['expected_budget_min','expected_budget_max','deal_value'].includes(key) && val !== null && val !== undefined) {
          val = Number(val) || 0;
        }
        if (key === 'probability' && val !== null && val !== undefined) {
          val = parseInt(val) || 0;
        }
        // Convert date strings to Date objects if present
        if ((key === 'expected_close_date' || key === 'actual_close_date') && val) {
          const d = new Date(val);
          if (!isNaN(d.getTime())) val = d;
          else val = null;
        }
        dataToUpdate[key] = val;
      }
    }

    // Perform the update (without touching products)
    await prisma.opportunity.update({
      where: { opportunity_id: id },
      data: dataToUpdate
    });

    // If products provided, replace existing ones
    if (Array.isArray(products)) {
      // remove existing products
      await prisma.opportunityProduct.deleteMany({ where: { opportunity_id: id } });

      // prepare create data, ensure types
      const createData = products.map(p => ({
        opportunity_id: id,
        product_id: p.product_id || null,
        product_name: p.product_name || (p.name || 'Unnamed Product'),
        product_type: p.product_type || null,
        quantity: Number(p.quantity) || 1,
        unit_price: Number(p.unit_price) || 0,
        discount_percent: Number(p.discount_percent) || 0,
        total_amount: Number(p.total_amount) || 0
      }));

      if (createData.length > 0) {
        // use createMany for performance; fallback to create if needed
        try {
          await prisma.opportunityProduct.createMany({ data: createData });
        } catch (e) {
          // Some Prisma setups may not support createMany with relational constraints; fallback to looped create
          for (const item of createData) {
            await prisma.opportunityProduct.create({ data: item });
          }
        }
      }
    }

    // Return refreshed opportunity with relations
    const updated = await prisma.opportunity.findUnique({
      where: { opportunity_id: id },
      include: {
        products: true,
        activities: { orderBy: { created_at: 'desc' } }
      }
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    console.error('Update opportunity error:', err?.stack || err);
    res.status(500).json({
      success: false,
      error: 'Failed to update opportunity',
      message: err.message || String(err)
    });
  }
});

// DELETE /api/opportunities/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    await prisma.opportunity.delete({
      where: { opportunity_id: id }
    });

    res.json({ success: true, message: 'Opportunity deleted successfully' });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to delete opportunity', 
      message: err.message 
    });
  }
});

// POST /api/opportunities/:id/activities
router.post('/:id/activities', async (req, res) => {
  try {
    const { id } = req.params;
    const { activity_type, subject, description, contact_method } = req.body;

    const activity = await prisma.opportunityActivity.create({
      data: {
        opportunity_id: id,
        activity_type,
        subject,
        description,
        contact_method,
        created_by: req.user?.id || 'system'
      }
    });

    res.status(201).json({ success: true, data: activity });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to create activity', 
      message: err.message 
    });
  }
});

export default router;

