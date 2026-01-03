import pkg from '@prisma/client';

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

async function seedChartOfAccounts() {
  console.log('🔍 Seeding Chart of Accounts...');

  const accounts = [
    // ASSETS (1000-1900)
    { code: '1000', name: 'Cash - Bank Account', type: 'Asset', category: 'Current Asset', balance: 'Debit' },
    { code: '1010', name: 'Cash - Petty Cash', type: 'Asset', category: 'Current Asset', balance: 'Debit' },
    { code: '1020', name: 'Short-term Investments', type: 'Asset', category: 'Current Asset', balance: 'Debit' },
    { code: '1100', name: 'Accounts Receivable', type: 'Asset', category: 'Current Asset', balance: 'Debit' },
    { code: '1110', name: 'Allowance for Doubtful Accounts', type: 'Asset', category: 'Current Asset', balance: 'Credit' },
    { code: '1200', name: 'Inventory - Raw Materials', type: 'Asset', category: 'Current Asset', balance: 'Debit' },
    { code: '1210', name: 'Inventory - Work in Process', type: 'Asset', category: 'Current Asset', balance: 'Debit' },
    { code: '1220', name: 'Inventory - Finished Goods', type: 'Asset', category: 'Current Asset', balance: 'Debit' },
    { code: '1300', name: 'Prepaid Expenses', type: 'Asset', category: 'Current Asset', balance: 'Debit' },
    { code: '1400', name: 'Office Equipment', type: 'Asset', category: 'Fixed Asset', balance: 'Debit' },
    { code: '1410', name: 'Accumulated Depreciation - Office Equipment', type: 'Asset', category: 'Fixed Asset', balance: 'Credit' },
    { code: '1420', name: 'Manufacturing Equipment', type: 'Asset', category: 'Fixed Asset', balance: 'Debit' },
    { code: '1430', name: 'Accumulated Depreciation - Manufacturing Equipment', type: 'Asset', category: 'Fixed Asset', balance: 'Credit' },
    { code: '1500', name: 'Land', type: 'Asset', category: 'Fixed Asset', balance: 'Debit' },
    { code: '1600', name: 'Building', type: 'Asset', category: 'Fixed Asset', balance: 'Debit' },
    { code: '1610', name: 'Accumulated Depreciation - Building', type: 'Asset', category: 'Fixed Asset', balance: 'Credit' },
    { code: '1700', name: 'Vehicles', type: 'Asset', category: 'Fixed Asset', balance: 'Debit' },
    { code: '1710', name: 'Accumulated Depreciation - Vehicles', type: 'Asset', category: 'Fixed Asset', balance: 'Credit' },
    { code: '1800', name: 'Goodwill', type: 'Asset', category: 'Intangible Asset', balance: 'Debit' },
    { code: '1900', name: 'Patents & Trademarks', type: 'Asset', category: 'Intangible Asset', balance: 'Debit' },

    // LIABILITIES (2000-2900)
    { code: '2000', name: 'Accounts Payable', type: 'Liability', category: 'Current Liability', balance: 'Credit' },
    { code: '2100', name: 'Short-term Debt', type: 'Liability', category: 'Current Liability', balance: 'Credit' },
    { code: '2110', name: 'Current Portion of Long-term Debt', type: 'Liability', category: 'Current Liability', balance: 'Credit' },
    { code: '2200', name: 'Salaries Payable', type: 'Liability', category: 'Current Liability', balance: 'Credit' },
    { code: '2210', name: 'Employee Withholdings Payable', type: 'Liability', category: 'Current Liability', balance: 'Credit' },
    { code: '2300', name: 'GST Payable', type: 'Liability', category: 'Current Liability', balance: 'Credit' },
    { code: '2310', name: 'GST Receivable', type: 'Liability', category: 'Current Liability', balance: 'Debit' },
    { code: '2400', name: 'Income Tax Payable', type: 'Liability', category: 'Current Liability', balance: 'Credit' },
    { code: '2500', name: 'Unearned Revenue', type: 'Liability', category: 'Current Liability', balance: 'Credit' },
    { code: '2600', name: 'Long-term Debt', type: 'Liability', category: 'Long-term Liability', balance: 'Credit' },
    { code: '2700', name: 'Bonds Payable', type: 'Liability', category: 'Long-term Liability', balance: 'Credit' },
    { code: '2800', name: 'Deferred Tax Liability', type: 'Liability', category: 'Long-term Liability', balance: 'Credit' },

    // EQUITY (3000-3900)
    { code: '3000', name: 'Common Stock', type: 'Equity', category: 'Shareholders Equity', balance: 'Credit' },
    { code: '3100', name: 'Preferred Stock', type: 'Equity', category: 'Shareholders Equity', balance: 'Credit' },
    { code: '3200', name: 'Additional Paid-in Capital', type: 'Equity', category: 'Shareholders Equity', balance: 'Credit' },
    { code: '3300', name: 'Retained Earnings', type: 'Equity', category: 'Shareholders Equity', balance: 'Credit' },
    { code: '3400', name: 'Treasury Stock', type: 'Equity', category: 'Shareholders Equity', balance: 'Debit' },
    { code: '3500', name: 'Dividends', type: 'Equity', category: 'Shareholders Equity', balance: 'Debit' },
    { code: '3600', name: 'Accumulated Other Comprehensive Income', type: 'Equity', category: 'Shareholders Equity', balance: 'Credit' },

    // REVENUE (4000-4900)
    { code: '4000', name: 'Sales Revenue - Products', type: 'Revenue', category: 'Operating Revenue', balance: 'Credit' },
    { code: '4010', name: 'Sales Revenue - Services', type: 'Revenue', category: 'Operating Revenue', balance: 'Credit' },
    { code: '4020', name: 'Contract Revenue', type: 'Revenue', category: 'Operating Revenue', balance: 'Credit' },
    { code: '4100', name: 'Sales Discount', type: 'Revenue', category: 'Operating Revenue', balance: 'Debit' },
    { code: '4200', name: 'Sales Returns & Allowances', type: 'Revenue', category: 'Operating Revenue', balance: 'Debit' },
    { code: '4300', name: 'Interest Income', type: 'Revenue', category: 'Other Income', balance: 'Credit' },
    { code: '4400', name: 'Dividend Income', type: 'Revenue', category: 'Other Income', balance: 'Credit' },
    { code: '4500', name: 'Gain on Sale of Assets', type: 'Revenue', category: 'Other Income', balance: 'Credit' },
    { code: '4600', name: 'Miscellaneous Income', type: 'Revenue', category: 'Other Income', balance: 'Credit' },

    // COST OF GOODS SOLD (5000-5900)
    { code: '5000', name: 'Cost of Raw Materials', type: 'Expense', category: 'COGS', balance: 'Debit' },
    { code: '5100', name: 'Direct Labor - Production', type: 'Expense', category: 'COGS', balance: 'Debit' },
    { code: '5200', name: 'Manufacturing Overhead - Utilities', type: 'Expense', category: 'COGS', balance: 'Debit' },
    { code: '5210', name: 'Manufacturing Overhead - Equipment Maintenance', type: 'Expense', category: 'COGS', balance: 'Debit' },
    { code: '5220', name: 'Manufacturing Overhead - Depreciation', type: 'Expense', category: 'COGS', balance: 'Debit' },
    { code: '5300', name: 'Cost of Goods Purchased - Wholesale', type: 'Expense', category: 'COGS', balance: 'Debit' },
    { code: '5400', name: 'Freight-in', type: 'Expense', category: 'COGS', balance: 'Debit' },
    { code: '5500', name: 'Purchase Discount', type: 'Expense', category: 'COGS', balance: 'Credit' },

    // OPERATING EXPENSES (6000-6900)
    { code: '6000', name: 'Salaries & Wages - Administration', type: 'Expense', category: 'Operating Expense', balance: 'Debit' },
    { code: '6010', name: 'Salaries & Wages - Sales', type: 'Expense', category: 'Operating Expense', balance: 'Debit' },
    { code: '6020', name: 'Employee Benefits', type: 'Expense', category: 'Operating Expense', balance: 'Debit' },
    { code: '6100', name: 'Rent - Administrative Office', type: 'Expense', category: 'Operating Expense', balance: 'Debit' },
    { code: '6110', name: 'Rent - Warehouse', type: 'Expense', category: 'Operating Expense', balance: 'Debit' },
    { code: '6200', name: 'Utilities', type: 'Expense', category: 'Operating Expense', balance: 'Debit' },
    { code: '6300', name: 'Office Supplies', type: 'Expense', category: 'Operating Expense', balance: 'Debit' },
    { code: '6400', name: 'Communication Expense', type: 'Expense', category: 'Operating Expense', balance: 'Debit' },
    { code: '6500', name: 'Travel & Transportation', type: 'Expense', category: 'Operating Expense', balance: 'Debit' },
    { code: '6600', name: 'Marketing & Advertising', type: 'Expense', category: 'Operating Expense', balance: 'Debit' },
    { code: '6700', name: 'Professional Services - Legal', type: 'Expense', category: 'Operating Expense', balance: 'Debit' },
    { code: '6710', name: 'Professional Services - Accounting', type: 'Expense', category: 'Operating Expense', balance: 'Debit' },
    { code: '6720', name: 'Professional Services - Consulting', type: 'Expense', category: 'Operating Expense', balance: 'Debit' },
    { code: '6800', name: 'Depreciation Expense', type: 'Expense', category: 'Operating Expense', balance: 'Debit' },
    { code: '6900', name: 'Amortization Expense', type: 'Expense', category: 'Operating Expense', balance: 'Debit' },

    // OTHER EXPENSES (7000-7900)
    { code: '7000', name: 'Interest Expense', type: 'Expense', category: 'Other Expense', balance: 'Debit' },
    { code: '7100', name: 'Loss on Sale of Assets', type: 'Expense', category: 'Other Expense', balance: 'Debit' },
    { code: '7200', name: 'Foreign Exchange Loss', type: 'Expense', category: 'Other Expense', balance: 'Debit' },
    { code: '7300', name: 'Insurance Expense', type: 'Expense', category: 'Other Expense', balance: 'Debit' },
    { code: '7400', name: 'Charitable Contributions', type: 'Expense', category: 'Other Expense', balance: 'Debit' },
    { code: '7500', name: 'Miscellaneous Expense', type: 'Expense', category: 'Other Expense', balance: 'Debit' },
    { code: '7600', name: 'Bad Debt Expense', type: 'Expense', category: 'Other Expense', balance: 'Debit' },

    // TAX ACCOUNTS (8000-8900)
    { code: '8000', name: 'Income Tax Expense', type: 'Expense', category: 'Tax', balance: 'Debit' },
    { code: '8100', name: 'Deferred Tax Expense', type: 'Expense', category: 'Tax', balance: 'Debit' },
  ];

  for (const account of accounts) {
    try {
      const existing = await prisma.chartOfAccount.findUnique({
        where: { account_code: account.code },
      });

      if (!existing) {
        await prisma.chartOfAccount.create({
          data: {
            account_code: account.code,
            account_name: account.name,
            account_type: account.type,
            category: account.category,
            normal_balance: account.balance,
            status: 'Active',
            description: `${account.category} - ${account.name}`,
          },
        });
        console.log(`✅ Created account: ${account.code} - ${account.name}`);
      }
    } catch (error) {
      console.error(`❌ Error creating account ${account.code}:`, error.message);
    }
  }

  console.log('✅ Chart of Accounts seeding completed!\n');
}

