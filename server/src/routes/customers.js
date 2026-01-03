import express from 'express';
import pkg from '@prisma/client';
import multer from 'multer';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();
const upload = multer({ storage: multer.memoryStorage() });

// Build where clause from filters
function buildFilters(query) {
  const { search, type, industry, status } = query;
  const where = {};
  if (search) {
    where.OR = [
      { name: { contains: search } }, // Removed mode: 'insensitive'
      { email: { contains: search } }, // Removed mode: 'insensitive'
      { phone: { contains: search } }, // Removed mode: 'insensitive'
      { website: { contains: search } }, // Removed mode: 'insensitive'
    ];
  }
  if (type && type !== 'All') where.type = type;
  if (industry && industry !== 'All') where.industry = industry;
  if (status && status !== 'All') where.status = status;
  return where;
}

// GET /api/customers/stats
router.get('/stats', async (req, res) => {
  try {
    const [total, active, prospects, blocked, agg, invoiceAgg] = await Promise.all([
      prisma.customer.count(),
      prisma.customer.count({ where: { status: 'ACTIVE' } }),
      prisma.customer.count({ where: { status: 'PROSPECT' } }),
      prisma.customer.count({ where: { status: 'BLOCKED' } }),
      prisma.customer.aggregate({ _avg: { rating: true, credit_score: true } }),
      prisma.salesInvoice.groupBy({
        by: ['customer_id'],
        _sum: { total_amount: true },
      }),
    ]);

    const customerCount = Math.max(total, 1);
    const totalLTV = invoiceAgg.reduce((sum, r) => sum + (r._sum.total_amount || 0), 0);
    const avgLTV = total === 0 ? 0 : totalLTV / customerCount;

    res.json({
      success: true,
      data: {
        totalCustomers: total,
        activeCustomers: active,
        prospects,
        blocked,
        avgRating: agg._avg.rating || 0,
        avgCreditScore: agg._avg.credit_score || 0,
        avgLTV: avgLTV,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to load stats', message: err.message });
  }
});

// GET /api/customers
router.get('/', async (req, res) => {
  try {
    const { sort = 'recent' } = req.query;
    const where = buildFilters(req.query);
    const orderBy = sort === 'rating' ? { rating: 'desc' } : { updated_at: 'desc' };

    // Try with orderBy first; if Prisma errors (invalid field), retry without orderBy
    let customers;
    try {
      customers = await prisma.customer.findMany({ where, orderBy });
    } catch (findErr) {
      console.warn('Customer findMany with orderBy failed, retrying without orderBy:', findErr.message);
      customers = await prisma.customer.findMany({ where });
    }

    const ids = customers.map((c) => c.customer_id);
    const [invoiceAgg, pocCounts] = await Promise.all([
      ids.length
        ? prisma.salesInvoice.groupBy({
            by: ['customer_id'],
            where: { customer_id: { in: ids } },
            _sum: { total_amount: true },
            _count: { _all: true },
          })
        : Promise.resolve([]),
      ids.length
        ? prisma.customerPOC.groupBy({ by: ['customer_id'], where: { customer_id: { in: ids } }, _count: { _all: true } })
        : Promise.resolve([]),
    ]);

    const totalsById = Object.fromEntries(
      invoiceAgg.map((r) => [r.customer_id, { totalOrders: r._count._all, lifetimeValue: r._sum.total_amount || 0 }])
    );
    const pocById = Object.fromEntries(pocCounts.map((r) => [r.customer_id, r._count._all]));

    const data = customers.map((c) => ({
      ...c,
      total_orders: totalsById[c.customer_id]?.totalOrders || 0,
      lifetime_value: totalsById[c.customer_id]?.lifetimeValue || 0,
      poc_count: pocById[c.customer_id] || 0,
    }));

    res.json({ success: true, data });
  } catch (err) {
    console.error('Failed to load customers route:', err);
    res.status(500).json({ success: false, error: 'Failed to load customers', message: err.message });
  }
});

// GET /api/customers/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const customer = await prisma.customer.findUnique({
      where: { customer_id: id },
      include: { pocs: true, documents: true },
    });
    if (!customer) return res.status(404).json({ success: false, error: 'Customer not found' });

    // Defensive: ensure pocs/documents are arrays
    customer.pocs = customer.pocs || [];
    customer.documents = customer.documents || [];

    const [ordersAgg] = await Promise.all([
      prisma.salesInvoice.aggregate({
        where: { customer_id: id },
        _sum: { total_amount: true },
        _count: { _all: true },
      }),
    ]);

    const response = {
      ...customer,
      total_orders: ordersAgg._count._all || 0,
      lifetime_value: ordersAgg._sum.total_amount || 0,
    };

    res.json({ success: true, data: response });
  } catch (err) {
    console.error('Error fetching customer:', err); // <-- log for debugging
    res.status(500).json({ success: false, error: 'Failed to load customer', message: err.message });
  }
});

