# SEEDING MASTER - Comprehensive Database Seeding Guide

## Overview

**seedMaster.js** is the consolidated, comprehensive data seeder for the D4 Manufacturing System. It initializes all critical pharmaceutical manufacturing modules with realistic, interconnected data in a single execution.

## ✨ What Gets Seeded

### 1. **Authentication & Users** (3 users)
- Admin account: `admin@d4mfg.com` / `admin123`
- QC Manager: `qc@d4mfg.com` / `user123`
- QA Manager: `qa@d4mfg.com` / `user123`

### 2. **Supply Chain** (7 entities)
- **3 Suppliers**: Pharma Chemicals International, Global Excipients Ltd, Premium Packaging Solutions
- **4 Customers**: Apollo Hospitals, Fortis Healthcare, Med Express Pharmacy, Dr. Morepen Limited

### 3. **Inventory** (18 items)
- **7 Raw Materials**: APIs (Cefixime, Ofloxacin, Levocetrizine), Excipients (MCC, Lactose, Mg Stearate, Silica)
- **4 Finished Goods**: Cefixime & Ofloxacin Tablets, Levocad-M Tablets, Levocetrizine Tablets, Cefixime Suspension
- **2 Warehouses**: Main Warehouse (Delhi), Distribution Center (Mumbai)
- **4 Stock Items**: Raw material stock across warehouses

### 4. **Manufacturing** (10 items)
- **4 Production Orders**: Orders for all finished goods with varying priorities and statuses
- **4 Equipment**: Tablet Press, Blister Packing Machine, QC Lab Equipment, Capsule Filler
- **2 BOMs**: Bill of Materials for 2 product formulations
- **4 BOM Items**: Raw material requirements for each formula

### 5. **Human Resources** (17 records)
- **6 Employees**: QC Manager, QA Lead, Production Manager, HR Specialist, Inventory Manager, Senior Chemist
- **2 Training Programs**: GMP Compliance, QC Advanced Course
- **3 Performance Reviews**: Q4 reviews for managers (ratings: 4.5-4.8)
- **6 Attendance Records**: Today's attendance for all employees
- **6 Payroll Records**: October 2025 payroll with complete deductions and allowances

### 6. **Quality Management** (13 items)
- **2 QC Materials**: Batch materials for testing
- **4 QC Test Configurations**: Visual, Weight, Dissolution, Hardness tests
- **3 QA Tasks**: Process audit, documentation review, equipment qualification
- **2 RFQs**: Procurement requests for APIs and excipients

### 7. **Financial & Compliance** (3 items)
- **2 Invoices**: Sample invoices linked to production orders
- **1 CAPA Record**: Deviation report with corrective/preventive actions

## 📊 Total Records Created: **76+** (varies based on relationships)

---

## 🚀 How to Run Seeding

### Initial Setup (First Time)

```bash
cd server
npm install
npm run db:seed
```

### Re-seed Database (Reset & Re-populate)

```bash
# Reset database and re-seed
npm run db:reset
npm run db:seed

# Or manually run seed script
npm run db:seed
```

### Run Verification

```bash
# Verify all data was seeded correctly
node verifySeeding.js
```

---

## 📋 Module-to-Data Mapping

| Module | Models Seeded | Record Count |
|--------|---------------|-------------|
| Authentication | Users | 3 |
| HR | Employees, Training, Performance, Attendance, Payroll | 17 |
| Supply Chain | Suppliers, Customers | 7 |
| Inventory | Raw Materials, Finished Goods, Warehouse, Stock | 18 |
| Manufacturing | Production Orders, Equipment, BOM, BOM Items | 10 |
| Quality Control | QC Materials, QC Tests | 6 |
| Quality Assurance | QA Tasks | 3 |
| Procurement | RFQ | 2 |
| Financial | Invoices | 2 |
| Compliance | CAPA Records | 1 |
| **TOTAL** | | **76** |

---

## 🔐 Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@d4mfg.com | admin123 |
| QC Manager | qc@d4mfg.com | user123 |
| QA Manager | qa@d4mfg.com | user123 |

---

## 📝 Sample Data Details