async function seedJournalEntries() {
  console.log('🔍 Seeding Journal Entries and Details...');

  // Get chart of accounts for reference
  const accounts = await prisma.chartOfAccount.findMany();
  const accountMap = {};
  accounts.forEach((acc) => {
    accountMap[acc.account_code] = acc;
  });

  // Define journal entries with details
  const journals = [
    // Entry 1: Opening Balance - Assets
    {
      entry_number: 'JE-2024-12-001',
      entry_date: new Date('2024-12-01'),
      period: 'DEC-2024',
      description: 'Opening Balance - Cash in Bank',
      details: [
        { code: '1000', debit: 1000000, credit: 0 },
        { code: '3300', debit: 0, credit: 1000000 },
      ],
    },
    // Entry 2: Opening Inventory
    {
      entry_number: 'JE-2024-12-002',
      entry_date: new Date('2024-12-01'),
      period: 'DEC-2024',
      description: 'Opening Balance - Raw Materials Inventory',
      details: [
        { code: '1200', debit: 500000, credit: 0 },
        { code: '3300', debit: 0, credit: 500000 },
      ],
    },
    // Entry 3: Sales Revenue
    {
      entry_number: 'JE-2024-12-003',
      entry_date: new Date('2024-12-05'),
      period: 'DEC-2024',
      description: 'Sales Revenue - Invoice #001',
      details: [
        { code: '1000', debit: 1250000, credit: 0 },
        { code: '4000', debit: 0, credit: 1250000 },
      ],
    },
    // Entry 4: Service Revenue
    {
      entry_number: 'JE-2024-12-004',
      entry_date: new Date('2024-12-05'),
      period: 'DEC-2024',
      description: 'Service Revenue - Consulting',
      details: [
        { code: '1000', debit: 250000, credit: 0 },
        { code: '4010', debit: 0, credit: 250000 },
      ],
    },
    // Entry 5: Raw Materials Purchase
    {
      entry_number: 'JE-2024-12-005',
      entry_date: new Date('2024-12-07'),
      period: 'DEC-2024',
      description: 'Purchase Raw Materials - Vendor #101',
      details: [
        { code: '1200', debit: 350000, credit: 0 },
        { code: '2000', debit: 0, credit: 350000 },
      ],
    },
    // Entry 6: Raw Materials used in production
    {
      entry_number: 'JE-2024-12-006',
      entry_date: new Date('2024-12-10'),
      period: 'DEC-2024',
      description: 'Raw Materials transferred to production',
      details: [
        { code: '1210', debit: 200000, credit: 0 },
        { code: '1200', debit: 0, credit: 200000 },
      ],
    },
    // Entry 7: Direct Labor
    {
      entry_number: 'JE-2024-12-007',
      entry_date: new Date('2024-12-15'),
      period: 'DEC-2024',
      description: 'Direct Labor Cost - Production',
      details: [
        { code: '5100', debit: 150000, credit: 0 },
        { code: '2200', debit: 0, credit: 150000 },
      ],
    },
    // Entry 8: Manufacturing Overhead
    {
      entry_number: 'JE-2024-12-008',
      entry_date: new Date('2024-12-15'),
      period: 'DEC-2024',
      description: 'Manufacturing Overhead - Utilities',
      details: [
        { code: '5200', debit: 50000, credit: 0 },
        { code: '1000', debit: 0, credit: 50000 },
      ],
    },
    // Entry 9: Finished Goods
    {
      entry_number: 'JE-2024-12-009',
      entry_date: new Date('2024-12-18'),
      period: 'DEC-2024',
      description: 'Finished Goods - Completed Production Batch #101',
      details: [
        { code: '1220', debit: 350000, credit: 0 },
        { code: '1210', debit: 0, credit: 350000 },
      ],
    },
    // Entry 10: Cost of Goods Sold
    {
      entry_number: 'JE-2024-12-010',
      entry_date: new Date('2024-12-20'),
      period: 'DEC-2024',
      description: 'Cost of Goods Sold - From Sales Revenue',
      details: [
        { code: '5000', debit: 500000, credit: 0 },
        { code: '1220', debit: 0, credit: 500000 },
      ],
    },
    // Entry 11: Salaries Expense
    {
      entry_number: 'JE-2024-12-011',
      entry_date: new Date('2024-12-25'),
      period: 'DEC-2024',
      description: 'Monthly Salaries - Administration',
      details: [
        { code: '6000', debit: 200000, credit: 0 },
        { code: '2200', debit: 0, credit: 200000 },
      ],
    },
    // Entry 12: Rent Expense
    {
      entry_number: 'JE-2024-12-012',
      entry_date: new Date('2024-12-01'),
      period: 'DEC-2024',
      description: 'Rent - Administrative Office',
      details: [
        { code: '6100', debit: 100000, credit: 0 },
        { code: '1000', debit: 0, credit: 100000 },
      ],
    },
    // Entry 13: Utilities Expense
    {
      entry_number: 'JE-2024-12-013',
      entry_date: new Date('2024-12-25'),
      period: 'DEC-2024',
      description: 'Utilities - Office',
      details: [
        { code: '6200', debit: 30000, credit: 0 },
        { code: '1000', debit: 0, credit: 30000 },
      ],
    },
    // Entry 14: Marketing Expense
    {
      entry_number: 'JE-2024-12-014',
      entry_date: new Date('2024-12-10'),
      period: 'DEC-2024',
      description: 'Marketing & Advertising Campaign',
      details: [
        { code: '6600', debit: 75000, credit: 0 },
        { code: '1000', debit: 0, credit: 75000 },
      ],
    },
    // Entry 15: Professional Services
    {
      entry_number: 'JE-2024-12-015',
      entry_date: new Date('2024-12-20'),
      period: 'DEC-2024',
      description: 'Accounting Services - Monthly Review',
      details: [
        { code: '6710', debit: 50000, credit: 0 },
        { code: '2000', debit: 0, credit: 50000 },
      ],
    },
  ];

  for (const journal of journals) {
    try {
      // Calculate totals
      let total_debit = 0;
      let total_credit = 0;

      journal.details.forEach((detail) => {
        total_debit += detail.debit;
        total_credit += detail.credit;
      });

      // Create journal entry
      const created = await prisma.journalEntry.create({
        data: {
          entry_number: journal.entry_number,
          entry_date: journal.entry_date,
          period: journal.period,
          description: journal.description,
          total_debit,
          total_credit,
          status: 'posted',
          posted_by: 'system',
          posted_at: journal.entry_date,
          created_by: 'system',
        },
      });

      // Create entry details
      for (let i = 0; i < journal.details.length; i++) {
        const detail = journal.details[i];
        const account = accountMap[detail.code];

        if (account) {
          await prisma.journalEntryDetail.create({
            data: {
              journal_entry_id: created.journal_entry_id,
              account_id: account.account_id,
              account_code: account.account_code,
              account_name: account.account_name,
              debit_amount: detail.debit,
              credit_amount: detail.credit,
              line_number: i + 1,
              description: detail.code === '1000' ? 'Cash' : detail.code.startsWith('4') ? 'Revenue' : 'Expense',
            },
          });
        }
      }

      console.log(`✅ Created journal entry: ${journal.entry_number}`);
    } catch (error) {
      console.error(`❌ Error creating journal entry ${journal.entry_number}:`, error.message);
    }
  }

  console.log('✅ Journal Entries seeding completed!\n');
}

