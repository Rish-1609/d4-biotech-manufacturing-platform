import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Build row status per requirements
function computeAPStatus(po, invoices) {
  const hasInvoices = invoices && invoices.length > 0;
  const totalInvoiced = invoices.reduce((s, inv) => s + (inv.total_amount || 0), 0);
  const poAmount = po.total_amount || 0;

  // Overdue if any invoice due_date passed and not paid OR RFQ delivery due passed and no stock delivered
  const now = new Date();
  const anyOverdueInvoice = invoices.some(inv => inv.due_date && inv.payment_status !== 'PAID' && inv.due_date < now);
  if (anyOverdueInvoice) return 'OVERDUE';

  if (!hasInvoices) return 'WAITING_ON_INVOICE_AND_STOCK';
  if (totalInvoiced >= poAmount && invoices.every(i => i.payment_status === 'PAID')) return 'COMPLETE';
  return 'PARTIALLY_FILLED';
}

// GET /api/payables/summary - metrics for header cards
router.get('/summary', authenticateToken, async (req, res) => {
  try {
    const invoices = await prisma.invoice.findMany();
    const pending = invoices.filter(i => i.payment_status === 'PENDING');
    const approved = invoices.filter(i => i.payment_status === 'APPROVED');
    const overdue = invoices.filter(i => i.due_date && i.due_date < new Date() && i.payment_status !== 'PAID');

    res.json({
      success: true,
      data: {
        pendingAmount: pending.reduce((s, i) => s + (i.total_amount || 0), 0),
        approvedAmount: approved.reduce((s, i) => s + (i.total_amount || 0), 0),
        overdueAmount: overdue.reduce((s, i) => s + (i.total_amount || 0), 0),
        totalInvoices: invoices.length,
      }
    });
  } catch (e) {
    console.error('AP summary error', e);
    res.status(500).json({ success: false, message: 'Failed to fetch summary' });
  }
});

// GET /api/payables/analytics - basic AP analytics with optional filters
router.get('/analytics', authenticateToken, async (req, res) => {
  try {
    const { fromDate, toDate, supplier } = req.query;
    const where = {};
    if (fromDate || toDate) {
      where.invoice_date = {};
      if (fromDate) where.invoice_date.gte = new Date(String(fromDate));
      if (toDate) where.invoice_date.lte = new Date(String(toDate));
    }
    if (supplier) {
      // Filter by supplier through relation
      const invoices = await prisma.invoice.findMany({
        where,
        include: { purchaseOrder: true }
      });
      const filtered = invoices.filter(i => i.purchaseOrder?.supplier_id === supplier);
      // Only totals, no trends
      return res.json({ success: true, data: buildAnalyticsTotals(filtered) });
    }
    const invoices = await prisma.invoice.findMany({ where });
    res.json({ success: true, data: buildAnalyticsTotals(invoices) });
  } catch (e) {
    console.error('AP analytics error', e);
    res.status(500).json({ success: false, message: 'Failed to fetch analytics' });
  }
});

// Only return totals, no trends
function buildAnalyticsTotals(invoices) {
  const now = new Date();
  const totals = { pending: 0, approved: 0, overdue: 0, paid: 0 };
  invoices.forEach(i => {
    if (i.payment_status === 'PAID') totals.paid += i.total_amount || 0;
    else if (i.payment_status === 'APPROVED') totals.approved += i.total_amount || 0;
    else if (i.due_date && i.due_date < now) totals.overdue += i.total_amount || 0;
    else totals.pending += i.total_amount || 0;
  });
  return { totals };
}