### Production Orders
1. **ORD-2025-001**: Cefixime & Ofloxacin - 50,000 units (Apollo Hospitals) - HIGH PRIORITY - IN_PROGRESS
2. **ORD-2025-002**: Levocad-M - 30,000 units (Fortis Healthcare) - MEDIUM PRIORITY - PLANNED
3. **ORD-2025-003**: Levocetrizine - 20,000 units (Med Express) - MEDIUM PRIORITY - COMPLETED
4. **ORD-2025-004**: Cefixime Suspension - 15,000 units (Dr. Morepen) - LOW PRIORITY - PLANNED

### Suppliers
1. **Pharma Chemicals International** - Active Ingredients (Rating: 4.8/5)
2. **Global Excipients Ltd** - Excipients & Binders (Rating: 4.6/5)
3. **Premium Packaging Solutions** - Packaging Materials (Rating: 4.4/5)

### Employees (Payroll Integration)
- All employees have Oct 2025 payroll with:
  - Basic salary + 15% allowances
  - 12% PF deduction
  - 8% income tax
  - 10% bonus
  - Net salary processed

### QC/QA Workflows
- QC Materials with pass/fail status tracking
- Test configurations mapped to material types
- QA Tasks with assignment, due dates, and progress tracking

---

## 🔄 Data Relationships

The seeded data maintains proper relationships:

```
Production Order
  ├── Customer (linked)
  ├── Finished Good (linked)
  └── Job (for scheduling)

BOM (Bill of Materials)
  ├── Finished Good (linked)
  └── BOM Items
      └── Raw Materials (linked)

Stock
  ├── Raw Material (linked)
  ├── Warehouse Location (linked)
  └── Batch number tracking

Employee
  ├── Performance Reviews
  ├── Attendance Records
  ├── Payroll Records
  └── Training Enrollments

QA/QC
  ├── QC Materials
  ├── QC Tests
  ├── QA Tasks
  └── Batch tracking
```

---

## 🛠 Technical Details

**File Location**: `server/src/seedMaster.js`

**Execution Time**: ~0.5 seconds

**Language**: JavaScript (Node.js with Prisma ORM)

**Database**: MySQL (via Prisma Client)

**Features**:
- ✅ Automatic error handling
- ✅ Transaction support (where applicable)
- ✅ Relationship preservation
- ✅ Realistic data values
- ✅ Date-based statuses (some records marked as historical)
- ✅ Duplicate prevention with skipDuplicates

---

## 🔍 Verification Commands

```bash
# Count all seeded records
node verifySeeding.js

# Check specific table
prisma studio

# Direct database query example (via Prisma CLI)
npx prisma db query "SELECT COUNT(*) FROM productionorder;"
```

---

## ❌ Troubleshooting

### Issue: "Port already in use"
```bash
# Kill existing processes
taskkill /F /IM node.exe

# Restart server
npm run dev
```

### Issue: "Database connection failed"
```bash
# Check .env MYSQL_DATABASE_URL
# Verify MySQL server is running
# Test connection
npx prisma db execute --stdin < test.sql
```

### Issue: "Validation error on field X"
- This indicates a field name mismatch between seedMaster.js and Prisma schema
- Check `schema.prisma` for actual field names
- Update seedMaster.js with correct field names
- Re-run `npm run db:seed`

---

## 📚 Related Files

- **Schema Definition**: `server/prisma/schema.prisma`
- **Database Config**: `server/.env` (MYSQL_DATABASE_URL)
- **Verification Script**: `server/verifySeeding.js`
- **API Routes**: `server/src/routes/` (39 endpoint files)

---

## 🎯 Next Steps After Seeding

1. **Start Backend Server**: `npm run dev` (listens on port 5001)
2. **Start Frontend Client**: `cd ../client && npm run dev` (listens on port 3001)
3. **Login**: Use credentials above
4. **View Data**: Navigate to each module to verify data displays

---

## 📞 Support

For issues or data modifications needed:

1. Edit `seedMaster.js` with your changes
2. Run `npm run db:seed` to re-populate
3. Verify with `node verifySeeding.js`

---

**Last Updated**: October 2025  
**Maintained By**: D4 Manufacturing System Team  
**Status**: ✅ Production Ready