async function seedTrialBalance() {
  console.log('🔍 Generating Trial Balance...');

  const fiscal_period = 'DEC-2024';

  try {
    // Get all journal entry details for the period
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

    // Get all accounts
    const accounts = await prisma.chartOfAccount.findMany();

    // Create trial balance entries
    for (const account of accounts) {
      const accountDetails = details.filter((d) => d.account_id === account.account_id);

      let debit_amount = 0;
      let credit_amount = 0;

      accountDetails.forEach((detail) => {
        debit_amount += detail.debit_amount || 0;
        credit_amount += detail.credit_amount || 0;
      });

      // Calculate balance based on normal balance
      const balance = account.normal_balance === 'Debit' ? debit_amount - credit_amount : credit_amount - debit_amount;

      // Only create if there are transactions
      if (debit_amount > 0 || credit_amount > 0) {
        // Check if already exists
        const existing = await prisma.trialBalance.findUnique({
          where: {
            fiscal_period_account_id: {
              fiscal_period,
              account_id: account.account_id,
            },
          },
        });

        if (!existing) {
          await prisma.trialBalance.create({
            data: {
              fiscal_period,
              account_id: account.account_id,
              account_code: account.account_code,
              account_name: account.account_name,
              account_type: account.account_type,
              normal_balance: account.normal_balance,
              debit_amount,
              credit_amount,
              balance,
            },
          });
          console.log(
            `✅ Created trial balance for: ${account.account_code} - ${account.account_name} (Balance: ₹${balance.toLocaleString('en-IN')})`
          );
        }
      }
    }

    console.log('✅ Trial Balance generated!\n');
  } catch (error) {
    console.error('❌ Error generating trial balance:', error.message);
  }
}

