import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// ============ CHART OF ACCOUNTS ENDPOINTS ============

// Get all chart of accounts
router.get('/chart-of-accounts', authenticateToken, async (req, res) => {
  try {
    const { account_type, status } = req.query;
    const where = {};
    if (account_type) where.account_type = account_type;
    if (status) where.status = status;

    const accounts = await prisma.chartOfAccount.findMany({
      where,
      orderBy: { account_code: 'asc' },
    });
    res.json(accounts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create chart of account
router.post('/chart-of-accounts', authenticateToken, async (req, res) => {
  try {
    const { account_code, account_name, account_type, category, normal_balance, description } = req.body;

    const existing = await prisma.chartOfAccount.findUnique({
      where: { account_code },
    });

    if (existing) {
      return res.status(400).json({ error: 'Account code already exists' });
    }

    const account = await prisma.chartOfAccount.create({
      data: {
        account_code,
        account_name,
        account_type,
        category,
        normal_balance,
        description,
        status: 'Active',
      },
    });

    res.json(account);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update chart of account
router.put('/chart-of-accounts/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const account = await prisma.chartOfAccount.update({
      where: { account_id: id },
      data: req.body,
    });
    res.json(account);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete chart of account
router.delete('/chart-of-accounts/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.chartOfAccount.delete({
      where: { account_id: id },
    });
    res.json({ message: 'Account deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ COST CENTERS ENDPOINTS ============

// Get all cost centers
router.get('/cost-centers', authenticateToken, async (req, res) => {
  try {
    const { type, status } = req.query;
    const where = {};
    if (type) where.type = type;
    if (status) where.status = status;

    const centers = await prisma.costCenter.findMany({
      where,
      orderBy: { code: 'asc' },
    });
    res.json(centers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create cost center
router.post('/cost-centers', authenticateToken, async (req, res) => {
  try {
    const { code, name, type, manager_name, budget_amount } = req.body;

    const existing = await prisma.costCenter.findUnique({ where: { code } });
    if (existing) {
      return res.status(400).json({ error: 'Cost center code already exists' });
    }

    const center = await prisma.costCenter.create({
      data: {
        code,
        name,
        type,
        manager_name,
        budget_amount: parseFloat(budget_amount) || 0,
        status: 'Active',
      },
    });

    res.json(center);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update cost center
router.put('/cost-centers/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const center = await prisma.costCenter.update({
      where: { cost_center_id: id },
      data: req.body,
    });
    res.json(center);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete cost center
router.delete('/cost-centers/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.costCenter.delete({
      where: { cost_center_id: id },
    });
    res.json({ message: 'Cost center deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ PROFIT CENTERS ENDPOINTS ============

// Get all profit centers
router.get('/profit-centers', authenticateToken, async (req, res) => {
  try {
    const { type, status } = req.query;
    const where = {};
    if (type) where.type = type;
    if (status) where.status = status;

    const centers = await prisma.profitCenter.findMany({
      where,
      orderBy: { code: 'asc' },
    });
    res.json(centers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create profit center
router.post('/profit-centers', authenticateToken, async (req, res) => {
  try {
    const { code, name, type, manager_name, revenue_target } = req.body;

    const existing = await prisma.profitCenter.findUnique({ where: { code } });
    if (existing) {
      return res.status(400).json({ error: 'Profit center code already exists' });
    }

    const center = await prisma.profitCenter.create({
      data: {
        code,
        name,
        type,
        manager_name,
        revenue_target: parseFloat(revenue_target) || 0,
        status: 'Active',
      },
    });

    res.json(center);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update profit center
router.put('/profit-centers/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const center = await prisma.profitCenter.update({
      where: { profit_center_id: id },
      data: req.body,
    });
    res.json(center);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete profit center
router.delete('/profit-centers/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.profitCenter.delete({
      where: { profit_center_id: id },
    });
    res.json({ message: 'Profit center deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ TAX CODES ENDPOINTS ============

// Get all tax codes
router.get('/tax-codes', authenticateToken, async (req, res) => {
  try {
    const { type, status } = req.query;
    const where = {};
    if (type) where.type = type;
    if (status) where.status = status;

    const codes = await prisma.taxCode.findMany({
      where,
      orderBy: { code: 'asc' },
    });
    res.json(codes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create tax code
router.post('/tax-codes', authenticateToken, async (req, res) => {
  try {
    const { code, name, rate, type } = req.body;

    const existing = await prisma.taxCode.findUnique({ where: { code } });
    if (existing) {
      return res.status(400).json({ error: 'Tax code already exists' });
    }

    const taxCode = await prisma.taxCode.create({
      data: {
        code,
        name,
        rate: parseFloat(rate),
        type,
        status: 'Active',
      },
    });

    res.json(taxCode);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update tax code
router.put('/tax-codes/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const taxCode = await prisma.taxCode.update({
      where: { tax_code_id: id },
      data: req.body,
    });
    res.json(taxCode);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete tax code
router.delete('/tax-codes/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.taxCode.delete({
      where: { tax_code_id: id },
    });
    res.json({ message: 'Tax code deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ PAYMENT TERMS ENDPOINTS ============

// Get all payment terms
router.get('/payment-terms', authenticateToken, async (req, res) => {
  try {
    const terms = await prisma.paymentTerm.findMany({
      orderBy: { code: 'asc' },
    });
    res.json(terms);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create payment term
router.post('/payment-terms', authenticateToken, async (req, res) => {
  try {
    const { code, name, due_days, discount_days, discount_percent } = req.body;

    const existing = await prisma.paymentTerm.findUnique({ where: { code } });
    if (existing) {
      return res.status(400).json({ error: 'Payment term code already exists' });
    }

    const term = await prisma.paymentTerm.create({
      data: {
        code,
        name,
        due_days: parseInt(due_days),
        discount_days: discount_days ? parseInt(discount_days) : null,
        discount_percent: discount_percent ? parseFloat(discount_percent) : 0,
        status: 'Active',
      },
    });

    res.json(term);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update payment term
router.put('/payment-terms/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const term = await prisma.paymentTerm.update({
      where: { payment_term_id: id },
      data: req.body,
    });
    res.json(term);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete payment term
router.delete('/payment-terms/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.paymentTerm.delete({
      where: { payment_term_id: id },
    });
    res.json({ message: 'Payment term deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ FISCAL CALENDAR ENDPOINTS ============

// Get all fiscal calendars
router.get('/fiscal-calendars', authenticateToken, async (req, res) => {
  try {
    const calendars = await prisma.fiscalCalendar.findMany({
      include: { periods: { orderBy: { period_number: 'asc' } } },
      orderBy: { fiscal_year: 'desc' },
    });
    res.json(calendars);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create fiscal calendar with periods
router.post('/fiscal-calendars', authenticateToken, async (req, res) => {
  try {
    const { name, fiscal_year, start_date, end_date, num_periods } = req.body;

    const calendar = await prisma.fiscalCalendar.create({
      data: {
        name,
        fiscal_year,
        start_date: new Date(start_date),
        end_date: new Date(end_date),
        status: 'Active',
      },
    });

    const startDate = new Date(start_date);
    const endDate = new Date(end_date);
    const msPerDay = 24 * 60 * 60 * 1000;
    const daysPerPeriod = Math.ceil(((endDate - startDate) / msPerDay) / num_periods);

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    for (let i = 0; i < num_periods; i++) {
      const pStart = new Date(startDate.getTime() + i * daysPerPeriod * msPerDay);
      const pEnd = new Date(Math.min(
        startDate.getTime() + (i + 1) * daysPerPeriod * msPerDay - msPerDay,
        endDate.getTime()
      ));

      const monthIdx = pStart.getMonth();
      const periodName = `${months[monthIdx]}-${pStart.getFullYear().toString().slice(-2)}`;

      await prisma.fiscalPeriod.create({
        data: {
          fiscal_calendar_id: calendar.fiscal_calendar_id,
          period_number: i + 1,
          period_name: periodName,
          start_date: pStart,
          end_date: pEnd,
          status: 'open',
        },
      });
    }

    const createdCalendar = await prisma.fiscalCalendar.findUnique({
      where: { fiscal_calendar_id: calendar.fiscal_calendar_id },
      include: { periods: { orderBy: { period_number: 'asc' } } },
    });

    res.json(createdCalendar);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get fiscal periods
router.get('/fiscal-periods', authenticateToken, async (req, res) => {
  try {
    const { fiscal_calendar_id, status } = req.query;
    const where = {};
    if (fiscal_calendar_id) where.fiscal_calendar_id = fiscal_calendar_id;
    if (status) where.status = status;

    const periods = await prisma.fiscalPeriod.findMany({
      where,
      orderBy: { period_number: 'asc' },
    });
    res.json(periods);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ BOM COSTING ENDPOINTS ============

// Get all BOM costs
router.get('/bom-costing', authenticateToken, async (req, res) => {
  try {
    const costs = await prisma.billOfMaterialCost.findMany({
      orderBy: { bom_code: 'asc' },
    });
    res.json(costs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create BOM cost
router.post('/bom-costing', authenticateToken, async (req, res) => {
  try {
    const { bom_code, product_name, material_cost, labor_cost, overhead_cost } = req.body;

    const existing = await prisma.billOfMaterialCost.findUnique({ where: { bom_code } });
    if (existing) {
      return res.status(400).json({ error: 'BOM code already exists' });
    }

    const total_cost = parseFloat(material_cost) + parseFloat(labor_cost) + parseFloat(overhead_cost);

    const bomCost = await prisma.billOfMaterialCost.create({
      data: {
        bom_code,
        product_name,
        material_cost: parseFloat(material_cost),
        labor_cost: parseFloat(labor_cost),
        overhead_cost: parseFloat(overhead_cost),
        total_cost,
        status: 'Active',
      },
    });

    res.json(bomCost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update BOM cost
router.put('/bom-costing/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { material_cost, labor_cost, overhead_cost } = req.body;

    const total_cost = (material_cost || 0) + (labor_cost || 0) + (overhead_cost || 0);

    const bomCost = await prisma.billOfMaterialCost.update({
      where: { bom_cost_id: id },
      data: {
        ...req.body,
        total_cost,
      },
    });
    res.json(bomCost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ BATCH COSTING ENDPOINTS ============

// Get all batch costs
router.get('/batch-costing', authenticateToken, async (req, res) => {
  try {
    const costs = await prisma.productionBatchCost.findMany({
      orderBy: { batch_number: 'asc' },
    });
    res.json(costs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create batch cost
router.post('/batch-costing', authenticateToken, async (req, res) => {
  try {
    const { batch_number, product_name, planned_qty, actual_qty, standard_cost, actual_cost } = req.body;

    const existing = await prisma.productionBatchCost.findUnique({ where: { batch_number } });
    if (existing) {
      return res.status(400).json({ error: 'Batch number already exists' });
    }

    const variance = parseFloat(actual_cost) - parseFloat(standard_cost);

    const batchCost = await prisma.productionBatchCost.create({
      data: {
        batch_number,
        product_name,
        planned_qty: parseInt(planned_qty),
        actual_qty: parseInt(actual_qty),
        standard_cost: parseFloat(standard_cost),
        actual_cost: parseFloat(actual_cost),
        variance,
        status: 'planned',
      },
    });

    res.json(batchCost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update batch cost
router.put('/batch-costing/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { standard_cost, actual_cost } = req.body;

    const variance = parseFloat(actual_cost) - parseFloat(standard_cost);

    const batchCost = await prisma.productionBatchCost.update({
      where: { batch_cost_id: id },
      data: {
        ...req.body,
        variance,
      },
    });
    res.json(batchCost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ JOURNAL ENTRIES ENDPOINTS ============

// Get all journal entries
router.get('/journal-entries', authenticateToken, async (req, res) => {
  try {
    const { status, period } = req.query;
    const where = {};
    if (status) where.status = status;
    if (period) where.period = period;

    const entries = await prisma.journalEntry.findMany({
      where,
      orderBy: { entry_date: 'desc' },
    });
    res.json(entries);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create journal entry
router.post('/journal-entries', authenticateToken, async (req, res) => {
  try {
    const { entry_number, entry_date, period, description, total_debit, total_credit, created_by } = req.body;

    const existing = await prisma.journalEntry.findUnique({ where: { entry_number } });
    if (existing) {
      return res.status(400).json({ error: 'Entry number already exists' });
    }

    if (parseFloat(total_debit) !== parseFloat(total_credit)) {
      return res.status(400).json({ error: 'Debit and credit amounts must be equal' });
    }

    const entry = await prisma.journalEntry.create({
      data: {
        entry_number,
        entry_date: new Date(entry_date),
        period,
        description,
        total_debit: parseFloat(total_debit),
        total_credit: parseFloat(total_credit),
        status: 'draft',
        created_by,
      },
    });

    res.json(entry);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Post journal entry
router.post('/journal-entries/:id/post', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { posted_by } = req.body;

    const entry = await prisma.journalEntry.update({
      where: { journal_entry_id: id },
      data: {
        status: 'posted',
        posted_by,
        posted_at: new Date(),
      },
    });

    res.json(entry);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ GENERAL LEDGER ENDPOINTS ============

// Get GL entries with filters
router.get('/general-ledger', authenticateToken, async (req, res) => {
  try {
    const { account_code, start_date, end_date } = req.query;
    const where = {};

    if (account_code) where.account_code = account_code;
    if (start_date && end_date) {
      where.transaction_date = {
        gte: new Date(start_date),
        lte: new Date(end_date),
      };
    }

    const entries = await prisma.generalLedger.findMany({
      where,
      orderBy: { transaction_date: 'desc' },
    });

    res.json(entries);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Post GL entry
router.post('/general-ledger', authenticateToken, async (req, res) => {
  try {
    const { account_code, account_name, debit_amount, credit_amount, reference, description, transaction_date } = req.body;

    const entry = await prisma.generalLedger.create({
      data: {
        account_code,
        account_name,
        debit_amount: parseFloat(debit_amount) || 0,
        credit_amount: parseFloat(credit_amount) || 0,
        reference,
        description,
        transaction_date: new Date(transaction_date),
        posting_date: new Date(),
      },
    });

    res.json(entry);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ FINANCIAL STATEMENTS ENDPOINTS ============

// Get trial balance
router.get('/trial-balance', authenticateToken, async (req, res) => {
  try {
    const glEntries = await prisma.generalLedger.findMany({
      orderBy: { account_code: 'asc' },
    });

    const accountMap = {};

    glEntries.forEach((entry) => {
      if (!accountMap[entry.account_code]) {
        accountMap[entry.account_code] = {
          account_code: entry.account_code,
          account_name: entry.account_name,
          debit_total: 0,
          credit_total: 0,
        };
      }
      accountMap[entry.account_code].debit_total += entry.debit_amount;
      accountMap[entry.account_code].credit_total += entry.credit_amount;
    });

    const trialBalance = Object.values(accountMap);
    res.json(trialBalance);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get financial statements
router.get('/financial-statements', authenticateToken, async (req, res) => {
  try {
    const { fiscal_period } = req.query;

    const statements = await prisma.financialStatement.findMany({
      where: fiscal_period ? { fiscal_period } : {},
      orderBy: { generated_at: 'desc' },
    });

    res.json(statements);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate income statement
router.post('/financial-statements/income-statement', authenticateToken, async (req, res) => {
  try {
    const { fiscal_period, start_date, end_date } = req.body;

    const glEntries = await prisma.generalLedger.findMany({
      where: {
        transaction_date: {
          gte: new Date(start_date),
          lte: new Date(end_date),
        },
      },
    });

    let revenue = 0;
    let cogs = 0;
    let expenses = 0;

    glEntries.forEach((entry) => {
      if (entry.account_code.startsWith('4')) revenue += entry.credit_amount - entry.debit_amount;
      if (entry.account_code.startsWith('5')) cogs += entry.debit_amount - entry.credit_amount;
      if (entry.account_code.startsWith('6')) expenses += entry.debit_amount - entry.credit_amount;
    });

    const gross_profit = revenue - cogs;
    const operating_profit = gross_profit - expenses;

    const statement = await prisma.financialStatement.create({
      data: {
        statement_type: 'income_statement',
        fiscal_period,
        revenue,
        cogs,
        gross_profit,
        operating_expenses: expenses,
        operating_profit,
        net_profit: operating_profit,
        status: 'draft',
      },
    });

    res.json(statement);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ VENDORS ENDPOINTS ============

// Get all vendors
router.get('/vendors', authenticateToken, async (req, res) => {
  try {
    const { status } = req.query;
    const where = status ? { status } : {};

    const vendors = await prisma.vendor.findMany({
      where,
      orderBy: { code: 'asc' },
    });
    res.json(vendors);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create vendor
router.post('/vendors', authenticateToken, async (req, res) => {
  try {
    const { code, name, email, phone, tax_id, credit_limit } = req.body;

    const existing = await prisma.vendor.findUnique({ where: { code } });
    if (existing) {
      return res.status(400).json({ error: 'Vendor code already exists' });
    }

    const vendor = await prisma.vendor.create({
      data: {
        code,
        name,
        email,
        phone,
        tax_id,
        credit_limit: parseFloat(credit_limit) || 0,
        status: 'Active',
      },
    });

    res.json(vendor);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update vendor
router.put('/vendors/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const vendor = await prisma.vendor.update({
      where: { vendor_id: id },
      data: req.body,
    });
    res.json(vendor);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ GL REPORTING ENDPOINTS ============

// Get all GL journals with optional filtering
router.get('/gl-journals', authenticateToken, async (req, res) => {
  try {
    const { status, period, startDate, endDate, limit = 50, offset = 0 } = req.query;
    const where = {};
    
    if (status) where.status = status;
    if (period) where.period = period;
    if (startDate || endDate) {
      where.entry_date = {};
      if (startDate) where.entry_date.gte = new Date(startDate);
      if (endDate) where.entry_date.lte = new Date(endDate);
    }

    const total = await prisma.journalEntry.count({ where });
    const journals = await prisma.journalEntry.findMany({
      where,
      include: {
        entry_details: true,
      },
      orderBy: { entry_date: 'desc' },
      take: parseInt(limit),
      skip: parseInt(offset),
    });

    res.json({
      total,
      count: journals.length,
      offset: parseInt(offset),
      limit: parseInt(limit),
      data: journals,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single journal entry with all details
router.get('/gl-journals/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const journal = await prisma.journalEntry.findUnique({
      where: { journal_entry_id: id },
      include: {
        entry_details: {
          orderBy: { line_number: 'asc' },
        },
      },
    });

    if (!journal) {
      return res.status(404).json({ error: 'Journal entry not found' });
    }

    res.json(journal);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new journal entry
router.post('/gl-journals', authenticateToken, async (req, res) => {
  try {
    const { entry_number, entry_date, period, description, entry_details } = req.body;

    // Check if entry_number already exists
    const existing = await prisma.journalEntry.findUnique({
      where: { entry_number },
    });

    if (existing) {
      return res.status(400).json({ error: 'Entry number already exists' });
    }

    // Calculate totals from entry details
    let total_debit = 0;
    let total_credit = 0;
    entry_details.forEach((detail) => {
      total_debit += detail.debit_amount || 0;
      total_credit += detail.credit_amount || 0;
    });

    // Create journal entry with details
    const journal = await prisma.journalEntry.create({
      data: {
        entry_number,
        entry_date: new Date(entry_date),
        period,
        description,
        total_debit,
        total_credit,
        status: 'draft',
        created_by: req.user?.id || 'system',
        entry_details: {
          createMany: {
            data: entry_details.map((detail, index) => ({
              account_id: detail.account_id,
              account_code: detail.account_code,
              account_name: detail.account_name,
              debit_amount: detail.debit_amount || 0,
              credit_amount: detail.credit_amount || 0,
              description: detail.description,
              line_number: index + 1,
            })),
          },
        },
      },
      include: {
        entry_details: true,
      },
    });

    res.json(journal);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Post (approve) journal entry
router.post('/gl-journals/:id/post', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const journal = await prisma.journalEntry.findUnique({
      where: { journal_entry_id: id },
      include: { entry_details: true },
    });

    if (!journal) {
      return res.status(404).json({ error: 'Journal entry not found' });
    }

    // Validate debit = credit
    if (Math.abs(journal.total_debit - journal.total_credit) > 0.01) {
      return res.status(400).json({
        error: 'Journal entry is not balanced',
        debit: journal.total_debit,
        credit: journal.total_credit,
      });
    }

    // Update status
    const postedJournal = await prisma.journalEntry.update({
      where: { journal_entry_id: id },
      data: {
        status: 'posted',
        posted_by: req.user?.id || 'system',
        posted_at: new Date(),
      },
      include: { entry_details: true },
    });

    res.json(postedJournal);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get trial balance for a period
router.get('/trial-balance', authenticateToken, async (req, res) => {
  try {
    const { fiscal_period } = req.query;

    if (!fiscal_period) {
      return res.status(400).json({ error: 'fiscal_period query parameter is required' });
    }

    // First try to get cached trial balance
    let trialBalance = await prisma.trialBalance.findMany({
      where: { fiscal_period },
      orderBy: { account_code: 'asc' },
    });

    if (trialBalance.length === 0) {
      // Calculate trial balance from journal entries
      const details = await prisma.journalEntryDetail.findMany({
        where: {
          journal_entry: {
            period: fiscal_period,
            status: 'posted',
          },
        },
        include: {
          journal_entry: true,
        },
      });

      const accountMap = {};
      const accounts = await prisma.chartOfAccount.findMany();
      const accountLookup = {};
      accounts.forEach((acc) => {
        accountLookup[acc.account_id] = acc;
      });

      // Get all accounts from chart
      accounts.forEach((account) => {
        if (!accountMap[account.account_id]) {
          accountMap[account.account_id] = {
            account_id: account.account_id,
            account_code: account.account_code,
            account_name: account.account_name,
            account_type: account.account_type,
            normal_balance: account.normal_balance,
            debit_amount: 0,
            credit_amount: 0,
          };
        }
      });

      // Add amounts from details
      details.forEach((detail) => {
        const key = detail.account_id;
        if (accountMap[key]) {
          accountMap[key].debit_amount += detail.debit_amount || 0;
          accountMap[key].credit_amount += detail.credit_amount || 0;
        }
      });

      // Create trial balance records
      trialBalance = await Promise.all(
        Object.values(accountMap).map((account) => {
          const balance =
            account.normal_balance === 'Debit'
              ? account.debit_amount - account.credit_amount
              : account.credit_amount - account.debit_amount;

          return prisma.trialBalance.create({
            data: {
              fiscal_period,
              account_id: account.account_id,
              account_code: account.account_code,
              account_name: account.account_name,
              account_type: account.account_type,
              normal_balance: account.normal_balance,
              debit_amount: account.debit_amount,
              credit_amount: account.credit_amount,
              balance,
            },
          });
        })
      );
    }

    res.json(trialBalance);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate income statement
router.post('/gl-financial-statements/income-statement', authenticateToken, async (req, res) => {
  try {
    const { fiscal_period } = req.body;

    // Get trial balance data
    const trialBalance = await prisma.trialBalance.findMany({
      where: { fiscal_period },
    });

    let revenue = 0;
    let cogs = 0;
    let gross_profit = 0;
    let operating_expenses = 0;
    let operating_profit = 0;
    let taxes = 0;
    let net_profit = 0;

    // Sum by account type/category
    trialBalance.forEach((item) => {
      const balance = item.balance;
      if (item.account_type === 'Revenue') {
        revenue += balance;
      } else if (item.account_code.startsWith('500') || item.account_code.startsWith('501')) {
        // COGS codes typically start with 500-501
        cogs += balance;
      } else if (item.account_type === 'Expense') {
        operating_expenses += balance;
      }
    });

    gross_profit = revenue - cogs;
    operating_profit = gross_profit - operating_expenses;
    net_profit = operating_profit - taxes;

    // Create or update financial statement
    const statement = await prisma.financialStatement.upsert({
      where: {
        statement_id: `${fiscal_period}_income_statement`,
      },
      update: {
        revenue,
        cogs,
        gross_profit,
        operating_expenses,
        operating_profit,
        net_profit,
      },
      create: {
        statement_id: `${fiscal_period}_income_statement`,
        statement_type: 'income_statement',
        fiscal_period,
        revenue,
        cogs,
        gross_profit,
        operating_expenses,
        operating_profit,
        net_profit,
        status: 'generated',
      },
    });

    res.json(statement);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get financial statements
router.get('/gl-financial-statements', authenticateToken, async (req, res) => {
  try {
    const { fiscal_period, statement_type } = req.query;
    const where = {};

    if (fiscal_period) where.fiscal_period = fiscal_period;
    if (statement_type) where.statement_type = statement_type;

    const statements = await prisma.financialStatement.findMany({
      where,
      orderBy: { fiscal_period: 'desc' },
    });

    res.json(statements);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get period close status
router.get('/period-close', authenticateToken, async (req, res) => {
  try {
    const { fiscal_period } = req.query;
    const where = fiscal_period ? { fiscal_period } : {};

    const periods = await prisma.periodClose.findMany({
      where,
      orderBy: { fiscal_period: 'desc' },
    });

    res.json(periods);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Close a fiscal period
router.post('/period-close/:fiscal_period/close', authenticateToken, async (req, res) => {
  try {
    const { fiscal_period } = req.params;

    // Check if period already closed
    const existing = await prisma.periodClose.findUnique({
      where: { fiscal_period },
    });

    if (existing && existing.status === 'closed') {
      return res.status(400).json({ error: 'Period is already closed' });
    }

    // Get period dates from fiscal calendar
    const today = new Date();

    const periodClose = await prisma.periodClose.upsert({
      where: { fiscal_period },
      update: {
        status: 'closed',
        trial_balance_verified: true,
        closing_entries_posted: true,
        financial_statements_generated: true,
        closed_by: req.user?.id || 'system',
        closed_at: new Date(),
      },
      create: {
        fiscal_period,
        period_start_date: new Date(today.getFullYear(), today.getMonth(), 1),
        period_end_date: new Date(today.getFullYear(), today.getMonth() + 1, 0),
        status: 'closed',
        trial_balance_verified: true,
        closing_entries_posted: true,
        financial_statements_generated: true,
        closed_by: req.user?.id || 'system',
        closed_at: new Date(),
      },
    });

    res.json(periodClose);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reopen a closed fiscal period
router.post('/period-close/:fiscal_period/reopen', authenticateToken, async (req, res) => {
  try {
    const { fiscal_period } = req.params;

    const periodClose = await prisma.periodClose.findUnique({
      where: { fiscal_period },
    });

    if (!periodClose) {
      return res.status(404).json({ error: 'Period close record not found' });
    }

    const updated = await prisma.periodClose.update({
      where: { fiscal_period },
      data: {
        status: 'open',
        trial_balance_verified: false,
        closing_entries_posted: false,
        financial_statements_generated: false,
        reopened_by: req.user?.id || 'system',
        reopened_at: new Date(),
      },
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

