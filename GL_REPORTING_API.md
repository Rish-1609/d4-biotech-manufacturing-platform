# GL REPORTING API SPECIFICATION

## Base URL
```
http://localhost:5000/api/finance
```

## Authentication
All endpoints require JWT token in Authorization header:
```
Authorization: Bearer <JWT_TOKEN>
```

---

## 📋 ENDPOINTS DOCUMENTATION

### 1. GL JOURNALS ENDPOINTS

#### GET /gl-journals
List all journal entries with optional filtering and pagination.

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| status | string | No | Filter by status: 'draft', 'posted', 'reversed' |
| period | string | No | Filter by period: 'DEC-2024', 'NOV-2024', etc |
| startDate | string | No | Filter entries from date (ISO format) |
| endDate | string | No | Filter entries to date (ISO format) |
| limit | number | No | Results per page (default: 50) |
| offset | number | No | Pagination offset (default: 0) |

**Request:**
```bash
GET /gl-journals?period=DEC-2024&status=posted&limit=50&offset=0
```

**Response (200 OK):**
```json
{
  "total": 15,
  "count": 15,
  "offset": 0,
  "limit": 50,
  "data": [
    {
      "journal_entry_id": "cuid-value",
      "entry_number": "JE-2024-12-001",
      "entry_date": "2024-12-01T00:00:00.000Z",
      "period": "DEC-2024",
      "description": "Opening Balance - Cash in Bank",
      "total_debit": 1000000,
      "total_credit": 1000000,
      "status": "posted",
      "created_by": "system",
      "posted_by": "system",
      "posted_at": "2024-12-01T00:00:00.000Z",
      "created_at": "2024-12-18T10:30:00.000Z",
      "updated_at": "2024-12-18T10:30:00.000Z"
    }
  ]
}
```

**Error Response (400):**
```json
{
  "error": "Invalid query parameters"
}
```

---

#### GET /gl-journals/:id
Get a single journal entry with all line items.

**URL Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | string | Yes | Journal entry ID (CUID) |

**Request:**
```bash
GET /gl-journals/cuid-value
```

**Response (200 OK):**
```json
{
  "journal_entry_id": "cuid-value",
  "entry_number": "JE-2024-12-001",
  "entry_date": "2024-12-01T00:00:00.000Z",
  "period": "DEC-2024",
  "description": "Opening Balance - Cash in Bank",
  "total_debit": 1000000,
  "total_credit": 1000000,
  "status": "posted",
  "entry_details": [
    {
      "entry_detail_id": "cuid-value",
      "account_code": "1000",
      "account_name": "Cash - Bank Account",
      "debit_amount": 1000000,
      "credit_amount": 0,
      "line_number": 1,
      "description": "Cash"
    },
    {
      "entry_detail_id": "cuid-value",
      "account_code": "3300",
      "account_name": "Retained Earnings",
      "debit_amount": 0,
      "credit_amount": 1000000,
      "line_number": 2,
      "description": "Equity"
    }
  ]
}
```

**Error Response (404):**
```json
{
  "error": "Journal entry not found"
}
```

---

#### POST /gl-journals
Create a new journal entry with line items.

**Request Body:**
```json
{
  "entry_number": "JE-2024-12-016",
  "entry_date": "2024-12-20",
  "period": "DEC-2024",
  "description": "Monthly payroll accrual",
  "entry_details": [
    {
      "account_id": "cuid-value",
      "account_code": "6000",
      "account_name": "Salaries & Wages",
      "debit_amount": 100000,
      "credit_amount": 0,
      "description": "Monthly salaries"
    },
    {
      "account_id": "cuid-value",
      "account_code": "2200",
      "account_name": "Salaries Payable",
      "debit_amount": 0,
      "credit_amount": 100000,
      "description": "Payable"
    }
  ]
}
```

**Response (200 OK):**
```json
{
  "journal_entry_id": "cuid-new",
  "entry_number": "JE-2024-12-016",
  "entry_date": "2024-12-20T00:00:00.000Z",
  "period": "DEC-2024",
  "description": "Monthly payroll accrual",
  "total_debit": 100000,
  "total_credit": 100000,
  "status": "draft",
  "created_by": "user-id",
  "created_at": "2024-12-18T15:45:00.000Z",
  "entry_details": [...]
}
```

**Error Response (400):**
```json
{
  "error": "Entry number already exists"
}
```