// GET /api/payables - table data with filters
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { status, supplier, material, search } = req.query;

    // Fetch POs with supplier and RFQ for due dates; join invoices
    const pos = await prisma.purchaseOrder.findMany({
      include: { supplier: true, rfq: true, invoices: true }
    });

    let rows = pos.map(po => {
      const materials = (() => {
        try {
          const items = JSON.parse(po.items || '[]');
          return items.map(it => it.raw_material_name || it.raw_material_id);
        } catch { return []; }
      })();

      const apStatus = computeAPStatus(po, po.invoices || []);
      const invoiceNumbers = (po.invoices || []).map(i => i.invoice_number);
      const invoiceAmount = (po.invoices || []).reduce((s, i) => s + (i.total_amount || 0), 0);
      const dueDate = po.rfq?.expected_delivery_date || po.delivery_date || null;

      return {
        po_number: po.po_number,
        po_id: po.po_id,
        invoice_numbers: invoiceNumbers,
        invoices: (po.invoices || []).map(i => ({
          invoice_id: i.invoice_id,
          invoice_number: i.invoice_number,
          total_amount: i.total_amount,
          payment_status: i.payment_status,
          due_date: i.due_date
        })),
        supplier: po.supplier?.supplier_name || 'Unknown',
        supplier_id: po.supplier_id,
        materials,
        po_amount: po.total_amount || 0,
        invoice_amount: invoiceAmount,
        status: apStatus,
        due_date: dueDate,
        notes: (po.invoices || []).find(i => i.notes)?.notes || null,
      };
    });

    // Filters
    if (supplier) rows = rows.filter(r => r.supplier_id === supplier);
    if (material) rows = rows.filter(r => r.materials.some(m => m?.toLowerCase().includes(String(material).toLowerCase())));
    if (status) rows = rows.filter(r => r.status === status);
    if (search) {
      const s = String(search).toLowerCase();
      rows = rows.filter(r => r.po_number.toLowerCase().includes(s) || r.invoice_numbers.join(',').toLowerCase().includes(s) || r.supplier.toLowerCase().includes(s));
    }

    res.json({ success: true, data: rows });
  } catch (e) {
    console.error('AP list error', e);
    res.status(500).json({ success: false, message: 'Failed to fetch payables' });
  }
});

// POST /api/payables/invoice/:invoiceId/approve
router.post('/invoice/:invoiceId/approve', authenticateToken, async (req, res) => {
  try {
    const { invoiceId } = req.params;
    const { approved_by, notes } = req.body || {};
    const inv = await prisma.invoice.update({
      where: { invoice_id: invoiceId },
      data: { payment_status: 'APPROVED', approved_by: approved_by || 'system', approved_at: new Date(), notes }
    });
    res.json({ success: true, data: inv });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed to approve invoice' });
  }
});

// PATCH /api/payables/invoice/:invoiceId - update invoice fields (notes, due_date)
router.patch('/invoice/:invoiceId', authenticateToken, async (req, res) => {
  try {
    const { invoiceId } = req.params;
    const { notes, due_date } = req.body || {};
    const inv = await prisma.invoice.update({
      where: { invoice_id: invoiceId },
      data: {
        notes: notes !== undefined ? notes : undefined,
        due_date: due_date ? new Date(due_date) : undefined,
      }
    });
    res.json({ success: true, data: inv });
  } catch (e) {
    console.error('AP update invoice error', e);
    res.status(500).json({ success: false, message: 'Failed to update invoice' });
  }
});

// POST /api/payables/invoice/:invoiceId/pay - create payment entry (Razorpay or others)
router.post('/invoice/:invoiceId/pay', authenticateToken, async (req, res) => {
  try {
    const { invoiceId } = req.params;
    const { method = 'RAZORPAY', amount, reference, metadata } = req.body || {};

    const invoice = await prisma.invoice.findUnique({ where: { invoice_id: invoiceId }, include: { purchaseOrder: true } });
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });

    const payment = await prisma.payment.create({
      data: {
        invoice_id: invoice.invoice_id,
        po_id: invoice.po_id,
        supplier_id: invoice.purchaseOrder?.supplier_id || null,
        method,
        amount: amount ?? invoice.total_amount,
        status: method === 'BANK_TRANSFER' || method === 'CHECK' ? 'PENDING_MANUAL' : 'CREATED',
        reference: reference || null,
        metadata: metadata ? JSON.stringify(metadata) : null,
      }
    });

    res.status(201).json({ success: true, data: payment });
  } catch (e) {
    console.error('AP pay error', e);
    res.status(500).json({ success: false, message: 'Failed to initialize payment' });
  }
});

// POST /api/payables/payment/:paymentId/confirm - confirm payment success
router.post('/payment/:paymentId/confirm', authenticateToken, async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { reference } = req.body || {};
    const payment = await prisma.payment.update({ where: { payment_id: paymentId }, data: { status: 'SUCCESS', reference: reference || undefined } });

    // Mark invoice as paid
    await prisma.invoice.update({ where: { invoice_id: payment.invoice_id }, data: { payment_status: 'PAID', paid_at: new Date(), payment_reference: payment.reference } });
    res.json({ success: true, data: payment });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed to confirm payment' });
  }
});

export default router;



