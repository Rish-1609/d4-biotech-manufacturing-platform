# GL REPORTING - QUICK TESTING GUIDE

## 🎯 How to Test the GL Reporting Module

### Prerequisites
- Ensure server is running on port 5000
- Ensure client is running on port 3000
- You are logged in with valid JWT token
- Database has been seeded with GL Reporting data

---

## 🧪 Testing Steps

### 1. Navigate to GL Reporting
1. Open browser and go to `http://localhost:3000`
2. Login with your credentials
3. Navigate to: Dashboard → Financials → GL Reporting (or relevant menu)

### 2. Test GL Journals Tab
**Expected:** See a table with 15 journal entries

**Actions to test:**
- ✅ View all journals (default should show posted entries)
- ✅ Filter by Status (click: All, Draft, Posted, Reversed)
- ✅ Select a period from dropdown (DEC-2024 should have data)
- ✅ Click on a journal entry to view details
  - Modal should show: Entry #, Date, Description, Line items
  - Each line should show: Account Code, Account Name, Debit, Credit
- ✅ All debits should equal credits in details

**Sample Data:**
- JE-2024-12-001: Opening Cash Balance (₹10,00,000)
- JE-2024-12-003: Sales Revenue - Products (₹12,50,000)
- JE-2024-12-010: COGS (₹5,00,000)

---

### 3. Test Trial Balance Tab
**Expected:** See a table with 18 accounts and their balances

**Actions to test:**
- ✅ Total Debits should equal Total Credits (₹22,95,000)
- ✅ Trial balance should be BALANCED (indicated by color)
- ✅ Accounts should be sorted by Account Code
- ✅ Balance column shows net position for each account
- ✅ Color coding: Green (positive), Red (negative), Gray (zero)

**Key Accounts to Check:**
- 1000 - Cash: Balance ₹22,45,000 (Debit)
- 4000 - Sales Revenue: Balance ₹12,50,000 (Credit)
- 5000 - COGS: Balance ₹5,00,000 (Debit)
- 3300 - Retained Earnings: Balance ₹15,00,000 (Credit)

---

### 4. Test Income Statement Tab
**Expected:** See a formatted P&L statement

**Actions to test:**
- ✅ Select different periods from dropdown
- ✅ P&L shows all sections: Revenue, COGS, Gross Profit, Operating Expenses, Operating Profit, Net Profit
- ✅ Calculate figures:
  - Revenue: ₹15,00,000 (Sales + Service Revenue)
  - COGS: ₹7,00,000 (Raw Materials + Labor + Overhead)
  - Gross Profit: ₹8,00,000 (Revenue - COGS)
  - Operating Expenses: ₹4,55,000
  - Operating Profit: ₹3,45,000
  - Net Profit: ₹3,45,000
- ✅ Ratios section shows:
  - Gross Margin: 53.33%
  - Operating Margin: 23.00%
  - Net Margin: 23.00%
  - COGS %: 46.67%
- ✅ Color coding: Green for Profit, Red for Expenses

---

### 5. Test Period Close Tab
**Expected:** See period close status and controls

**Actions to test:**
- ✅ Select DEC-2024 (open period)
  - Status should show: OPEN
  - Should show checkmarks for: Trial Balance Verified ✓, Closing Entries Posted ✓, Statements Generated ✓
  - "Close Period" button should be available

- ✅ Click "Close Period" button
  - Button should become disabled briefly
  - Toast notification: "Period closed successfully"
  - Status should change to CLOSED
  - Button should now say "Reopen Period"

- ✅ Click "Reopen Period" button
  - Status should change back to OPEN
  - Button should change back to "Close Period"

- ✅ Select NOV-2024 (closed period)
  - Status should show: CLOSED
  - Closing timestamp should be displayed
  - "Reopen Period" button should be available

---

### 6. Test Export Functionality
**Actions to test:**
- ✅ Click "Export PDF" button (top right of header)
  - Toast notification: "Exported as PDF"
  - (Actual PDF generation implemented in future update)

- ✅ Click "Export Excel" button
  - Toast notification: "Exported as EXCEL"
  - (Actual Excel generation implemented in future update)

---

### 7. Test Data Integrity
**Expected:** Verify accounting principles are maintained

**Checks to perform:**
- ✅ Trial Balance: Total Debits = Total Credits
- ✅ Journal Entries: Each entry has Debit = Credit
- ✅ Period Close: Status changes correctly
- ✅ Income Statement: Revenue - COGS = Gross Profit (algebraically)

---

### 8. API Endpoint Testing (Advanced)

