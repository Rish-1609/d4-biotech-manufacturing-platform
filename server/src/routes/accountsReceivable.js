import express from 'express';
import pkg from '@prisma/client';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// ========== SALES INVOICES ==========

// GET all sales invoices with filtering
router.get('/invoices', async (req, res) => {
  try {
    const { status, payment_status, customer_id, search, page = 1, limit = 10 } = req.query;
    
    const where = {};
    if (status) where.status = status;
    if (payment_status) where.payment_status = payment_status;
    if (customer_id) where.customer_id = customer_id;
    if (search) {
      where.OR = [
        { invoice_number: { contains: search } },
        { customer_name: { contains: search } },
      ];
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const invoices = await prisma.SalesInvoice.findMany({
      where,
      skip,
      take: parseInt(limit),
      orderBy: { invoice_date: 'desc' },
    });
    
    const total = await prisma.SalesInvoice.count({ where });
    
    res.json({
      success: true,
      data: invoices,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching invoices:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET single invoice
router.get('/invoices/:id', async (req, res) => {
  try {
    const invoice = await prisma.SalesInvoice.findUnique({
      where: { sales_invoice_id: req.params.id },
      include: { ar_payments: true },
    });
    
    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found' });
    }
    
    res.json({ success: true, data: invoice });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST create invoice
router.post('/invoices', async (req, res) => {
  try {
    const {
      invoice_number, invoice_date, due_date, customer_id, customer_name,
      customer_email, customer_phone, invoice_amount, tax_amount, discount_amount,
      total_amount, description, notes, terms_and_conditions, created_by,
    } = req.body;
    
    const invoice = await prisma.SalesInvoice.create({
      data: {
        sales_invoice_id: `SI-${Date.now()}`,
        invoice_number,
        invoice_date: new Date(invoice_date),
        due_date: new Date(due_date),
        customer_id,
        customer_name,
        customer_email,
        customer_phone,
        invoice_amount: parseFloat(invoice_amount),
        tax_amount: parseFloat(tax_amount) || 0,
        discount_amount: parseFloat(discount_amount) || 0,
        total_amount: parseFloat(total_amount),
        amount_due: parseFloat(total_amount),
        status: 'DRAFT',
        payment_status: 'UNPAID',
        description,
        notes,
        terms_and_conditions,
        created_by,
      },
    });
    
    res.json({ success: true, data: invoice, message: 'Invoice created successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT update invoice
router.put('/invoices/:id', async (req, res) => {
  try {
    const { status, payment_status, ...updateData } = req.body;
    
    const invoice = await prisma.SalesInvoice.update({
      where: { sales_invoice_id: req.params.id },
      data: {
        ...updateData,
        ...(status && { status }),
        ...(payment_status && { payment_status }),
      },
    });
    
    res.json({ success: true, data: invoice, message: 'Invoice updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE invoice
router.delete('/invoices/:id', async (req, res) => {
  try {
    await prisma.SalesInvoice.delete({
      where: { sales_invoice_id: req.params.id },
    });
    
    res.json({ success: true, message: 'Invoice deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ========== AR PAYMENTS ==========

// GET all AR payments
router.get('/payments', async (req, res) => {
  try {
    const { sales_invoice_id, payment_method, page = 1, limit = 10 } = req.query;
    
    const where = {};
    if (sales_invoice_id) where.sales_invoice_id = sales_invoice_id;
    if (payment_method) where.payment_method = payment_method;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const payments = await prisma.ARPayment.findMany({
      where,
      skip,
      take: parseInt(limit),
      orderBy: { payment_date: 'desc' },
      include: { sales_invoice: true },
    });
    
    const total = await prisma.ARPayment.count({ where });
    
    res.json({
      success: true,
      data: payments,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST create AR payment
router.post('/payments', async (req, res) => {
  try {
    const {
      sales_invoice_id, payment_number, payment_date, payment_method,
      payment_amount, currency = 'INR', reference_number, description, notes, created_by,
    } = req.body;
    
    // Update invoice payment tracking
    const invoice = await prisma.SalesInvoice.findUnique({
      where: { sales_invoice_id },
    });
    
    const newAmountPaid = (invoice.amount_paid || 0) + parseFloat(payment_amount);
    const newAmountDue = invoice.total_amount - newAmountPaid;
    const newPaymentStatus = newAmountPaid >= invoice.total_amount ? 'PAID' : 'PARTIALLY_PAID';
    
    // Create payment
    const payment = await prisma.ARPayment.create({
      data: {
        ar_payment_id: `ARP-${Date.now()}`,
        sales_invoice_id,
        payment_number,
        payment_date: new Date(payment_date),
        payment_method,
        payment_amount: parseFloat(payment_amount),
        currency,
        reference_number,
        description,
        notes,
        status: 'COMPLETED',
        created_by,
      },
    });
    
    // Update invoice
    await prisma.SalesInvoice.update({
      where: { sales_invoice_id },
      data: {
        amount_paid: newAmountPaid,
        amount_due: Math.max(0, newAmountDue),
        payment_status: newPaymentStatus,
        ...(newPaymentStatus === 'PAID' && { paid_date: new Date() }),
      },
    });
    
    res.json({ success: true, data: payment, message: 'Payment recorded successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ========== AR AGING REPORT ==========

// GET AR aging report
router.get('/aging-report', async (req, res) => {
  try {
    const { customer_id } = req.query;
    
    const where = { payment_status: { not: 'PAID' } };
    if (customer_id) where.customer_id = customer_id;
    
    const invoices = await prisma.SalesInvoice.findMany({ where });
    
    const now = new Date();
    const agingData = {};
    
    invoices.forEach(invoice => {
      const daysOverdue = Math.floor((now - invoice.due_date) / (1000 * 60 * 60 * 24));
      const key = invoice.customer_id || 'UNKNOWN';
      
      if (!agingData[key]) {
        agingData[key] = {
          customer_id: key,
          customer_name: invoice.customer_name,
          current: 0,
          thirty_to_sixty: 0,
          sixty_to_ninety: 0,
          over_ninety: 0,
          total_outstanding: 0,
          total_invoices: 0,
        };
      }
      
      const amountDue = invoice.amount_due || 0;
      agingData[key].total_outstanding += amountDue;
      agingData[key].total_invoices += 1;
      
      if (daysOverdue < 0) {
        agingData[key].current += amountDue;
      } else if (daysOverdue <= 60) {
        agingData[key].thirty_to_sixty += amountDue;
      } else if (daysOverdue <= 90) {
        agingData[key].sixty_to_ninety += amountDue;
      } else {
        agingData[key].over_ninety += amountDue;
      }
    });
    
    // Save to database
    await Promise.all(
      Object.values(agingData).map(report =>
        prisma.ARAgingReport.upsert({
          where: { ar_aging_id: `${report.customer_id}-${new Date().toDateString()}` },
          create: {
            ar_aging_id: `${report.customer_id}-${new Date().toDateString()}`,
            ...report,
          },
          update: report,
        }).catch(() => null)
      )
    );
    
    res.json({ success: true, data: Object.values(agingData) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET AR summary/dashboard
router.get('/summary', async (req, res) => {
  try {
    const invoices = await prisma.SalesInvoice.findMany();
    
    const totalInvoices = invoices.length;
    const totalAmount = invoices.reduce((sum, inv) => sum + inv.total_amount, 0);
    const paidAmount = invoices.reduce((sum, inv) => sum + inv.amount_paid, 0);
    const outstandingAmount = totalAmount - paidAmount;
    
    const now = new Date();
    const overdue = invoices.filter(inv => {
      if (inv.payment_status === 'PAID') return false;
      return inv.due_date < now;
    });
    const overdueAmount = overdue.reduce((sum, inv) => sum + inv.amount_due, 0);
    
    res.json({
      success: true,
      data: {
        totalInvoices,
        totalAmount,
        paidAmount,
        outstandingAmount,
        overdueInvoices: overdue.length,
        overdueAmount,
        collectionRate: totalAmount > 0 ? ((paidAmount / totalAmount) * 100).toFixed(2) : 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;