async function seedPeriodClose() {
  console.log('🔍 Creating Period Close Records...');

  const periods = [
    {
      fiscal_period: 'NOV-2024',
      start: new Date('2024-11-01'),
      end: new Date('2024-11-30'),
      status: 'closed',
    },
    {
      fiscal_period: 'DEC-2024',
      start: new Date('2024-12-01'),
      end: new Date('2024-12-31'),
      status: 'open',
    },
  ];

  for (const period of periods) {
    try {
      const existing = await prisma.periodClose.findUnique({
        where: { fiscal_period: period.fiscal_period },
      });

      if (!existing) {
        await prisma.periodClose.create({
          data: {
            fiscal_period: period.fiscal_period,
            period_start_date: period.start,
            period_end_date: period.end,
            status: period.status,
            trial_balance_verified: period.status === 'closed',
            closing_entries_posted: period.status === 'closed',
            financial_statements_generated: period.status === 'closed',
            closed_by: period.status === 'closed' ? 'system' : undefined,
            closed_at: period.status === 'closed' ? new Date() : undefined,
          },
        });
        console.log(`✅ Created period: ${period.fiscal_period} (${period.status})`);
      }
    } catch (error) {
      console.error(`❌ Error creating period ${period.fiscal_period}:`, error.message);
    }
  }

  console.log('✅ Period Close seeding completed!\n');
}

