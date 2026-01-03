# Finance Module - Developer Quick Reference

## 🚀 Quick Start

### Starting the Application
```bash
# Terminal 1 - Backend
cd server
npm run dev

# Terminal 2 - Frontend
cd client
npm run dev
```

### Accessing Finance Pages
- **Financial Setup:** http://localhost:3001/dashboard/financials/setup
- **Transactions:** http://localhost:3001/dashboard/financials/transactions
- **Manufacturing Finance:** http://localhost:3001/dashboard/financials/manufacturing
- **GL Reporting:** http://localhost:3001/dashboard/financials/reporting

---

## 📁 File Locations

### Frontend
```
client/src/pages/financials/
├── FinancialSetup.tsx           # 6 tabs, CRUD operations, modals
├── FinancialTransactions.tsx    # Journal entries & GL
├── ManufacturingFinance.tsx     # BOM & batch costing
└── GLReporting.tsx              # Trial balance & income statement

client/src/services/financeService.ts  # API service layer (12 modules)
client/src/App.tsx                     # Routes configuration
client/src/components/layout/Sidebar.tsx  # Navigation menu
```

### Backend
```
server/src/routes/finance.js     # 40+ API endpoints
server/prisma/schema.prisma      # Database models
server/seedFinance.js            # Seed data script
```

---

## 🔌 API Endpoints

### Chart of Accounts
```
GET    /api/finance/chart-of-accounts
POST   /api/finance/chart-of-accounts
PUT    /api/finance/chart-of-accounts/:id
DELETE /api/finance/chart-of-accounts/:id
```

### Cost Centers
```
GET    /api/finance/cost-centers
POST   /api/finance/cost-centers
PUT    /api/finance/cost-centers/:id
DELETE /api/finance/cost-centers/:id
```

### Profit Centers
```
GET    /api/finance/profit-centers
POST   /api/finance/profit-centers
PUT    /api/finance/profit-centers/:id
DELETE /api/finance/profit-centers/:id
```

### Tax Codes
```
GET    /api/finance/tax-codes
POST   /api/finance/tax-codes
PUT    /api/finance/tax-codes/:id
DELETE /api/finance/tax-codes/:id
```

### Payment Terms
```
GET    /api/finance/payment-terms
POST   /api/finance/payment-terms
PUT    /api/finance/payment-terms/:id
DELETE /api/finance/payment-terms/:id
```

### Fiscal Calendar
```
GET    /api/finance/fiscal-calendars
POST   /api/finance/fiscal-calendars
GET    /api/finance/fiscal-periods
```

### BOM Costing
```
GET    /api/finance/bom-costing
POST   /api/finance/bom-costing
PUT    /api/finance/bom-costing/:id
```

### Batch Costing
```
GET    /api/finance/batch-costing
POST   /api/finance/batch-costing
PUT    /api/finance/batch-costing/:id
```

### Journal Entries
```
GET    /api/finance/journal-entries
POST   /api/finance/journal-entries
PUT    /api/finance/journal-entries/:id
POST   /api/finance/journal-entries/:id/post
```

### General Ledger
```
GET    /api/finance/general-ledger
POST   /api/finance/general-ledger
```

### Reports
```
GET    /api/finance/trial-balance
GET    /api/finance/financial-statements
POST   /api/finance/financial-statements/income-statement
```

---

## 💾 Database Models

### ChartOfAccount
```typescript
{
  account_id: string (PK)
  account_code: string (unique)
  account_name: string
  account_type: 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense'
  category: string
  normal_balance: 'Debit' | 'Credit'
  status: 'Active' | 'Inactive'
  created_at: datetime
  updated_at: datetime
}
```

### CostCenter
```typescript
{
  cost_center_id: string (PK)
  code: string (unique)
  name: string
  type: string
  manager_name: string
  budget_amount: decimal
  currency: string
  status: 'Active' | 'Inactive'
  created_at: datetime
  updated_at: datetime
}
```

### ProfitCenter
```typescript
{
  profit_center_id: string (PK)
  code: string (unique)
  name: string
  type: string
  manager_name: string
  revenue_target: decimal
  currency: string
  status: 'Active' | 'Inactive'
  created_at: datetime
  updated_at: datetime
}
```

### TaxCode
```typescript
{
  tax_code_id: string (PK)
  code: string (unique)
  name: string
  rate: decimal
  type: 'gst' | 'sales_tax' | 'vat' | 'exempt'
  status: 'Active' | 'Inactive'
  created_at: datetime
  updated_at: datetime
}
```

