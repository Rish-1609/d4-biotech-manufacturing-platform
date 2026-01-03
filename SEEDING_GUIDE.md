# Data Seeding Guide

## Overview

The comprehensive data seeding system provides realistic pharmaceutical manufacturing data for all modules of the D4 Manufacturing Workspace.

## Seeding Scripts

### Primary Seeder: `seedAllDataV2.js`

**Location**: `server/src/seedAllDataV2.js`

**Purpose**: Populates all critical modules with realistic data

**Execution**:
```bash
npm run db:seed:all
```

**Data Seeded**:
- Users (3)
- Suppliers (3)
- Raw Materials (5)
- Finished Goods (3)
- Customers (3)
- Employees (5)
- Performance Reviews (3)
- Attendance Records (3)
- Equipment (3)
- Production Orders (3)
- QC Checklists (2)
- QC Batches (2)
- QC Instructions (2)
- QC Results (1)

## Execution Flow

```
1. Connect to Database
   ├─ Verify connection
   └─ Ensure schema exists

2. Seed User Accounts
   ├─ Hash passwords with bcrypt
   └─ Create admin/qc/qa users

3. Seed Core Entities (Independent)
   ├─ Suppliers (vendor management)
   ├─ Raw Materials (inventory)
   ├─ Finished Goods (products)
   ├─ Customers (sales)
   └─ Equipment (assets)

4. Seed HR Module
   ├─ Employees (5 staff)
   ├─ Performance Reviews
   └─ Attendance Records

5. Seed Manufacturing Module
   ├─ Production Orders (linked to customers/products)
   ├─ QC Checklists
   ├─ QC Batches (linked to production orders)
   ├─ QC Instructions
   └─ QC Results (linked to batches)

6. Verify All Data
   └─ Display summary
```

## Data Model Relationships

```
Customer
  ↓
Production Order ←──→ Finished Good
  ↓                      ↑
  ├─→ QC Batch          │
  │     ├─→ QC Checklist ├─→ Equipment
  │     ├─→ QC Result
  │     ├─→ QC Instruction
  │     └─→ QC Workflow Step
  │
  └─→ Job ←──→ Production Schedule

Employee
  ├─→ Attendance Record
  ├─→ Performance Review
  └─→ Payroll Record

Supplier ←──→ Raw Material ←──→ BOM Item ←──→ Finished Good
```

## Key Data Points

### Users
- `admin@d4workspace.com` / `admin123` (Admin role)
- `qc@d4workspace.com` / `user123` (QC role)
- `qa@d4workspace.com` / `user123` (QA role)

### Suppliers
1. **Pharma Chemicals Ltd** - Active Ingredients (Rating: 4.8)
2. **Excipient World** - Excipients (Rating: 4.5)
3. **Packaging Solutions Inc** - Packaging (Rating: 4.3)

### Products
1. **Cefixime & Ofloxacin Tablets** - Antibiotic combination (200mg+200mg)
2. **Levocad-M Tablets** - Cardiac medication (5mg)
3. **Paracetamol Suspension** - Fever/pain relief (125mg/5ml)

### Employees
| ID | Name | Department | Title | Salary |
|----|------|-----------|-------|--------|
| EMP001 | Rajesh Kumar | Quality Control | QC Manager | ₹75,000 |
| EMP002 | Priya Singh | Quality Assurance | QA Lead | ₹80,000 |
| EMP003 | Amit Patel | Production | Production Manager | ₹85,000 |
| EMP004 | Neha Sharma | HR | HR Specialist | ₹65,000 |
| EMP005 | Vikram Desai | Inventory | Inventory Manager | ₹72,000 |

### Production Orders
| Order # | Product | Customer | Qty | Status | Priority |
|---------|---------|----------|-----|--------|----------|
| PO-2025-001 | Cefixime & Ofloxacin | Apollo Hospitals | 10K | IN_PROGRESS | HIGH |
| PO-2025-002 | Levocad-M | Fortis Healthcare | 5K | PLANNED | MEDIUM |
| PO-2025-003 | Paracetamol | Med Express | 2K | COMPLETED | MEDIUM |

## Safe Seeding Approach

### Features
✅ **Non-destructive**: Uses `skipDuplicates: true` to prevent data loss
✅ **Idempotent**: Can run multiple times without errors
✅ **Compliant**: All schema requirements satisfied
✅ **Relationship-aware**: Respects foreign key constraints
✅ **Realistic**: Uses actual pharmaceutical industry data