async function seedFinancialStatements() {
  console.log('🔍 Generating Financial Statements...');

  const fiscal_period = 'DEC-2024';

  try {
    // Get trial balance data
    const trialBalance = await prisma.trialBalance.findMany({
      where: { fiscal_period },
    });

    let revenue = 0;
    let cogs = 0;
    let gross_profit = 0;
    let operating_expenses = 0;
    let operating_profit = 0;
    let net_profit = 0;

    // Calculate financial statement figures
    trialBalance.forEach((item) => {
      if (item.account_type === 'Revenue') {
        revenue += item.balance;
      } else if (
        item.account_code.startsWith('500') ||
        item.account_code.startsWith('501') ||
        item.account_code.startsWith('5100') ||
        item.account_code.startsWith('5200') ||
        item.account_code.startsWith('5300')
      ) {
        // COGS
        cogs += item.balance;
      } else if (item.account_type === 'Expense' && !item.account_code.startsWith('7')) {
        // Operating Expenses (excluding other expenses)
        operating_expenses += item.balance;
      }
    });

    gross_profit = revenue - cogs;
    operating_profit = gross_profit - operating_expenses;
    net_profit = operating_profit;

    // Create Income Statement
    const incomeStatement = await prisma.financialStatement.create({
      data: {
        statement_type: 'income_statement',
        fiscal_period,
        revenue: Math.max(revenue, 0),
        cogs: Math.max(cogs, 0),
        gross_profit: Math.max(gross_profit, 0),
        operating_expenses: Math.max(operating_expenses, 0),
        operating_profit: Math.max(operating_profit, 0),
        net_profit: Math.max(net_profit, 0),
        status: 'generated',
      },
    });

    console.log('✅ Generated Income Statement:');
    console.log(`   Revenue: ₹${revenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`);
    console.log(`   COGS: ₹${cogs.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`);
    console.log(`   Gross Profit: ₹${gross_profit.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`);
    console.log(`   Operating Expenses: ₹${operating_expenses.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`);
    console.log(`   Operating Profit: ₹${operating_profit.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`);
    console.log(`   Net Profit: ₹${net_profit.toLocaleString('en-IN', { maximumFractionDigits: 2 })}\n`);
  } catch (error) {
    console.error('❌ Error generating financial statements:', error.message);
  }
}

async function main() {
  console.log('\n=== GL REPORTING SEEDING START ===\n');

  try {
    await seedChartOfAccounts();
    await seedJournalEntries();
    await seedTrialBalance();
    await seedPeriodClose();
    await seedFinancialStatements();

    console.log('=== GL REPORTING SEEDING COMPLETE ===\n');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