### PaymentTerm
```typescript
{
  payment_term_id: string (PK)
  code: string (unique)
  name: string
  due_days: integer
  discount_days: integer
  discount_percent: decimal
  status: 'Active' | 'Inactive'
  created_at: datetime
  updated_at: datetime
}
```

### FiscalCalendar & FiscalPeriod
```typescript
FiscalCalendar {
  fiscal_calendar_id: string (PK)
  name: string (unique)
  fiscal_year: string
  start_date: date
  end_date: date
  status: 'Active' | 'Inactive'
  periods: FiscalPeriod[] // relationship
}

FiscalPeriod {
  period_id: string (PK)
  fiscal_calendar_id: string (FK)
  period_number: integer
  period_name: string
  start_date: date
  end_date: date
  status: 'open' | 'closed' | 'locked'
}
```

### BillOfMaterialCost
```typescript
{
  bom_cost_id: string (PK)
  bom_code: string (unique)
  product_name: string
  material_cost: decimal
  labor_cost: decimal
  overhead_cost: decimal
  total_cost: decimal (auto-calculated)
  status: 'Active' | 'Inactive'
  created_at: datetime
  updated_at: datetime
}
```

### ProductionBatchCost
```typescript
{
  batch_cost_id: string (PK)
  batch_number: string (unique)
  product_name: string
  planned_qty: decimal
  actual_qty: decimal
  standard_cost: decimal
  actual_cost: decimal
  variance: decimal (auto-calculated)
  status: 'Active' | 'Inactive'
  created_at: datetime
  updated_at: datetime
}
```

### JournalEntry
```typescript
{
  journal_entry_id: string (PK)
  entry_number: string (unique)
  entry_date: date
  period: string
  description: string
  total_debit: decimal
  total_credit: decimal
  status: 'draft' | 'posted'
  created_by: string
  posted_by: string
  posted_at: datetime
  created_at: datetime
  updated_at: datetime
}
```

### GeneralLedger
```typescript
{
  gl_id: string (PK)
  account_code: string
  account_name: string
  debit_amount: decimal
  credit_amount: decimal
  reference: string
  description: string
  transaction_date: date
  posting_date: date
  created_at: datetime
}
```

### FinancialStatement
```typescript
{
  statement_id: string (PK)
  statement_type: 'income_statement' | 'balance_sheet' | 'cash_flow'
  fiscal_period: string
  revenue: decimal
  cogs: decimal
  gross_profit: decimal
  operating_expenses: decimal
  operating_profit: decimal
  net_profit: decimal
  status: 'draft' | 'published'
  created_at: datetime
  updated_at: datetime
}
```

---

## 🛠️ Service Usage Examples

### Chart of Accounts Service
```typescript
import { chartOfAccountsService } from '../../services/financeService';

// Get all accounts
const response = await chartOfAccountsService.getAll();
console.log(response.data); // Array of accounts

// Create new account
await chartOfAccountsService.create({
  account_code: '1100',
  account_name: 'Accounts Receivable',
  account_type: 'Asset',
  category: 'Current Asset',
  normal_balance: 'Debit',
  status: 'Active'
});

// Update account
await chartOfAccountsService.update('accountId', {
  account_name: 'Updated Name'
});

// Delete account
await chartOfAccountsService.delete('accountId');
```

### Cost Centers Service
```typescript
import { costCentersService } from '../../services/financeService';

// Get all cost centers
const response = await costCentersService.getAll();

// Create new cost center
await costCentersService.create({
  code: 'CC001',
  name: 'Plant Operations',
  type: 'Manufacturing',
  manager_name: 'John Doe',
  budget_amount: 5000000,
  status: 'Active'
});

// Update
await costCentersService.update('id', { budget_amount: 5500000 });

// Delete
await costCentersService.delete('id');
```

### General Ledger Service
```typescript
import { generalLedgerService } from '../../services/financeService';

// Get GL entries
const response = await generalLedgerService.getAll();

// Post entry to GL
await generalLedgerService.post({
  account_code: '1000',
  account_name: 'Cash',
  debit_amount: 1000,
  credit_amount: 0,
  reference: 'JE-001',
  description: 'Cash received'
});
```

### Financial Statements Service
```typescript
import { financialStatementsService } from '../../services/financeService';

// Get trial balance
const trialBalance = await financialStatementsService.getTrialBalance();

// Generate income statement
const incomeStatement = await financialStatementsService
  .generateIncomeStatement('2024-12');
```

---

## 🎨 Component Usage