#### Test GL Journals Endpoint
```bash
curl -X GET "http://localhost:5000/api/finance/gl-journals?period=DEC-2024&limit=50&offset=0" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```
**Expected Response:** Array of 15 journal entries

#### Test Trial Balance Endpoint
```bash
curl -X GET "http://localhost:5000/api/finance/trial-balance?fiscal_period=DEC-2024" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```
**Expected Response:** Array of 18 accounts with balances

#### Test Income Statement Endpoint
```bash
curl -X POST "http://localhost:5000/api/finance/gl-financial-statements/income-statement" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"fiscal_period":"DEC-2024"}'
```
**Expected Response:** Income statement object with calculated figures

#### Test Period Close Endpoint
```bash
curl -X GET "http://localhost:5000/api/finance/period-close?fiscal_period=DEC-2024" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```
**Expected Response:** Period close record

---

## 📊 Test Data Summary

### Chart of Accounts
- Total: 77 accounts
- Assets: 20 accounts
- Liabilities: 12 accounts
- Equity: 7 accounts
- Revenue: 9 accounts
- COGS: 8 accounts
- Operating Expenses: 15 accounts
- Other Expenses: 7 accounts
- Tax: 2 accounts

### Sample Transactions (DEC-2024)
1. Opening Balances: Cash ₹10,00,000, Inventory ₹5,00,000
2. Sales Revenue: ₹12,50,000 (Products) + ₹2,50,000 (Services) = ₹15,00,000
3. COGS Breakdown:
   - Raw Materials: ₹3,50,000 (purchase) + ₹2,00,000 (usage) = ₹5,50,000
   - Direct Labor: ₹1,50,000
   - Manufacturing Overhead: ₹50,000
4. Operating Expenses: ₹4,55,000
   - Salaries: ₹2,00,000
   - Rent: ₹1,00,000
   - Utilities: ₹30,000
   - Marketing: ₹75,000
   - Professional Services: ₹50,000

### Financial Summary
- Revenue: ₹15,00,000
- COGS: ₹7,00,000
- Gross Profit: ₹8,00,000
- Operating Expenses: ₹4,55,000
- **Net Profit: ₹3,45,000**

---

## 🔍 Known Limitations

1. **Export Functions**: PDF and Excel export are stubs (show toast only)
   - Future: Implement using pdfkit and xlsx libraries

2. **Balance Sheet & Cash Flow**: Not yet implemented
   - Income Statement is fully implemented
   - Future: Add Balance Sheet and Cash Flow statements

3. **Batch Import**: Cannot import multiple entries at once
   - Current: Single entry creation via form
   - Future: CSV/Excel batch import

4. **Approval Workflows**: Not yet implemented
   - Current: Simple Draft/Posted/Reversed status
   - Future: Multi-level approval workflows

---

## ⚠️ Troubleshooting

### Issue: "No trial balance data available"
**Solution:** 
- Ensure DEC-2024 period is selected
- Run seed script: `node server/seedGLReporting.js`
- Refresh page (hard refresh: Ctrl+F5)

### Issue: Period Close button not working
**Solution:**
- Ensure you're logged in with valid JWT
- Check browser console for error messages
- Verify server is running on port 5000

### Issue: Income Statement shows zero values
**Solution:**
- Trial balance must be generated first
- Click on Income Statement tab
- Period should auto-calculate from trial balance
- If still zero, regenerate trial balance

### Issue: Debit/Credit not balanced in Trial Balance
**Solution:**
- This indicates data inconsistency
- Run seed script to reset: `node server/seedGLReporting.js`
- Check database for corrupt records

---

## ✅ Success Criteria

All of the following should be true:
- [x] GL Journals tab shows 15 entries
- [x] Trial Balance shows 18 accounts with ₹22,95,000 balanced
- [x] Income Statement shows Net Profit of ₹3,45,000
- [x] Period Close shows DEC-2024 as OPEN
- [x] Can close and reopen periods
- [x] All numbers are currency formatted
- [x] No console errors or warnings
- [x] All tabs load without delay
- [x] Export buttons show toast notifications
- [x] UI matches professional design

---

## 📝 Test Execution Checklist

- [ ] GL Journals tab displays correctly
- [ ] Trial Balance totals match
- [ ] Income Statement calculates correctly
- [ ] Period Close controls work
- [ ] Export buttons respond
- [ ] No errors in browser console
- [ ] No errors in server logs
- [ ] Database queries complete quickly
- [ ] UI is responsive and clean
- [ ] All features documented

---

**Testing Complete!** ✅

When all items are checked, the GL Reporting module is ready for production deployment.

