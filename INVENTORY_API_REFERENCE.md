# Inventory Management - Quick Start & API Reference

## 🚀 GETTING STARTED

### Access URLs
- **Dashboard**: http://localhost:3000/dashboard/inventory/dashboard
- **Item Master**: http://localhost:3000/dashboard/inventory/item-master
- **Stock Ledger**: http://localhost:3000/dashboard/inventory/stock-ledger
- **API Base**: http://localhost:5000/api/inventory

### Sample Login
```
Email: admin@d4manufacturing.com
Password: (as per your system)
```

---

## 📊 DASHBOARD OVERVIEW

The Inventory Dashboard displays:
- **Total Items**: 8 active inventory items
- **Active Batches**: 6 batches with tracking
- **Low Stock Items**: Count of items below reorder level
- **Pending Adjustments**: 3 adjustments awaiting approval
- **Recent Transactions**: Last 5 movements
- **System Alerts**: Low stock, expiry warnings, pending approvals

---

## 🛠️ API ENDPOINTS

### Item Master

#### Get Items (with pagination)
```
GET /api/inventory/items?category=Raw Materials&status=active&search=steel&skip=0&take=50
Authorization: Bearer {token}

Response:
{
  "items": [
    {
      "item_id": "cuid",
      "item_code": "RAW-001",
      "item_name": "Stainless Steel Sheets",
      "category": "Raw Materials",
      "unit_of_measure": "kg",
      "batch_enabled": true,
      "reorder_level": 500,
      "reorder_quantity": 2000,
      "unit_cost": 450.00,
      "status": "active"
    }
  ],
  "total": 8,
  "page": 1,
  "pages": 1
}
```

#### Create Item
```
POST /api/inventory/items
Authorization: Bearer {token}

Body:
{
  "item_code": "RAW-001",
  "item_name": "Stainless Steel Sheets",
  "category": "Raw Materials",
  "description": "Grade 304 Stainless Steel Sheets 2mm",
  "unit_of_measure": "kg",
  "batch_enabled": true,
  "reorder_level": 500,
  "reorder_quantity": 2000,
  "unit_cost": 450.00,
  "lead_time_days": 14
}
```

#### Get Single Item
```
GET /api/inventory/items/:item_id
Authorization: Bearer {token}

Response includes:
- Item details
- All batches for item
- Stock locations across warehouses
```

---

### Transactions

#### Get Transactions (Stock Ledger)
```
GET /api/inventory/transactions?item_id=xxx&transaction_type=IN&from_date=2025-01-01&to_date=2025-12-31&skip=0&take=20
Authorization: Bearer {token}

Query Parameters:
- item_id: Filter by specific item
- transaction_type: IN | OUT | TRANSFER | ADJUST
- from_date: Start date (YYYY-MM-DD)
- to_date: End date (YYYY-MM-DD)
- skip: Pagination offset
- take: Items per page (default 20)
```

#### Create IN Transaction
```
POST /api/inventory/transactions/in
Authorization: Bearer {token}

Body:
{
  "item_id": "item_id_here",
  "batch_id": "batch_id_here",
  "to_warehouse_id": "warehouse_id_here",
  "to_bin_id": "bin_id_here",
  "quantity": 2000,
  "unit_cost": 450.00,
  "reference_number": "PO-2025-001",
  "reference_type": "PO",
  "notes": "Received from supplier"
}
```

#### Create OUT Transaction
```
POST /api/inventory/transactions/out
Authorization: Bearer {token}

Body:
{
  "item_id": "item_id_here",
  "batch_id": "batch_id_here",
  "from_warehouse_id": "warehouse_id_here",
  "from_bin_id": "bin_id_here",
  "quantity": 500,
  "unit_cost": 450.00,
  "reference_number": "MO-2025-001",
  "reference_type": "MO",
  "notes": "Issued for manufacturing"
}
```