### Modal Form Example
```typescript
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';

const [showModal, setShowModal] = useState(false);

<Modal open={showModal} onClose={() => setShowModal(false)} title="Add Account">
  <div className="space-y-4">
    <input placeholder="Account Code" />
    <input placeholder="Account Name" />
    <div className="flex justify-end gap-2 pt-4">
      <Button onClick={() => setShowModal(false)} variant="outline">Cancel</Button>
      <Button onClick={handleSave}>Save</Button>
    </div>
  </div>
</Modal>
```

### Badge for Status
```typescript
import Badge from '../../components/ui/Badge';

<Badge variant={status === 'Active' ? 'default' : 'secondary'}>
  {status}
</Badge>
```

### Input Field
```typescript
import Input from '../../components/ui/Input';

<Input
  placeholder="Enter value"
  value={value}
  onChange={(e) => setValue(e.target.value)}
/>
```

### Select Dropdown
```typescript
import Select from '../../components/ui/Select';

<Select value={type} onChange={(e) => setType(e.target.value)}>
  <option value="">Select Type</option>
  <option value="Asset">Asset</option>
  <option value="Liability">Liability</option>
</Select>
```

---

## 🐛 Common Debugging

### Check API Connectivity
```javascript
// In browser console
fetch('http://localhost:5000/api/finance/chart-of-accounts')
  .then(r => r.json())
  .then(data => console.log(data))
  .catch(e => console.error(e));
```

### View Redux State (if used)
```javascript
// Check console logs
console.log('Loading:', loading);
console.log('Data:', accounts);
console.log('Error:', error);
```

### Database Query Testing
```bash
# SSH into MySQL
mysql -u root -p d4manufacturing

# Check tables
SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = 'd4manufacturing';

# Check accounts
SELECT * FROM ChartOfAccount;
```

---

## 📊 Testing Scenarios

### Create New Chart of Account
1. Go to Financial Setup → Chart of Accounts tab
2. Click "Add New" button
3. Fill form:
   - Account Code: 7000
   - Account Name: Other Expenses
   - Account Type: Expense
   - Category: Other
   - Normal Balance: Debit
4. Click Save
5. Verify in table

### Create Cost Center
1. Go to Financial Setup → Cost Centers tab
2. Click "Add New" button
3. Fill form with details
4. Verify budget amount displays with commas

### View Trial Balance
1. Go to GL Reporting
2. Click "Trial Balance" tab
3. Verify accounts display with debit/credit columns
4. Check totals are balanced

### Generate Income Statement
1. Go to GL Reporting
2. Click "Income Statement" tab
3. Select fiscal period
4. View generated statement with calculations

---

## 📈 Performance Tips

1. **Reduce API Calls:** Cache data where possible
2. **Lazy Load:** Use code splitting for heavy pages
3. **Optimize Tables:** Add pagination for 1000+ records
4. **Index Database:** Add indexes on frequently queried columns
5. **Batch Operations:** Group multiple operations into single transaction

---

## 🔒 Security Checklist

- [ ] All routes have ProtectedRoute wrapper
- [ ] API endpoints validate authentication token
- [ ] User input is sanitized on forms
- [ ] Delete operations require confirmation
- [ ] Error messages don't expose sensitive data
- [ ] CORS properly configured on backend
- [ ] Database connections use env variables

---

## 📱 Responsive Design

All pages are mobile-responsive using TailwindCSS:
- Tables scroll horizontally on mobile
- Modals scale to screen size
- Navigation collapses on small screens
- Touch-friendly button sizes (min 48px)

---

## 🚀 Deployment Checklist

- [ ] Environment variables configured (.env files)
- [ ] Database migrations run (`npx prisma migrate deploy`)
- [ ] Seed data applied (`node server/seedFinance.js`)
- [ ] Frontend built (`npm run build`)
- [ ] Backend running with proper error logging
- [ ] API endpoints tested (Postman or similar)
- [ ] Frontend deployed (Vercel, Netlify, etc.)
- [ ] SSL certificates installed (HTTPS)
- [ ] Backup strategy in place
- [ ] Monitoring and alerting configured

---

## 📞 Support Commands

```bash
# View server logs
npm run dev

# View build logs
npm run build

# Run database migrations
npx prisma migrate dev

# Check database connection
npx prisma db execute --stdin < query.sql

# Reseed database
node seedFinance.js

# Clear cache
npm cache clean --force

# Reinstall dependencies
npm install --force
```

---

**Last Updated:** December 16, 2025  
**Version:** 1.0