---

#### POST /gl-journals/:id/post
Post (approve) a draft journal entry.

**URL Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | string | Yes | Journal entry ID |

**Request:**
```bash
POST /gl-journals/cuid-value/post
```

**Response (200 OK):**
```json
{
  "journal_entry_id": "cuid-value",
  "status": "posted",
  "posted_by": "user-id",
  "posted_at": "2024-12-18T15:50:00.000Z"
}
```

**Error Response (400):**
```json
{
  "error": "Journal entry is not balanced",
  "debit": 100000,
  "credit": 99999.99
}
```

---

### 2. TRIAL BALANCE ENDPOINTS

#### GET /trial-balance
Get trial balance for a specific fiscal period.

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| fiscal_period | string | Yes | Period code: 'DEC-2024', 'NOV-2024', etc |

**Request:**
```bash
GET /trial-balance?fiscal_period=DEC-2024
```

**Response (200 OK):**
```json
[
  {
    "trial_balance_id": "cuid-value",
    "fiscal_period": "DEC-2024",
    "account_id": "cuid-value",
    "account_code": "1000",
    "account_name": "Cash - Bank Account",
    "account_type": "Asset",
    "normal_balance": "Debit",
    "debit_amount": 2245000,
    "credit_amount": 0,
    "balance": 2245000,
    "generated_at": "2024-12-18T10:30:00.000Z"
  },
  {
    "trial_balance_id": "cuid-value",
    "fiscal_period": "DEC-2024",
    "account_id": "cuid-value",
    "account_code": "4000",
    "account_name": "Sales Revenue - Products",
    "account_type": "Revenue",
    "normal_balance": "Credit",
    "debit_amount": 0,
    "credit_amount": 1250000,
    "balance": 1250000,
    "generated_at": "2024-12-18T10:30:00.000Z"
  }
]
```

**Response (200 OK - Empty):**
```json
[]
```

**Error Response (400):**
```json
{
  "error": "fiscal_period query parameter is required"
}
```

---

### 3. FINANCIAL STATEMENTS ENDPOINTS

#### POST /gl-financial-statements/income-statement
Generate an income statement for a fiscal period.

**Request Body:**
```json
{
  "fiscal_period": "DEC-2024"
}
```

**Response (200 OK):**
```json
{
  "statement_id": "DEC-2024_income_statement",
  "statement_type": "income_statement",
  "fiscal_period": "DEC-2024",
  "revenue": 1500000,
  "cogs": 700000,
  "gross_profit": 800000,
  "operating_expenses": 455000,
  "operating_profit": 345000,
  "net_profit": 345000,
  "status": "generated",
  "generated_at": "2024-12-18T15:50:00.000Z"
}
```

---

#### GET /gl-financial-statements
Get all financial statements with optional filtering.

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| fiscal_period | string | No | Filter by period |
| statement_type | string | No | Filter by type: 'income_statement', 'balance_sheet', 'cash_flow' |

**Request:**
```bash
GET /gl-financial-statements?fiscal_period=DEC-2024&statement_type=income_statement
```

**Response (200 OK):**
```json
[
  {
    "statement_id": "DEC-2024_income_statement",
    "statement_type": "income_statement",
    "fiscal_period": "DEC-2024",
    "revenue": 1500000,
    "cogs": 700000,
    "gross_profit": 800000,
    "operating_expenses": 455000,
    "operating_profit": 345000,
    "net_profit": 345000,
    "status": "generated"
  }
]
```

---

### 4. PERIOD CLOSE ENDPOINTS

#### GET /period-close
Get period close records.

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| fiscal_period | string | No | Filter by specific period |

**Request:**
```bash
GET /period-close?fiscal_period=DEC-2024
```

**Response (200 OK):**
```json
[
  {
    "period_close_id": "cuid-value",
    "fiscal_period": "DEC-2024",
    "period_start_date": "2024-12-01T00:00:00.000Z",
    "period_end_date": "2024-12-31T23:59:59.000Z",
    "status": "open",
    "trial_balance_verified": false,
    "closing_entries_posted": false,
    "financial_statements_generated": false,
    "closed_by": null,
    "closed_at": null,
    "reopened_by": null,
    "reopened_at": null,
    "notes": null
  }
]
```

---

#### POST /period-close/:fiscal_period/close
Close a fiscal period.