// POST /api/customers
router.post('/', async (req, res) => {
  try {
    const {
      name,
      type,
      industry,
      status = 'ACTIVE',
      rating,
      credit_score,
      credit_limit,
      payment_terms,
      payment_method,
      email,
      phone,
      website,
      primary_contact,
      address,
      city,
      state,
      pincode,
      country,
      gst_number,
      pan_number,
      registration_number,
      bank_name,
      account_number,
      ifsc_code,
      acquisition_source,
      assigned_sales_rep,
      notes,
      pocs = [],
      documents = [],
    } = req.body;

    const created = await prisma.customer.create({
      data: {
        name,
        type,
        industry,
        status,
        rating: rating ?? null,
        credit_score: credit_score ?? null,
        credit_limit: credit_limit ?? null,
        payment_terms,
        payment_method,
        email,
        phone,
        website,
        primary_contact,
        address,
        city,
        state,
        pincode,
        country,
        gst_number,
        pan_number,
        registration_number,
        bank_name,
        account_number,
        ifsc_code,
        acquisition_source,
        assigned_sales_rep,
        notes,
        pocs: { create: pocs },
        documents: { create: documents },
      },
      include: { pocs: true, documents: true },
    });

    res.status(201).json({ success: true, data: created });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to create customer', message: err.message });
  }
});

// PUT /api/customers/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const data = { ...req.body };
    // Remove fields that cannot be updated directly
    delete data.pocs;
    delete data.documents;
    delete data.customer_id; // Prevent updating primary key

    // Defensive: Only update scalar fields that exist in the model
    const allowedFields = [
      'name', 'type', 'industry', 'status', 'rating', 'credit_score', 'credit_limit',
      'payment_terms', 'payment_method', 'email', 'phone', 'website', 'primary_contact',
      'address', 'city', 'state', 'pincode', 'country', 'gst_number', 'pan_number',
      'registration_number', 'bank_name', 'account_number', 'ifsc_code',
      'acquisition_source', 'assigned_sales_rep', 'notes'
    ];
    const updateData = {};
    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        // Sanitize number fields
        if (['rating', 'credit_score', 'credit_limit'].includes(field)) {
          const num = Number(data[field]);
          updateData[field] = isNaN(num) ? null : num;
        } else {
          updateData[field] = data[field];
        }
      }
    }

    // If nothing to update, return error
    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ success: false, error: 'No valid fields to update' });
    }

    const updated = await prisma.customer.update({
      where: { customer_id: id },
      data: updateData
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    console.error('Error updating customer:', err); // <-- Enhanced logging
    console.error('Update data attempted:', updateData); // <-- Log attempted data
    res.status(500).json({ success: false, error: 'Failed to update customer', message: err.message });
  }
});

// DELETE /api/customers/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.customer.delete({ where: { customer_id: id } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to delete customer', message: err.message });
  }
});

export default router;

// Upload or replace a customer document (stores base64 content in DB)
router.post('/:id/documents', upload.single('file'), async (req, res) => {
  try {
    const { id } = req.params;
    const { doc_type } = req.body;
    const file = req.file;
    if (!file) return res.status(400).json({ success: false, error: 'File is required' });
    const base64 = file.buffer.toString('base64');
    const dataUrl = `data:${file.mimetype};base64,${base64}`;
    const doc = await prisma.customerDocument.create({
      data: {
        customer_id: id,
        doc_type: doc_type || 'OTHER',
        file_name: file.originalname,
        mime_type: file.mimetype,
        file_url: dataUrl,
      },
    });
    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to upload document', message: err.message });
  }
});

// List documents
router.get('/:id/documents', async (req, res) => {
  try {
    const { id } = req.params;
    const docs = await prisma.customerDocument.findMany({ where: { customer_id: id } });
    res.json({ success: true, data: docs });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to load documents', message: err.message });
  }
});




