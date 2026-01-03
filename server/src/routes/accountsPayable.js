import express from 'express';
import pkg from '@prisma/client';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// ========== PURCHASE BILLS ==========

// GET all purchase bills with filtering
router.get('/bills', async (req, res) => {
  try {
    const { status, payment_status, vendor_id, search, page = 1, limit = 10 } = req.query;
    
    const where = {};
    if (status) where.status = status;
    if (payment_status) where.payment_status = payment_status;
    if (vendor_id) where.vendor_id = vendor_id;
    if (search) {
      where.OR = [
        { bill_number: { contains: search } },
        { vendor_name: { contains: search } },
      ];
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const bills = await prisma.PurchaseBill.findMany({
      where,
      skip,
      take: parseInt(limit),
      orderBy: { bill_date: 'desc' },
    });
    
    const total = await prisma.PurchaseBill.count({ where });
    
    res.json({
      success: true,
      data: bills,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching bills:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET single bill
router.get('/bills/:id', async (req, res) => {
  try {
    const bill = await prisma.PurchaseBill.findUnique({
      where: { purchase_bill_id: req.params.id },
      include: { ap_payments: true },
    });
    
    if (!bill) {
      return res.status(404).json({ success: false, message: 'Bill not found' });
    }
    
    res.json({ success: true, data: bill });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST create bill
router.post('/bills', async (req, res) => {
  try {
    const {
      bill_number, bill_date, due_date, vendor_id, vendor_name,
      vendor_email, vendor_phone, bill_amount, tax_amount, discount_amount,
      total_amount, purchase_order_number, description, notes, created_by,
    } = req.body;
    
    const bill = await prisma.PurchaseBill.create({
      data: {
        purchase_bill_id: `PB-${Date.now()}`,
        bill_number,
        bill_date: new Date(bill_date),
        due_date: new Date(due_date),
        vendor_id,
        vendor_name,
        vendor_email,
        vendor_phone,
        bill_amount: parseFloat(bill_amount),
        tax_amount: parseFloat(tax_amount) || 0,
        discount_amount: parseFloat(discount_amount) || 0,
        total_amount: parseFloat(total_amount),
        amount_due: parseFloat(total_amount),
        purchase_order_number,
        status: 'DRAFT',
        payment_status: 'UNPAID',
        description,
        notes,
        created_by,
      },
    });
    
    res.json({ success: true, data: bill, message: 'Bill created successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT update bill
router.put('/bills/:id', async (req, res) => {
  try {
    const { status, payment_status, ...updateData } = req.body;
    
    const bill = await prisma.PurchaseBill.update({
      where: { purchase_bill_id: req.params.id },
      data: {
        ...updateData,
        ...(status && { status }),
        ...(payment_status && { payment_status }),
      },
    });
    
    res.json({ success: true, data: bill, message: 'Bill updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE bill
router.delete('/bills/:id', async (req, res) => {
  try {
    await prisma.PurchaseBill.delete({
      where: { purchase_bill_id: req.params.id },
    });
    
    res.json({ success: true, message: 'Bill deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ========== AP PAYMENTS ==========

// GET all AP payments
router.get('/payments', async (req, res) => {
  try {
    const { purchase_bill_id, payment_method, page = 1, limit = 10 } = req.query;
    
    const where = {};
    if (purchase_bill_id) where.purchase_bill_id = purchase_bill_id;
    if (payment_method) where.payment_method = payment_method;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const payments = await prisma.APPayment.findMany({
      where,
      skip,
      take: parseInt(limit),
      orderBy: { payment_date: 'desc' },
      include: { purchase_bill: true },
    });
    
    const total = await prisma.APPayment.count({ where });
    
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

// POST create AP payment
router.post('/payments', async (req, res) => {
  try {
    const {
      purchase_bill_id, payment_number, payment_date, payment_method,
      payment_amount, currency = 'INR', reference_number, description, notes, created_by,
    } = req.body;
    
    // Update bill payment tracking
    const bill = await prisma.PurchaseBill.findUnique({
      where: { purchase_bill_id },
    });
    
    const newAmountPaid = (bill.amount_paid || 0) + parseFloat(payment_amount);
    const newAmountDue = bill.total_amount - newAmountPaid;
    const newPaymentStatus = newAmountPaid >= bill.total_amount ? 'PAID' : 'PARTIALLY_PAID';
    
    // Create payment
    const payment = await prisma.APPayment.create({
      data: {
        ap_payment_id: `APP-${Date.now()}`,
        purchase_bill_id,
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
    
    // Update bill
    await prisma.PurchaseBill.update({
      where: { purchase_bill_id },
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

// ========== AP AGING REPORT ==========

// GET AP aging report
router.get('/aging-report', async (req, res) => {
  try {
    const { vendor_id } = req.query;
    
    const where = { payment_status: { not: 'PAID' } };
    if (vendor_id) where.vendor_id = vendor_id;
    
    const bills = await prisma.PurchaseBill.findMany({ where });
    
    const now = new Date();
    const agingData = {};
    
    bills.forEach(bill => {
      const daysOverdue = Math.floor((now - bill.due_date) / (1000 * 60 * 60 * 24));
      const key = bill.vendor_id || 'UNKNOWN';
      
      if (!agingData[key]) {
        agingData[key] = {
          vendor_id: key,
          vendor_name: bill.vendor_name,
          current: 0,
          thirty_to_sixty: 0,
          sixty_to_ninety: 0,
          over_ninety: 0,
          total_outstanding: 0,
          total_bills: 0,
        };
      }
      
      const amountDue = bill.amount_due || 0;
      agingData[key].total_outstanding += amountDue;
      agingData[key].total_bills += 1;
      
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
        prisma.APAgingReport.upsert({
          where: { ap_aging_id: `${report.vendor_id}-${new Date().toDateString()}` },
          create: {
            ap_aging_id: `${report.vendor_id}-${new Date().toDateString()}`,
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

// GET AP summary/dashboard
router.get('/summary', async (req, res) => {
  try {
    const bills = await prisma.PurchaseBill.findMany();
    
    const totalBills = bills.length;
    const totalAmount = bills.reduce((sum, bill) => sum + bill.total_amount, 0);
    const paidAmount = bills.reduce((sum, bill) => sum + bill.amount_paid, 0);
    const outstandingAmount = totalAmount - paidAmount;
    
    const now = new Date();
    const overdue = bills.filter(bill => {
      if (bill.payment_status === 'PAID') return false;
      return bill.due_date < now;
    });
    const overdueAmount = overdue.reduce((sum, bill) => sum + bill.amount_due, 0);
    
    res.json({
      success: true,
      data: {
        totalBills,
        totalAmount,
        paidAmount,
        outstandingAmount,
        overdueBills: overdue.length,
        overdueAmount,
        paymentRate: totalAmount > 0 ? ((paidAmount / totalAmount) * 100).toFixed(2) : 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;