**URL Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| fiscal_period | string | Yes | Period code: 'DEC-2024' |

**Request:**
```bash
POST /period-close/DEC-2024/close
```

**Response (200 OK):**
```json
{
  "period_close_id": "cuid-value",
  "fiscal_period": "DEC-2024",
  "status": "closed",
  "trial_balance_verified": true,
  "closing_entries_posted": true,
  "financial_statements_generated": true,
  "closed_by": "user-id",
  "closed_at": "2024-12-18T16:00:00.000Z"
}
```

**Error Response (400):**
```json
{
  "error": "Period is already closed"
}
```

---

#### POST /period-close/:fiscal_period/reopen
Reopen a closed fiscal period.

**URL Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| fiscal_period | string | Yes | Period code: 'DEC-2024' |

**Request:**
```bash
POST /period-close/DEC-2024/reopen
```

**Response (200 OK):**
```json
{
  "period_close_id": "cuid-value",
  "fiscal_period": "DEC-2024",
  "status": "open",
  "trial_balance_verified": false,
  "closing_entries_posted": false,
  "financial_statements_generated": false,
  "reopened_by": "user-id",
  "reopened_at": "2024-12-18T16:05:00.000Z"
}
```

---

## 📊 Error Codes

| Code | Description |
|------|-------------|
| 200 | Success |
| 400 | Bad Request - Invalid parameters or data |
| 401 | Unauthorized - Missing or invalid JWT token |
| 404 | Not Found - Resource doesn't exist |
| 500 | Internal Server Error - Database or server error |

---

## 🔐 Security Notes

1. All endpoints require JWT authentication
2. User context available via `req.user.id`
3. No SQL injection due to Prisma ORM
4. Input validation on all endpoints
5. Error messages don't expose database details

---

## 💾 Database Transactions

- Journal entry creation: Atomic - either all details created or none
- Trial balance: Recalculated on demand from journal entries
- Period close: Status change with audit trail

---

## ⏱️ Performance Notes

- Trial balance calculation: ~100-200ms for 1000+ entries
- Journal listing with pagination: ~50-100ms
- Income statement generation: ~50-100ms
- Database indexes on: account_code, fiscal_period, status

---

## 📝 Field Validations

### Journal Entry
- `entry_number`: Must be unique, alphanumeric
- `entry_date`: Valid ISO date format
- `period`: Format 'MMM-YYYY' (e.g., 'DEC-2024')
- `total_debit`: Must equal `total_credit`
- `status`: One of: 'draft', 'posted', 'reversed'

### GL Entry Detail
- `debit_amount` and `credit_amount`: Both cannot be > 0
- `line_number`: Positive integer
- `account_code`: Must exist in ChartOfAccount

### Period Close
- `fiscal_period`: Must be unique
- `status`: One of: 'open', 'in_progress', 'closed', 'locked'

---

## 🔄 Data Consistency Rules

1. **Debit = Credit**: Every journal entry must balance
2. **Account Uniqueness**: Each account code appears once per period in trial balance
3. **Period Isolation**: Data segregated by fiscal_period
4. **Status Workflow**: draft → posted (cannot reverse back to draft)

---

## 📖 Rate Limiting

No rate limiting currently implemented. For production deployment, recommend:
- 100 requests per minute per user
- 1000 requests per minute per server

---

## 🚀 Example Integration

### Creating and Posting a Journal Entry
```javascript
// 1. Create entry
const entry = await fetch('/api/finance/gl-journals', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    entry_number: 'JE-2024-12-100',
    entry_date: '2024-12-20',
    period: 'DEC-2024',
    description: 'Test entry',
    entry_details: [
      { account_code: '1000', debit_amount: 50000, credit_amount: 0 },
      { account_code: '2000', debit_amount: 0, credit_amount: 50000 }
    ]
  })
});

// 2. Post entry
const posted = await fetch('/api/finance/gl-journals/' + entry.journal_entry_id + '/post', {
  method: 'POST',
  headers: { 'Authorization': 'Bearer ' + token }
});

// 3. Get trial balance
const tb = await fetch('/api/finance/trial-balance?fiscal_period=DEC-2024', {
  headers: { 'Authorization': 'Bearer ' + token }
});
```

---

**API Specification Version:** 1.0  
**Last Updated:** December 18, 2024  
**Status:** Production Ready