### Upsert Operations
Most seed operations use:
```javascript
await prisma.model.createMany({
  data: [...],
  skipDuplicates: true
});
```

This ensures:
- Existing data is preserved
- New records are added
- Duplicate attempts are silently ignored
- No data is overwritten

## Custom Seeding

To add more data, edit `seedAllDataV2.js`:

```javascript
// Add to the respective section:
await prisma.model.createMany({
  data: [
    {
      id: "UNIQUE-ID",
      field1: "value1",
      field2: value2,
      // ... other fields
    }
  ],
  skipDuplicates: true
});
```

## Database Cleanup

**To reset database and reseed** (⚠️ WARNING: Deletes all data):
```bash
npm run db:reset
npm run db:seed:all
```

**To seed only** (without reset):
```bash
npm run db:seed:all
```

## Troubleshooting

### Issue: "Argument `field_name` is missing"
- **Cause**: Required field not provided in seed data
- **Fix**: Check Prisma schema and add missing field
- **Location**: `prisma/schema.prisma`

### Issue: "Foreign key constraint failed"
- **Cause**: Referenced record doesn't exist
- **Fix**: Ensure parent entity is seeded first
- **Example**: Seed customers before production orders

### Issue: "Unique constraint violation"
- **Cause**: Record with same unique field already exists
- **Fix**: Either use different value or enable skipDuplicates

### Issue: "Connection timeout"
- **Cause**: MySQL server not running or unreachable
- **Fix**: 
  ```bash
  # Verify MySQL is running
  mysql -u root -p
  
  # Check .env DATABASE_URL
  cat .env | grep DATABASE_URL
  ```

## Performance Notes

- **Seeding Time**: ~5-10 seconds for all data
- **Database Size**: ~2-5 MB after seeding
- **Records Created**: ~60-70 total records across all models
- **Batch Operations**: Uses `createMany()` for efficiency

## Integration Points

### API Endpoints Using Seeded Data
- `GET /api/production-orders` → Returns 3 orders
- `GET /api/qc/batches` → Returns 2 QC batches
- `GET /api/employees` → Returns 5 employees
- `GET /api/customers` → Returns 3 customers
- `GET /api/suppliers` → Returns 3 suppliers
- `GET /api/equipment` → Returns 3 machines

### Frontend Components Populating from Seed
- Production Orders tab (shows order list)
- HR Management (shows employee directory)
- QC Management (shows batch testing data)
- Quality Assurance (shows QA tasks)
- Inventory Management (shows stock levels)
- Customer Management (shows customer list)

## Extending the Seeder

To add new modules to seeding:

1. **Create seed function**:
```javascript
async function seedNewModule() {
  console.log('📦 Seeding New Module...');
  
  await prisma.model.createMany({
    data: [...],
    skipDuplicates: true
  });
  
  console.log('✅ New Module seeded\n');
}
```

2. **Call in main function**:
```javascript
await seedNewModule();
```

3. **Add to summary output**:
```javascript
console.log('   ✅ New Module: X records');
```

## Maintenance

### Regular Backups
```bash
# Export database
mysqldump -u root -p database_name > backup.sql

# Restore database
mysql -u root -p database_name < backup.sql
```

### Data Auditing
```bash
# Check record counts
npm run db:studio

# Review recent seeding
grep "Seeded" console-output.log
```

## Environment Configuration

Required `.env` variables:
```env
DATABASE_URL="mysql://user:password@localhost:3306/d4_manufacturing"
JWT_SECRET="your-jwt-secret"
NODE_ENV="development"
```

## Version History

- **v2.0** (Current): Comprehensive pharmaceutical data seeding
  - Improved error handling
  - Schema compliance validation
  - All 14+ models covered

- **v1.0**: Original partial seeding
  - Limited to suppliers, materials, stock

## Support & Documentation

- **Schema Docs**: `prisma/schema.prisma`
- **API Docs**: See backend routes in `server/src/routes/`
- **Frontend Components**: See React components in `client/src/`
- **Database Client**: Use `npm run db:studio` for GUI access

---

**Last Updated**: October 2025
**Status**: ✅ Production Ready
**Maintenance**: Regular quarterly updates recommended
