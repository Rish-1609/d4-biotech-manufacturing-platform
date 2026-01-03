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

// GET /api/leads/stats
router.get('/stats', async (req, res) => {
  try {
    const [
      totalLeads,
      qualifiedLeads,
      pipelineValue,
      activeOpps,
      avgDeal
    ] = await Promise.all([
      prisma.lead.count(),
      prisma.lead.count({ where: { status: { in: ['QUALIFIED', 'PROPOSAL_SENT', 'NEGOTIATION'] } } }),
      prisma.lead.aggregate({
        where: { status: { not: 'LOST' } },
        _sum: { expected_budget_max: true }
      }),
      prisma.opportunity.count({ where: { status: { not: { in: ['CLOSED_WON', 'CLOSED_LOST'] } } } }),
      prisma.lead.aggregate({
        where: { status: { not: 'LOST' } },
        _avg: { expected_budget_max: true }
      })
    ]);

    const totalValue = pipelineValue._sum.expected_budget_max || 0;
    const weightedValue = totalValue * 0.76; // 76% conversion rate assumption
    const avgDealValue = avgDeal._avg.expected_budget_max || 0;

    res.json({
      success: true,
      data: {
        totalLeads,
        qualifiedLeads,
        pipelineValue: totalValue,
        weightedValue,
        activeOpps,
        avgDeal: avgDealValue
      }
    });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to load lead stats', 
      message: err.message 
    });
  }
});

// GET /api/leads
router.get('/', async (req, res) => {
  try {
    const { sort = 'recent', page = 1, limit = 50 } = req.query;
    const where = buildFilters(req.query);
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const orderBy = sort === 'score' ? { score: 'desc' } : { created_at: 'desc' };

    const [leads, total] = await Promise.all([
      prisma.lead.findMany({
        where,
        orderBy,
        skip,
        take: parseInt(limit),
        include: {
          products: true
        }
      }),
      prisma.lead.count({ where })
    ]);

    // Calculate total budget for each lead
    const leadsWithBudget = leads.map(lead => {
      const totalBudget = lead.products.reduce((sum, product) => {
        return sum + (product.total_amount || 0);
      }, 0);
      
      return {
        ...lead,
        total_budget: totalBudget
      };
    });

    res.json({
      success: true,
      data: leadsWithBudget,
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
      error: 'Failed to load leads', 
      message: err.message 
    });
  }
});

// GET /api/leads/pipeline-calendar
router.get('/pipeline-calendar', async (req, res) => {
  try {
    let { month, year } = req.query;
    month = Number(month);
    year = Number(year);

    // Validate month/year
    if (!month || !year || month < 1 || month > 12 || year < 1970) {
      const now = new Date();
      month = now.getMonth() + 1;
      year = now.getFullYear();
    }

    const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const end = new Date(year, month, 0, 23, 59, 59, 999);

    // Only fetch opportunities with expected_close_date in range (no leads)
    // Leads don't have expected_close_date field, so we exclude them from pipeline calendar
    const opportunities = await prisma.opportunity.findMany({
      where: {
        AND: [
          {
            expected_close_date: {
              gte: start,
              lte: end
            }
          },
          {
            expected_close_date: {
              not: null // Only include opportunities that have a close date
            }
          }
        ]
      },
      select: {
        opportunity_id: true,
        company_name: true,
        contact_person: true,
        status: true,
        probability: true,
        expected_close_date: true,
        title: true,
        email: true,
        phone: true,
        deal_value: true
      }
    });

    // Group opportunities by date
    const eventsByDate = {};
    opportunities.forEach(opp => {
      if (!opp.expected_close_date || isNaN(new Date(opp.expected_close_date).getTime())) return;
      const date = new Date(opp.expected_close_date).toISOString().slice(0, 10);
      if (!eventsByDate[date]) eventsByDate[date] = [];
      eventsByDate[date].push({
        id: opp.opportunity_id,
        type: 'opportunity',
        company: opp.company_name,
        contact: opp.contact_person,
        status: opp.status,
        stage: opp.probability,
        title: opp.title,
        email: opp.email,
        phone: opp.phone,
        deal_value: opp.deal_value,
        summary: `Opportunity: ${opp.company_name} (${opp.contact_person})`
      });
    });

    res.json({ success: true, data: eventsByDate });
  } catch (err) {
    // Log error for debugging
    console.error('Pipeline calendar error:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to load pipeline calendar',
      message: err.message
    });
  }
});