#### Create TRANSFER Transaction
```
POST /api/inventory/transactions/transfer
Authorization: Bearer {token}

Body:
{
  "item_id": "item_id_here",
  "batch_id": "batch_id_here",
  "from_warehouse_id": "warehouse_1_id",
  "to_warehouse_id": "warehouse_2_id",
  "from_bin_id": "bin_1_id",
  "to_bin_id": "bin_2_id",
  "quantity": 300,
  "unit_cost": 85.00,
  "notes": "Transfer to secondary warehouse"
}
```

---

### Adjustments

#### Get Adjustments
```
GET /api/inventory/adjustments?adjustment_type=PHYSICAL_COUNT&approval_status=pending&skip=0&take=50
Authorization: Bearer {token}

Query Parameters:
- item_id: Filter by item
- approval_status: pending | approved | rejected
- adjustment_type: PHYSICAL_COUNT | DAMAGE | EXPIRY | VARIANCE
```

#### Create Adjustment
```
POST /api/inventory/adjustments
Authorization: Bearer {token}

Body:
{
  "adjustment_type": "PHYSICAL_COUNT",
  "item_id": "item_id_here",
  "batch_id": "batch_id_here",
  "warehouse_id": "warehouse_id_here",
  "bin_id": "bin_id_here",
  "quantity_counted": 1980,
  "quantity_expected": 2000,
  "variance_reason": "Material loss",
  "notes": "Physical count completed"
}
```

#### Approve Adjustment
```
PUT /api/inventory/adjustments/:adjustment_id/approve
Authorization: Bearer {token}
```

#### Reject Adjustment
```
PUT /api/inventory/adjustments/:adjustment_id/reject
Authorization: Bearer {token}
```

---

### Warehouses & Bins

#### Get All Warehouses
```
GET /api/inventory/warehouses
Authorization: Bearer {token}

Response includes warehouses with their bins and stock locations
```

#### Create Warehouse
```
POST /api/inventory/warehouses
Authorization: Bearer {token}

Body:
{
  "warehouse_name": "Main Warehouse",
  "location_code": "WH-001",
  "address": "123 Industrial Park",
  "contact_person": "John Manager",
  "phone": "+91-9876543210"
}
```

#### Get Bins for Warehouse
```
GET /api/inventory/warehouses/:warehouse_id/bins
Authorization: Bearer {token}
```

#### Create Bin
```
POST /api/inventory/warehouses/:warehouse_id/bins
Authorization: Bearer {token}

Body:
{
  "bin_code": "A-01-01",
  "bin_name": "Aisle A, Shelf 1, Level 1",
  "aisle": "A",
  "shelf": "1",
  "level": 1,
  "bin_type": "standard",
  "capacity_units": 100
}
```

---

### Dashboard

#### Get Summary
```
GET /api/inventory/dashboard/summary
Authorization: Bearer {token}

Response:
{
  "totalItems": 8,
  "totalBatches": 6,
  "totalLocations": 6,
  "lowStockItems": 2,
  "pendingAdjustments": 1,
  "recentTransactions": [...]
}
```

#### Get Alerts
```
GET /api/inventory/dashboard/alerts
Authorization: Bearer {token}

Response includes:
- LOW_STOCK alerts
- EXPIRY_WARNING alerts (60 days before expiry)
- PENDING_APPROVAL alerts
```

---

## 📊 DATABASE SCHEMA

### InventoryItem
```sql
- item_id (PK)
- item_code (UNIQUE)
- item_name
- category
- unit_of_measure
- batch_enabled (boolean)
- reorder_level
- reorder_quantity
- unit_cost
- status (active/inactive)
- created_at, updated_at
```

### InventoryBatch
```sql
- batch_id (PK)
- item_id (FK)
- batch_number (UNIQUE per item)
- manufacturing_date
- expiry_date
- quantity_produced
- quantity_on_hand
- status (active/expired/recall)
```

### InventoryWarehouse
```sql
- warehouse_id (PK)
- warehouse_name (UNIQUE)
- location_code
- address
- contact_person
- phone
- status
```

### InventoryBin
```sql
- bin_id (PK)
- warehouse_id (FK)
- bin_code (UNIQUE per warehouse)
- bin_name
- aisle, shelf, level
- bin_type (standard/racking/pallet)
- capacity_units
- status
```