// GET /api/leads/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const lead = await prisma.lead.findUnique({
      where: { lead_id: id },
      include: {
        products: true,
        activities: {
          orderBy: { created_at: 'desc' }
        }
      }
    });

    if (!lead) {
      return res.status(404).json({ 
        success: false, 
        error: 'Lead not found' 
      });
    }

    res.json({ success: true, data: lead });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to load lead', 
      message: err.message 
    });
  }
});

// POST /api/leads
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
      interest_timeline,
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

    // Calculate initial score based on interest level and timeline
    let initialScore = 25; // Base score
    if (interest_level === 'HIGH') initialScore += 25;
    else if (interest_level === 'VERY_HIGH') initialScore += 35;
    else if (interest_level === 'MEDIUM') initialScore += 15;
    
    if (interest_timeline === 'IMMEDIATE') initialScore += 20;
    else if (interest_timeline === 'THIS_QUARTER') initialScore += 15;
    else if (interest_timeline === 'NEXT_QUARTER') initialScore += 10;

    // Create lead with products
    const lead = await prisma.lead.create({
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
        interest_timeline,
        notes,
        assigned_to,
        score: initialScore,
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

    res.status(201).json({ success: true, data: lead });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to create lead', 
      message: err.message 
    });
  }
});

// PUT /api/leads/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };
    
    // Remove products from update data as they're handled separately
    delete updateData.products;
    
    // Update lead
    const lead = await prisma.lead.update({
      where: { lead_id: id },
      data: updateData,
      include: {
        products: true
      }
    });

    res.json({ success: true, data: lead });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to update lead', 
      message: err.message 
    });
  }
});

// DELETE /api/leads/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    await prisma.lead.delete({
      where: { lead_id: id }
    });

    res.json({ success: true, message: 'Lead deleted successfully' });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to delete lead', 
      message: err.message 
    });
  }
});

// POST /api/leads/:id/convert
router.post('/:id/convert', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get lead with products
    const lead = await prisma.lead.findUnique({
      where: { lead_id: id },
      include: { products: true }
    });

    if (!lead) {
      return res.status(404).json({ 
        success: false, 
        error: 'Lead not found' 
      });
    }

    // Create opportunity from lead
    const opportunity = await prisma.opportunity.create({
      data: {
        lead_id: id,
        company_name: lead.company_name,
        contact_person: lead.contact_person,
        email: lead.email,
        phone: lead.phone,
        title: lead.title,
        industry: lead.industry,
        company_size: lead.company_size,
        lead_source: lead.lead_source,
        interest_level: lead.interest_level,
        expected_budget_min: lead.expected_budget_min,
        expected_budget_max: lead.expected_budget_max,
        status: 'PROSPECTING',
        probability: 25,
        deal_value: lead.expected_budget_max || 0,
        notes: lead.notes,
        assigned_to: lead.assigned_to,
        products: {
          create: lead.products.map(product => ({
            product_id: product.product_id,
            product_name: product.product_name,
            product_type: product.product_type,
            quantity: product.quantity,
            unit_price: product.unit_price,
            discount_percent: product.discount_percent,
            total_amount: product.total_amount
          }))
        }
      },
      include: {
        products: true
      }
    });

    // Update lead status to indicate conversion
    await prisma.lead.update({
      where: { lead_id: id },
      data: { status: 'CONVERTED' }
    });

    res.json({ success: true, data: opportunity });
  } catch (err) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to convert lead', 
      message: err.message 
    });
  }
});

// POST /api/leads/:id/activities
router.post('/:id/activities', async (req, res) => {
  try {
    const { id } = req.params;
    const { activity_type, subject, description, contact_method } = req.body;

    const activity = await prisma.leadActivity.create({
      data: {
        lead_id: id,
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
     