### InventoryStockLocation
```sql
- stock_location_id (PK)
- item_id (FK)
- warehouse_id (FK)
- bin_id (FK, nullable)
- batch_id (FK, nullable)
- quantity_on_hand
- quantity_reserved
- quantity_available
- last_counted_at
```

### InventoryTransaction
```sql
- transaction_id (PK)
- transaction_type (IN/OUT/TRANSFER/ADJUST)
- item_id (FK)
- batch_id (FK, nullable)
- from_warehouse_id (FK, nullable)
- to_warehouse_id (FK, nullable)
- from_bin_id (FK, nullable)
- to_bin_id (FK, nullable)
- quantity
- unit_cost
- reference_number
- reference_type (PO/SO/MO/Transfer/Manual)
- notes
- transaction_date
- created_by
```

### InventoryAdjustment
```sql
- adjustment_id (PK)
- adjustment_type (PHYSICAL_COUNT/DAMAGE/EXPIRY/VARIANCE)
- item_id (FK)
- batch_id (FK, nullable)
- warehouse_id (FK)
- bin_id (FK, nullable)
- quantity_counted
- quantity_expected
- variance_qty
- variance_reason
- adjusted_by
- adjustment_date
- approval_status (pending/approved/rejected)
- approved_by
- notes
```

---

## 🔐 AUTHENTICATION

All endpoints require JWT token in Authorization header:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Token is automatically extracted from `localStorage.getItem('token')` in frontend services.

---

## 🎯 USE CASES

### Use Case 1: Receive Goods
1. Create IN transaction with PO reference
2. Specify warehouse and bin
3. Update batch information
4. Track in Stock Ledger

### Use Case 2: Issue for Production
1. Create OUT transaction with Manufacturing Order reference
2. Select batch and bin to consume from
3. System updates stock locations
4. Tracked in transaction history

### Use Case 3: Physical Inventory Count
1. Create PHYSICAL_COUNT adjustment
2. Enter counted vs expected quantities
3. System calculates variance
4. Approve/reject adjustment
5. Adjustment recorded in audit trail

### Use Case 4: Warehouse Transfer
1. Create TRANSFER transaction
2. Specify from/to warehouse and bins
3. System updates both locations
4. Tracked in movement history

### Use Case 5: Manage Expiry
1. Monitor alerts for expiring batches
2. Create EXPIRY adjustment if needed
3. Mark batch as expired/recall
4. System flags in dashboard

---

## 🧪 TESTING

### Test Data Available
- **Items**: 8 ready (RAW-001 to PACK-001)
- **Batches**: 6 ready with expiry dates
- **Warehouses**: 3 ready
- **Bins**: 8 ready
- **Transactions**: 5 ready
- **Adjustments**: 3 ready

### Quick Test Steps
1. Open http://localhost:3000
2. Login with credentials
3. Navigate to Inventory Dashboard
4. Verify KPI cards show data
5. Check alerts display properly
6. Test Item Master - create/search items
7. Test Stock Ledger - view transactions with filters

---

## 📝 NOTES

- All timestamps in UTC
- Currency formatted in ₹ (Indian Rupees)
- Pagination default: 50 items per page
- Alerts check: 60 days for expiry warning
- Low stock threshold: < 50 units (in alerts)
- All updates tracked with created_by and timestamps

---

## 🆘 TROUBLESHOOTING

**Issue**: "No stock movements found"
- Check if data is seeded: `node seedInventory.js`
- Verify auth token in browser console
- Check if both servers running on 3000 and 5000

**Issue**: 401 Unauthorized
- Clear localStorage: `localStorage.clear()`
- Log in again to refresh token
- Verify token exists in localStorage

**Issue**: Database errors
- Run migration: `npx prisma db push`
- Regenerate client: `npx prisma generate`
- Check MySQL connection in .env

**Issue**: CORS errors
- Verify client URL in .env on backend
- Check if backend running on 5000
- Refresh browser after server restart

---

**Module**: Inventory Management
**Status**: Production Ready ✅
**Last Updated**: December 18, 2025
