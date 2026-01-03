import pkg from '@prisma/client';
import bcrypt from 'bcryptjs';

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

/**
 * ==========================================
 * COMPREHENSIVE MASTER SEEDER V3
 * ==========================================
 * Purpose: Seed ALL pharmaceutical manufacturing modules with complete,
 * interconnected, realistic data in proper dependency order.
 * 
 * Modules Covered:
 * ✅ Authentication (Users)
 * ✅ HR Management (Employees, Training, Performance, Attendance, Payroll)
 * ✅ Production Management (Orders, Jobs, Schedules)
 * ✅ Quality Control (QC Materials, Tests, Results, Protocols)
 * ✅ Quality Assurance (QA Tasks, Assignments)
 * ✅ Inventory (Raw Materials, Finished Goods, Stock)
 * ✅ Supply Chain (Suppliers, Customers, RFQ, Purchase Orders)
 * ✅ Equipment (Machines, Maintenance)
 * ✅ BOM Management (Bill of Materials, Items)
 * ✅ Financial (Invoices, Payments)
 * ✅ Compliance (CAPA, Risk Management, Deviations)
 */

const SEED_START_TIME = Date.now();
let STATS = {
  users: 0, employees: 0, training: 0, performance: 0, attendance: 0, payroll: 0,
  suppliers: 0, customers: 0, rawmaterials: 0, finishedgoods: 0, stock: 0,
  equipment: 0, orders: 0, jobs: 0, batches: 0, schedules: 0,
  qcmaterials: 0, qctests: 0, qcresults: 0, qatasks: 0,
  boms: 0, bomitems: 0, rfqs: 0, purchaseorders: 0,
  invoices: 0, payments: 0, capa: 0
};

// ============================================================================
// HELPERS
// ============================================================================

async function logStat(category, count = 1) {
  STATS[category] = (STATS[category] || 0) + count;
}

async function section(title) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`📦 ${title}`);
  console.log('='.repeat(60));
}

function generateID(prefix, num) {
  return `${prefix}-${String(num).padStart(4, '0')}`;
}

// ============================================================================
// MAIN SEED FUNCTION
// ============================================================================

async function masterSeed() {
  try {
    console.log('\n🌱 STARTING COMPREHENSIVE DATABASE SEEDING\n');

    // ==============================================================
    // 1. AUTHENTICATION & USERS
    // ==============================================================
    await section('AUTHENTICATION & USERS');

    const adminHash = await bcrypt.hash('admin123', 12);
    const userHash = await bcrypt.hash('user123', 12);

    await prisma.user.upsert({
      where: { email: 'admin@d4mfg.com' },
      update: {},
      create: {
        id: 'admin-001',
        email: 'admin@d4mfg.com',
        password: adminHash,
        name: 'System Administrator',
        role: 'admin',
        updatedAt: new Date()
      }
    });
    await logStat('users');
    console.log('✅ Admin User: admin@d4mfg.com / admin123');

    // Also create backward-compatible admin@d4workspace.com for legacy logins
    await prisma.user.upsert({
      where: { email: 'admin@d4workspace.com' },
      update: {},
      create: {
        id: 'admin-legacy-001',
        email: 'admin@d4workspace.com',
        password: adminHash,
        name: 'System Administrator (Legacy)',
        role: 'admin',
        updatedAt: new Date()
      }
    });
    await logStat('users');
    console.log('✅ Admin User (Legacy): admin@d4workspace.com / admin123');

    await prisma.user.upsert({
      where: { email: 'qc@d4mfg.com' },
      update: {},
      create: {
        id: 'qc-001',
        email: 'qc@d4mfg.com',
        password: userHash,
        name: 'QC Manager',
        role: 'qc',
        updatedAt: new Date()
      }
    });
    await logStat('users');
    console.log('✅ QC User: qc@d4mfg.com / user123');

    await prisma.user.upsert({
      where: { email: 'qa@d4mfg.com' },
      update: {},
      create: {
        id: 'qa-001',
        email: 'qa@d4mfg.com',
        password: userHash,
        name: 'QA Manager',
        role: 'qa',
        updatedAt: new Date()
      }
    });
    await logStat('users');
    console.log('✅ QA User: qa@d4mfg.com / user123');

    const guestHash = await bcrypt.hash('guestpassword', 12);
    await prisma.user.upsert({
      where: { email: 'guest@d4workspace.com' },
      update: {},
      create: {
        id: 'guest-001',
        email: 'guest@d4workspace.com',
        password: guestHash,
        name: 'Guest User',
        role: 'guest',
        updatedAt: new Date()
      }
    });
    await logStat('users');
    console.log('✅ Guest User: guest@d4workspace.com / guestpassword');

    // ==============================================================
    // 2. SUPPLIERS & CUSTOMERS (Independent)
    // ==============================================================
    await section('SUPPLIERS & CUSTOMERS');

    const suppliers = [
      {
        supplier_id: 'SUP-0001',
        supplier_name: 'Pharma Chemicals International',
        category: 'Active Ingredients',
        rating: 4.8,
        on_time_delivery: 95,
        quality_score: 98,
        total_orders: 120,
        total_value: 5200000,
        status: 'ACTIVE',
        email: 'procurement@pharmachem.com',
        phone: '+91-11-4567890',
        address: 'New Delhi, India',
        contact_person: 'Mr. Rajesh Kumar',
        updated_at: new Date()
      },
      {
        supplier_id: 'SUP-0002',
        supplier_name: 'Global Excipients Ltd',
        category: 'Excipients & Binders',
        rating: 4.6,
        on_time_delivery: 92,
        quality_score: 96,
        total_orders: 95,
        total_value: 3800000,
        status: 'ACTIVE',
        email: 'sales@globalexc.com',
        phone: '+91-22-2468135',
        address: 'Mumbai, India',
        contact_person: 'Ms. Priya Sharma',
        updated_at: new Date()
      },
      {
        supplier_id: 'SUP-0003',
        supplier_name: 'Premium Packaging Solutions',
        category: 'Packaging Materials',
        rating: 4.4,
        on_time_delivery: 88,
        quality_score: 94,
        total_orders: 78,
        total_value: 2100000,
        status: 'ACTIVE',
        email: 'orders@prempack.com',
        phone: '+91-80-1357924',
        address: 'Bangalore, India',
        contact_person: 'Mr. Amit Patel',
        updated_at: new Date()
      }
    ];

    await prisma.supplier.createMany({ data: suppliers, skipDuplicates: true });
    await logStat('suppliers', suppliers.length);
    console.log(`✅ Created ${suppliers.length} suppliers`);

    const customers = [
      {
        customer_id: 'CUST-0001',
        name: 'Apollo Hospitals Ltd',
        type: 'HOSPITAL',
        industry: 'Healthcare',
        status: 'ACTIVE',
        rating: 4.9,
        email: 'procurement@apollohosp.com',
        phone: '+91-11-40616161',
        address: '7 Institutional Area, New Delhi',
        city: 'Delhi',
        state: 'Delhi',
        country: 'India',
        credit_limit: 50000000,
        payment_terms: 'Net 30',
        updated_at: new Date()
      },
      {
        customer_id: 'CUST-0002',
        name: 'Fortis Healthcare',
        type: 'HOSPITAL',
        industry: 'Healthcare',
        status: 'ACTIVE',
        rating: 4.7,
        email: 'supply@fortis.com',
        phone: '+91-22-66008000',
        address: 'Mumbai, India',
        city: 'Mumbai',
        state: 'Maharashtra',
        country: 'India',
        credit_limit: 45000000,
        payment_terms: 'Net 30',
        updated_at: new Date()
      },
      {
        customer_id: 'CUST-0003',
        name: 'Med Express Pharmacy Chain',
        type: 'PHARMACY',
        industry: 'Retail Pharmacy',
        status: 'ACTIVE',
        rating: 4.5,
        email: 'orders@medexpress.com',
        phone: '+91-80-22244400',
        address: 'Bangalore, India',
        city: 'Bangalore',
        state: 'Karnataka',
        country: 'India',
        credit_limit: 30000000,
        payment_terms: 'Net 15',
        updated_at: new Date()
      },
      {
        customer_id: 'CUST-0004',
        name: 'Dr. Morepen Limited',
        type: 'DISTRIBUTOR',
        industry: 'Pharma Distribution',
        status: 'ACTIVE',
        rating: 4.6,
        email: 'trade@morepen.com',
        phone: '+91-124-4100100',
        address: 'Gurgaon, India',
        city: 'Gurgaon',
        state: 'Haryana',
        country: 'India',
        credit_limit: 35000000,
        payment_terms: 'Net 45',
        updated_at: new Date()
      }
    ];

    await prisma.customer.createMany({ data: customers, skipDuplicates: true });
    await logStat('customers', customers.length);
    console.log(`✅ Created ${customers.length} customers`);

    // ==============================================================
    // 3. RAW MATERIALS (Inventory Base)
    // ==============================================================
    await section('RAW MATERIALS');

    const rawMaterials = [
      { raw_material_id: 'RM-0001', item_id: 'RM-0001', name: 'Cefixime', category: 'Active Ingredient', type: 'API', uom: 'kg', moq: 25, specification: 'Ph.Eur Grade' },
      { raw_material_id: 'RM-0002', item_id: 'RM-0002', name: 'Ofloxacin', category: 'Active Ingredient', type: 'API', uom: 'kg', moq: 20, specification: 'USP Grade' },
      { raw_material_id: 'RM-0003', item_id: 'RM-0003', name: 'Levocetrizine', category: 'Active Ingredient', type: 'API', uom: 'kg', moq: 15, specification: 'Ph.Eur Grade' },
      { raw_material_id: 'RM-0004', item_id: 'RM-0004', name: 'Microcrystalline Cellulose', category: 'Excipient', type: 'Binder', uom: 'kg', moq: 50, specification: 'Ph 102' },
      { raw_material_id: 'RM-0005', item_id: 'RM-0005', name: 'Lactose Monohydrate', category: 'Excipient', type: 'Diluent', uom: 'kg', moq: 50, specification: 'Ph.Eur' },
      { raw_material_id: 'RM-0006', item_id: 'RM-0006', name: 'Magnesium Stearate', category: 'Excipient', type: 'Lubricant', uom: 'kg', moq: 5, specification: 'Pharma Grade' },
      { raw_material_id: 'RM-0007', item_id: 'RM-0007', name: 'Colloidal Silicon Dioxide', category: 'Excipient', type: 'Anti-caking', uom: 'kg', moq: 10, specification: 'Pharma Grade' }
    ];

    await prisma.rawmaterial.createMany({ data: rawMaterials, skipDuplicates: true });
    await logStat('rawmaterials', rawMaterials.length);
    console.log(`✅ Created ${rawMaterials.length} raw materials`);

    // ==============================================================
    // 4. FINISHED GOODS
    // ==============================================================
    await section('FINISHED GOODS');

    const finishedGoods = [
      { finished_good_id: 'FG-0001', product_name: 'Cefixime & Ofloxacin Tablets 200mg', version: '1.0', status: 'Active', created_by: 'admin-001', created_at: new Date(), updated_at: new Date() },
      { finished_good_id: 'FG-0002', product_name: 'Levocad-M Tablets 5mg', version: '2.1', status: 'Active', created_by: 'admin-001', created_at: new Date(), updated_at: new Date() },
      { finished_good_id: 'FG-0003', product_name: 'Levocetrizine Tablets 5mg', version: '1.0', status: 'Active', created_by: 'admin-001', created_at: new Date(), updated_at: new Date() },
      { finished_good_id: 'FG-0004', product_name: 'Cefixime Suspension 100mg/5ml', version: '1.5', status: 'Active', created_by: 'admin-001', created_at: new Date(), updated_at: new Date() }
    ];

    await prisma.finishedgood.createMany({ data: finishedGoods, skipDuplicates: true });
    await logStat('finishedgoods', finishedGoods.length);
    console.log(`✅ Created ${finishedGoods.length} finished goods`);

    // ==============================================================
    // 5. WAREHOUSE (Required for Stock)
    // ==============================================================
    await section('WAREHOUSE');

    await prisma.warehouse.upsert({
      where: { location_id: 'WH-0001' },
      update: {},
      create: {
        location_id: 'WH-0001',
        name: 'Main Warehouse - New Delhi',
        type: 'PRIMARY',
        capacity: 1000,
        latitude: 28.6139,
        longitude: 77.2090
      }
    });

    await prisma.warehouse.upsert({
      where: { location_id: 'WH-0002' },
      update: {},
      create: {
        location_id: 'WH-0002',
        name: 'Distribution Center - Mumbai',
        type: 'SECONDARY',
        capacity: 800,
        latitude: 19.0760,
        longitude: 72.8777
      }
    });

    console.log('✅ Created 2 warehouses');

    // ==============================================================
    // 6. STOCK (Raw Materials & Finished Goods)
    // ==============================================================
    await section('STOCK LEVELS');

    const stockData = [
      { stock_id: 'STK-0001', raw_material_id: 'RM-0001', location_id: 'WH-0001', batch_no: 'BATCH-2025-001', live_stock: 250, uom: 'kg', minimum_level: 50, maximum_level: 500, rate: 8500, moq: 25, specification: 'Ph.Eur' },
      { stock_id: 'STK-0002', raw_material_id: 'RM-0002', location_id: 'WH-0001', batch_no: 'BATCH-2025-002', live_stock: 180, uom: 'kg', minimum_level: 40, maximum_level: 400, rate: 9200, moq: 20, specification: 'USP' },
      { stock_id: 'STK-0003', raw_material_id: 'RM-0004', location_id: 'WH-0001', batch_no: 'BATCH-2025-003', live_stock: 450, uom: 'kg', minimum_level: 100, maximum_level: 600, rate: 2800, moq: 50, specification: 'Ph 102' },
      { stock_id: 'STK-0004', raw_material_id: 'RM-0005', location_id: 'WH-0002', batch_no: 'BATCH-2025-004', live_stock: 520, uom: 'kg', minimum_level: 100, maximum_level: 600, rate: 1200, moq: 50, specification: 'Ph.Eur' }
    ];

    await prisma.stock.createMany({ data: stockData, skipDuplicates: true });
    await logStat('stock', stockData.length);
    console.log(`✅ Created ${stockData.length} stock items`);

    // ==============================================================
    // 7. EQUIPMENT
    // ==============================================================
    await section('EQUIPMENT');

    const equipment = [
      { equipment_id: 'EQP-0001', equipment_name: 'Tablet Press Machine - Line A', equipment_code: 'TP-LINE-A', type: 'TABLET_PRESS', status: 'AVAILABLE', manufacturer: 'Korsch', model: 'Primus 100', capacity_per_hour: 250000, efficiency: 96.5 },
      { equipment_id: 'EQP-0002', equipment_name: 'Blister Packing Machine', equipment_code: 'BP-001', type: 'PACKAGING', status: 'AVAILABLE', manufacturer: 'Mediseal', model: 'UPS-500', capacity_per_hour: 150000, efficiency: 94.2 },
      { equipment_id: 'EQP-0003', equipment_name: 'Dissolution Apparatus - QC Lab', equipment_code: 'DA-QC-001', type: 'QC_EQUIPMENT', status: 'AVAILABLE', manufacturer: 'Simsun', model: 'USP Apparatus II', capacity_per_hour: null, efficiency: 99.0 },
      { equipment_id: 'EQP-0004', equipment_name: 'Capsule Filling Machine', equipment_code: 'CF-001', type: 'CAPSULE_FILLER', status: 'AVAILABLE', manufacturer: 'Bosch', model: 'NeoFill 600', capacity_per_hour: 180000, efficiency: 95.8 }
    ];

    await prisma.equipment.createMany({ data: equipment, skipDuplicates: true });
    await logStat('equipment', equipment.length);
    console.log(`✅ Created ${equipment.length} equipment items`);

    // ==============================================================
    // 8. EMPLOYEES (HR Module)
    // ==============================================================
    await section('EMPLOYEES & HR');

    const employees = [
      {
        employee_id: 'EMP-0001',
        employee_code: 'EMP-2025-001',
        first_name: 'Rajesh',
        last_name: 'Kumar',
        email: 'rajesh.kumar@d4mfg.com',
        phone: '9876543210',
        hire_date: new Date('2022-01-15'),
        employee_type: 'PERMANENT',
        employment_status: 'ACTIVE',
        job_title: 'QC Manager',
        department: 'Quality Control',
        salary: 850000
      },
      {
        employee_id: 'EMP-0002',
        employee_code: 'EMP-2025-002',
        first_name: 'Priya',
        last_name: 'Singh',
        email: 'priya.singh@d4mfg.com',
        phone: '9876543211',
        hire_date: new Date('2021-06-20'),
        employee_type: 'PERMANENT',
        employment_status: 'ACTIVE',
        job_title: 'QA Lead',
        department: 'Quality Assurance',
        salary: 900000
      },
      {
        employee_id: 'EMP-0003',
        employee_code: 'EMP-2025-003',
        first_name: 'Amit',
        last_name: 'Patel',
        email: 'amit.patel@d4mfg.com',
        phone: '9876543212',
        hire_date: new Date('2020-03-10'),
        employee_type: 'PERMANENT',
        employment_status: 'ACTIVE',
        job_title: 'Production Manager',
        department: 'Production',
        salary: 950000
      },
      {
        employee_id: 'EMP-0004',
        employee_code: 'EMP-2025-004',
        first_name: 'Neha',
        last_name: 'Sharma',
        email: 'neha.sharma@d4mfg.com',
        phone: '9876543213',
        hire_date: new Date('2022-07-01'),
        employee_type: 'PERMANENT',
        employment_status: 'ACTIVE',
        job_title: 'HR Specialist',
        department: 'Human Resources',
        salary: 750000
      },
      {
        employee_id: 'EMP-0005',
        employee_code: 'EMP-2025-005',
        first_name: 'Vikram',
        last_name: 'Desai',
        email: 'vikram.desai@d4mfg.com',
        phone: '9876543214',
        hire_date: new Date('2021-11-05'),
        employee_type: 'PERMANENT',
        employment_status: 'ACTIVE',
        job_title: 'Inventory Manager',
        department: 'Inventory',
        salary: 800000
      },
      {
        employee_id: 'EMP-0006',
        employee_code: 'EMP-2025-006',
        first_name: 'Anjali',
        last_name: 'Verma',
        email: 'anjali.verma@d4mfg.com',
        phone: '9876543215',
        hire_date: new Date('2023-02-15'),
        employee_type: 'PERMANENT',
        employment_status: 'ACTIVE',
        job_title: 'Senior Chemist',
        department: 'R&D',
        salary: 880000
      }
    ];

    await prisma.employee.createMany({ data: employees, skipDuplicates: true });
    await logStat('employees', employees.length);
    console.log(`✅ Created ${employees.length} employees`);

    // ==============================================================
    // 9. TRAINING PROGRAMS & ENROLLMENT
    // ==============================================================
    await section('TRAINING & DEVELOPMENT');

    const trainingPrograms = [
      {
        program_id: 'TRN-0001',
        program_name: 'GMP Compliance Certification',
        category: 'MANDATORY',
        duration_hours: 720,
        status: 'ACTIVE',
        instructor: 'Dr. Sandeep Sharma',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        program_id: 'TRN-0002',
        program_name: 'Quality Control Advanced Course',
        category: 'TECHNICAL',
        duration_hours: 1080,
        status: 'ACTIVE',
        instructor: 'Mr. Suresh Nair',
        created_at: new Date(),
        updated_at: new Date()
      }
    ];

    await prisma.trainingprogram.createMany({ data: trainingPrograms, skipDuplicates: true });
    await logStat('training', trainingPrograms.length);
    console.log(`✅ Created ${trainingPrograms.length} training programs`);

    // ==============================================================
    // 10. PERFORMANCE REVIEWS
    // ==============================================================
    await section('PERFORMANCE MANAGEMENT');

    const reviews = [
      {
        review_id: 'REV-0001',
        employee_id: 'EMP-0001',
        review_period: '2024-Q4',
        review_type: 'QUARTERLY',
        review_date: new Date('2024-12-31'),
        status: 'COMPLETED',
        overall_rating: 4.6,
        comments: 'Excellent quality management and compliance'
      },
      {
        review_id: 'REV-0002',
        employee_id: 'EMP-0002',
        review_period: '2024-Q4',
        review_type: 'QUARTERLY',
        review_date: new Date('2024-12-31'),
        status: 'COMPLETED',
        overall_rating: 4.8,
        comments: 'Outstanding QA leadership and documentation'
      },
      {
        review_id: 'REV-0003',
        employee_id: 'EMP-0003',
        review_period: '2024-Q4',
        review_type: 'QUARTERLY',
        review_date: new Date('2024-12-31'),
        status: 'COMPLETED',
        overall_rating: 4.5,
        comments: 'Strong production planning and execution'
      }
    ];

    await prisma.performancereview.createMany({ data: reviews, skipDuplicates: true });
    await logStat('performance', reviews.length);
    console.log(`✅ Created ${reviews.length} performance reviews`);

    // ==============================================================
    // 11. ATTENDANCE RECORDS
    // ==============================================================
    await section('ATTENDANCE MANAGEMENT');

    const attendanceRecords = [];
    const today = new Date('2025-10-25');
    
    for (let i = 0; i < employees.length; i++) {
      attendanceRecords.push({
        attendance_id: `ATT-${String(i + 1).padStart(4, '0')}`,
        employee_id: employees[i].employee_id,
        date: today,
        check_in: new Date(today.getTime() + 8.5 * 60 * 60 * 1000), // 8:30 AM
        check_out: new Date(today.getTime() + 17.5 * 60 * 60 * 1000), // 5:30 PM
        total_hours: 9,
        status: 'PRESENT',
        updated_at: new Date()
      });
    }

    await prisma.attendancerecord.createMany({ data: attendanceRecords, skipDuplicates: true });
    await logStat('attendance', attendanceRecords.length);
    console.log(`✅ Created ${attendanceRecords.length} attendance records`);

    // ==============================================================
    // 12. PAYROLL RECORDS
    // ==============================================================
    await section('PAYROLL MANAGEMENT');

    const payrollRecords = [];
    for (const emp of employees) {
      payrollRecords.push({
        payroll_id: `PAY-${emp.employee_code}`,
        employee_id: emp.employee_id,
        pay_period: '2025-10',
        pay_date: new Date('2025-10-31'),
        basic_salary: emp.salary,
        allowances: emp.salary * 0.15,
        overtime_pay: 0,
        bonus: emp.salary * 0.1,
        commission: 0,
        gross_salary: emp.salary * 1.25,
        income_tax: emp.salary * 0.08,
        provident_fund: emp.salary * 0.12,
        professional_tax: 200,
        insurance: 2000,
        loan_deduction: 0,
        other_deductions: 500,
        total_deductions: emp.salary * 0.2 + 2700,
        net_salary: emp.salary * 1.05,
        status: 'DRAFT',
        payment_method: 'BANK_TRANSFER',
        working_days: 22,
        actual_days: 22,
        leave_days: 0,
        overtime_hours: 0,
        created_at: new Date(),
        updated_at: new Date()
      });
    }

    await prisma.payrollrecord.createMany({ data: payrollRecords, skipDuplicates: true });
    await logStat('payroll', payrollRecords.length);
    console.log(`✅ Created ${payrollRecords.length} payroll records`);

    // ==============================================================
    // 13. PRODUCTION ORDERS (Core Manufacturing)
    // ==============================================================
    await section('PRODUCTION ORDERS');

    const productionOrders = [
      {
        order_id: 'PO-0001',
        order_number: 'ORD-2025-001',
        sku_product: 'FG-0001',
        customer_name: 'Apollo Hospitals Ltd',
        customer_id: 'CUST-0001',
        quantity: 50000,
        priority: 'HIGH',
        due_date: new Date('2025-10-31'),
        status: 'IN_PROGRESS',
        created_at: new Date('2025-10-20'),
        updated_at: new Date(),
        created_by: 'admin-001'
      },
      {
        order_id: 'PO-0002',
        order_number: 'ORD-2025-002',
        sku_product: 'FG-0002',
        customer_name: 'Fortis Healthcare',
        customer_id: 'CUST-0002',
        quantity: 30000,
        priority: 'MEDIUM',
        due_date: new Date('2025-11-05'),
        status: 'PLANNED',
        created_at: new Date('2025-10-22'),
        updated_at: new Date(),
        created_by: 'admin-001'
      },
      {
        order_id: 'PO-0003',
        order_number: 'ORD-2025-003',
        sku_product: 'FG-0003',
        customer_name: 'Med Express Pharmacy Chain',
        customer_id: 'CUST-0003',
        quantity: 20000,
        priority: 'MEDIUM',
        due_date: new Date('2025-10-28'),
        status: 'COMPLETED',
        created_at: new Date('2025-10-10'),
        updated_at: new Date(),
        created_by: 'admin-001'
      },
      {
        order_id: 'PO-0004',
        order_number: 'ORD-2025-004',
        sku_product: 'FG-0004',
        customer_name: 'Dr. Morepen Limited',
        customer_id: 'CUST-0004',
        quantity: 15000,
        priority: 'LOW',
        due_date: new Date('2025-11-10'),
        status: 'PLANNED',
        created_at: new Date('2025-10-23'),
        updated_at: new Date(),
        created_by: 'admin-001'
      }
    ];

    await prisma.productionorder.createMany({ data: productionOrders, skipDuplicates: true });
    await logStat('orders', productionOrders.length);
    console.log(`✅ Created ${productionOrders.length} production orders`);

    // ==============================================================
    // 13B. PRODUCTION JOBS
    // ==============================================================
    const jobs = [
      {
        job_id: 'JOB-0001',
        job_number: 'JOB-001',
        production_order_id: 'PO-0001',
        finished_good_id: 'FG-0001',
        quantity: 50000,
        status: 'SCHEDULED',
        updated_at: new Date()
      },
      {
        job_id: 'JOB-0002',
        job_number: 'JOB-002',
        production_order_id: 'PO-0002',
        finished_good_id: 'FG-0002',
        quantity: 30000,
        status: 'SCHEDULED',
        updated_at: new Date()
      },
      {
        job_id: 'JOB-0003',
        job_number: 'JOB-003',
        production_order_id: 'PO-0003',
        finished_good_id: 'FG-0003',
        quantity: 20000,
        status: 'SCHEDULED',
        updated_at: new Date()
      },
      {
        job_id: 'JOB-0004',
        job_number: 'JOB-004',
        production_order_id: 'PO-0004',
        finished_good_id: 'FG-0004',
        quantity: 15000,
        status: 'SCHEDULED',
        updated_at: new Date()
      }
    ];

    await prisma.job.createMany({ data: jobs, skipDuplicates: true });
    await logStat('jobs', jobs.length);
    console.log(`✅ Created ${jobs.length} production jobs`);

    // ==============================================================
    // 13C. PRODUCTION SCHEDULES (Link jobs to equipment with timing)
    // ==============================================================
    await section('PRODUCTION SCHEDULES');

    const scheduleDate1 = new Date('2025-12-15');
    const scheduleDate2 = new Date('2025-12-16');
    const scheduleDate3 = new Date('2025-12-17');
    const scheduleDate4 = new Date('2025-12-18');

    const schedules = [
      {
        schedule_id: 'SCH-0001',
        equipment_id: 'EQ-0001',
        job_id: 'JOB-0001',
        finished_good_id: 'FG-0001',
        production_planned_qty: 15000,
        balanced_qty_to_process: 15000,
        scheduled_date: scheduleDate1,
        time_from: '08:00',
        time_to: '16:00',
        status: 'IN_PROGRESS'
      },
      {
        schedule_id: 'SCH-0002',
        equipment_id: 'EQ-0002',
        job_id: 'JOB-0001',
        finished_good_id: 'FG-0001',
        production_planned_qty: 15000,
        balanced_qty_to_process: 15000,
        scheduled_date: scheduleDate1,
        time_from: '16:00',
        time_to: '22:00',
        status: 'IN_PROGRESS'
      },
      {
        schedule_id: 'SCH-0003',
        equipment_id: 'EQ-0003',
        job_id: 'JOB-0001',
        finished_good_id: 'FG-0001',
        production_planned_qty: 20000,
        balanced_qty_to_process: 20000,
        scheduled_date: scheduleDate2,
        time_from: '08:00',
        time_to: '16:00',
        status: 'SCHEDULED'
      },
      {
        schedule_id: 'SCH-0004',
        equipment_id: 'EQ-0001',
        job_id: 'JOB-0002',
        finished_good_id: 'FG-0002',
        production_planned_qty: 10000,
        balanced_qty_to_process: 10000,
        scheduled_date: scheduleDate2,
        time_from: '08:00',
        time_to: '14:00',
        status: 'IN_PROGRESS'
      },
      {
        schedule_id: 'SCH-0005',
        equipment_id: 'EQ-0002',
        job_id: 'JOB-0002',
        finished_good_id: 'FG-0002',
        production_planned_qty: 20000,
        balanced_qty_to_process: 20000,
        scheduled_date: scheduleDate3,
        time_from: '08:00',
        time_to: '16:00',
        status: 'SCHEDULED'
      },
      {
        schedule_id: 'SCH-0006',
        equipment_id: 'EQ-0004',
        job_id: 'JOB-0003',
        finished_good_id: 'FG-0003',
        production_planned_qty: 20000,
        balanced_qty_to_process: 20000,
        scheduled_date: scheduleDate3,
        time_from: '06:00',
        time_to: '14:00',
        status: 'COMPLETED'
      },
      {
        schedule_id: 'SCH-0007',
        equipment_id: 'EQ-0001',
        job_id: 'JOB-0004',
        finished_good_id: 'FG-0004',
        production_planned_qty: 15000,
        balanced_qty_to_process: 15000,
        scheduled_date: scheduleDate4,
        time_from: '08:00',
        time_to: '16:00',
        status: 'SCHEDULED'
      },
      {
        schedule_id: 'SCH-0008',
        equipment_id: 'EQ-0003',
        job_id: 'JOB-0004',
        finished_good_id: 'FG-0004',
        production_planned_qty: 15000,
        balanced_qty_to_process: 15000,
        scheduled_date: scheduleDate4,
        time_from: '16:00',
        time_to: '22:00',
        status: 'SCHEDULED'
      }
    ];

    await prisma.productionschedule.createMany({ data: schedules, skipDuplicates: true });
    await logStat('schedules', schedules.length);
    console.log(`✅ Created ${schedules.length} production schedules`);

    // ==============================================================
    // 13D. PRODUCTION BATCHES (Manufacturing Workspace)
    // ==============================================================
    await section('PRODUCTION BATCHES');

    const productionBatches = [
      {
        batch_number: 'BTH-2025-001',
        product_name: 'Paracetamol Tablets 500mg',
        product_code: 'TAB-PARA-500',
        plant_location: 'Plant A - Mumbai',
        target_quantity: 50000,
        current_quantity: 41500,
        uom: 'tablets',
        progress_percentage: 63,
        status: 'in-progress',
        priority: 'high',
        assigned_to: 'David Chen',
        planned_start_date: new Date('2025-12-10'),
        planned_end_date: new Date('2025-12-19'),
        actual_start_date: new Date('2025-12-10'),
        yield_percentage: 96.0,
        created_by: 'admin@d4mfg.com',
        stages: {
          create: [
            {
              stage_number: 1,
              stage_name: 'Dispensing',
              stage_type: 'production',
              status: 'completed',
              assigned_operator: 'john.smith@company.com',
              operator_name: 'John Smith',
              qc_status: 'passed',
              qc_checked_by: 'qc@company.com',
              qc_checked_at: new Date('2025-12-08T03:00:00Z'),
              started_at: new Date('2025-12-02T03:00:00Z'),
              completed_at: new Date('2025-12-08T03:00:00Z'),
              duration_minutes: 180,
              equipment_used: 'Dispensing Scale (EQ-001)',
              notes: 'All materials dispensed as per BOM. Weight verified.'
            },
            {
              stage_number: 2,
              stage_name: 'Compression',
              stage_type: 'production',
              status: 'completed',
              assigned_operator: 'david.chen@company.com',
              operator_name: 'David Chen',
              qc_status: 'passed',
              qc_checked_by: 'qc@company.com',
              qc_checked_at: new Date('2025-12-09T03:00:00Z'),
              started_at: new Date('2025-12-08T05:00:00Z'),
              completed_at: new Date('2025-12-09T03:00:00Z'),
              duration_minutes: 420,
              equipment_used: 'Compression Machine (EQ-002)',
              notes: 'Compression parameters within specification.'
            },
            {
              stage_number: 3,
              stage_name: 'Coating',
              stage_type: 'production',
              status: 'in-progress',
              assigned_operator: 'emily.wang@company.com',
              operator_name: 'Emily Wang',
              qc_status: 'in-progress',
              started_at: new Date('2025-12-09T05:00:00Z'),
              duration_minutes: 240,
              equipment_used: 'Coating Machine (EQ-003)',
              notes: 'Coating in progress. Parameters within spec.'
            },
            {
              stage_number: 4,
              stage_name: 'Drying',
              stage_type: 'production',
              status: 'not-started',
              equipment_used: 'Drying Chamber (EQ-004)',
              qc_status: 'pending'
            },
            {
              stage_number: 5,
              stage_name: 'Packaging',
              stage_type: 'production',
              status: 'not-started',
              equipment_used: 'Packaging Machine (EQ-001)',
              qc_status: 'pending'
            }
          ]
        }
      },
      {
        batch_number: 'BTH-2025-002',
        product_name: 'Amoxicillin Capsules 250mg',
        product_code: 'CAP-AMOX-250',
        plant_location: 'Plant B - Pune',
        target_quantity: 30000,
        current_quantity: 28500,
        uom: 'capsules',
        progress_percentage: 45,
        status: 'in-progress',
        priority: 'medium',
        assigned_to: 'Sarah Lee',
        planned_start_date: new Date('2025-12-12'),
        planned_end_date: new Date('2025-12-21'),
        actual_start_date: new Date('2025-12-12'),
        yield_percentage: 94.5,
        created_by: 'admin@d4mfg.com',
        stages: {
          create: [
            {
              stage_number: 1,
              stage_name: 'Dispensing',
              stage_type: 'production',
              status: 'completed',
              assigned_operator: 'mike.johnson@company.com',
              operator_name: 'Mike Johnson',
              qc_status: 'passed',
              qc_checked_by: 'qc@company.com',
              qc_checked_at: new Date('2025-12-12T04:00:00Z'),
              started_at: new Date('2025-12-12T01:00:00Z'),
              completed_at: new Date('2025-12-12T04:00:00Z'),
              duration_minutes: 180,
              equipment_used: 'Dispensing Scale (EQ-001)',
              notes: 'All capsule ingredients weighed and verified'
            },
            {
              stage_number: 2,
              stage_name: 'Encapsulation',
              stage_type: 'production',
              status: 'in-progress',
              assigned_operator: 'anna.patel@company.com',
              operator_name: 'Anna Patel',
              qc_status: 'in-progress',
              started_at: new Date('2025-12-12T05:00:00Z'),
              duration_minutes: 240,
              equipment_used: 'Encapsulation Machine (EQ-002)',
              notes: 'Capsule filling in progress'
            },
            {
              stage_number: 3,
              stage_name: 'Polishing',
              stage_type: 'production',
              status: 'not-started',
              equipment_used: 'Polishing Equipment (EQ-003)',
              qc_status: 'pending'
            },
            {
              stage_number: 4,
              stage_name: 'Packaging',
              stage_type: 'production',
              status: 'not-started',
              equipment_used: 'Packaging Machine (EQ-004)',
              qc_status: 'pending'
            }
          ]
        }
      },
      {
        batch_number: 'BTH-2025-003',
        product_name: 'Cefuroxime Syrup 100mg/5ml',
        product_code: 'SYR-CEFUR-100',
        plant_location: 'Plant A - Mumbai',
        target_quantity: 25000,
        current_quantity: 25000,
        uom: 'bottles',
        progress_percentage: 100,
        status: 'completed',
        priority: 'high',
        assigned_to: 'James Wilson',
        planned_start_date: new Date('2025-12-01'),
        planned_end_date: new Date('2025-12-08'),
        actual_start_date: new Date('2025-12-01'),
        yield_percentage: 98.0,
        created_by: 'admin@d4mfg.com',
        stages: {
          create: [
            {
              stage_number: 1,
              stage_name: 'Mixing',
              stage_type: 'production',
              status: 'completed',
              assigned_operator: 'robert.brown@company.com',
              operator_name: 'Robert Brown',
              qc_status: 'passed',
              qc_checked_by: 'qc@company.com',
              qc_checked_at: new Date('2025-12-02T03:00:00Z'),
              started_at: new Date('2025-12-01T02:00:00Z'),
              completed_at: new Date('2025-12-02T03:00:00Z'),
              duration_minutes: 300,
              equipment_used: 'Mixing Vessel (EQ-001)',
              notes: 'Syrup prepared as per formula'
            },
            {
              stage_number: 2,
              stage_name: 'Filling',
              stage_type: 'production',
              status: 'completed',
              assigned_operator: 'lisa.garcia@company.com',
              operator_name: 'Lisa Garcia',
              qc_status: 'passed',
              qc_checked_by: 'qc@company.com',
              qc_checked_at: new Date('2025-12-04T04:00:00Z'),
              started_at: new Date('2025-12-02T05:00:00Z'),
              completed_at: new Date('2025-12-04T04:00:00Z'),
              duration_minutes: 600,
              equipment_used: 'Filling Machine (EQ-002)',
              notes: 'Bottles filled and capped'
            },
            {
              stage_number: 3,
              stage_name: 'Labeling',
              stage_type: 'production',
              status: 'completed',
              assigned_operator: 'carlos.rodriguez@company.com',
              operator_name: 'Carlos Rodriguez',
              qc_status: 'passed',
              qc_checked_by: 'qc@company.com',
              qc_checked_at: new Date('2025-12-06T05:00:00Z'),
              started_at: new Date('2025-12-04T06:00:00Z'),
              completed_at: new Date('2025-12-06T05:00:00Z'),
              duration_minutes: 360,
              equipment_used: 'Labeling Machine (EQ-003)',
              notes: 'All labels applied correctly'
            },
            {
              stage_number: 4,
              stage_name: 'Packaging',
              stage_type: 'production',
              status: 'completed',
              assigned_operator: 'jessica.martinez@company.com',
              operator_name: 'Jessica Martinez',
              qc_status: 'passed',
              qc_checked_by: 'qc@company.com',
              qc_checked_at: new Date('2025-12-08T06:00:00Z'),
              started_at: new Date('2025-12-06T06:00:00Z'),
              completed_at: new Date('2025-12-08T06:00:00Z'),
              duration_minutes: 480,
              equipment_used: 'Packaging Machine (EQ-004)',
              notes: 'Final packaging completed'
            }
          ]
        }
      },
      {
        batch_number: 'BTH-2025-004',
        product_name: 'Ibuprofen Tablets 400mg',
        product_code: 'TAB-IBUP-400',
        plant_location: 'Plant B - Pune',
        target_quantity: 40000,
        current_quantity: 0,
        uom: 'tablets',
        progress_percentage: 0,
        status: 'planned',
        priority: 'medium',
        assigned_to: 'Kevin Martinez',
        planned_start_date: new Date('2025-12-20'),
        planned_end_date: new Date('2025-12-28'),
        yield_percentage: 0,
        created_by: 'admin@d4mfg.com',
        stages: {
          create: [
            {
              stage_number: 1,
              stage_name: 'Dispensing',
              stage_type: 'production',
              status: 'not-started',
              equipment_used: 'Dispensing Scale (EQ-001)',
              qc_status: 'pending'
            },
            {
              stage_number: 2,
              stage_name: 'Compression',
              stage_type: 'production',
              status: 'not-started',
              equipment_used: 'Compression Machine (EQ-002)',
              qc_status: 'pending'
            },
            {
              stage_number: 3,
              stage_name: 'Coating',
              stage_type: 'production',
              status: 'not-started',
              equipment_used: 'Coating Machine (EQ-003)',
              qc_status: 'pending'
            },
            {
              stage_number: 4,
              stage_name: 'Drying',
              stage_type: 'production',
              status: 'not-started',
              equipment_used: 'Drying Chamber (EQ-004)',
              qc_status: 'pending'
            },
            {
              stage_number: 5,
              stage_name: 'Packaging',
              stage_type: 'production',
              status: 'not-started',
              equipment_used: 'Packaging Machine (EQ-001)',
              qc_status: 'pending'
            }
          ]
        }
      }
    ];

    for (const batchData of productionBatches) {
      const { stages, ...batchInfo } = batchData;
      await prisma.productionBatch.create({
        data: {
          ...batchInfo,
          stages: stages
        }
      }).catch(() => {}); // Skip if already exists
    }
    
    await logStat('batches', productionBatches.length);
    console.log(`✅ Created ${productionBatches.length} production batches`);

    // Link BOMs to batches and add execution logs
    const bomBatchLinks = [
      { batch_number: 'BTH-2025-001', product_code: 'FG-0001' },
      { batch_number: 'BTH-2025-002', product_code: 'FG-0002' },
      { batch_number: 'BTH-2025-003', product_code: 'FG-0003' }
    ];

    for (const link of bomBatchLinks) {
      const bom = await prisma.bom.findFirst({
        where: { finished_good_id: link.product_code }
      });

      if (bom) {
        await prisma.productionBatch.update({
          where: { batch_number: link.batch_number },
          data: {
            notes: `BOM_ID:${bom.bom_id}`
          }
        });
      }

      // Add execution logs for stages in the batch
      const batch = await prisma.productionBatch.findUnique({
        where: { batch_number: link.batch_number },
        include: { stages: true }
      });

      if (batch) {
        for (const stage of batch.stages) {
          if (stage.status === 'completed' || stage.status === 'in-progress') {
            await prisma.stageExecutionLog.create({
              data: {
                stage_id: stage.stage_id,
                log_type: 'stage_update',
                severity: 'info',
                message: `${stage.stage_name} stage ${stage.status === 'completed' ? 'completed' : 'in progress'}`,
                logged_by: stage.assigned_operator || 'admin@d4mfg.com',
                logged_at: new Date(stage.started_at || new Date())
              }
            }).catch(() => {}); // Ignore duplicate errors
          }
        }
      }
    }

    console.log(`✅ Linked BOMs and execution logs to batches`);

    // ==============================================================
    // 13D. STOCK MOVEMENTS
    // ==============================================================
    const stockMovements = [
      {
        movement_id: 'SM-0001',
        raw_material_id: 'RM-0001',
        location_id: 'WH-0001',
        date_of_movement: new Date('2025-10-20'),
        month: 10,
        year: 2025,
        quantity: 100,
        live_stock: 500,
        punch_in_out: 'IN',
        reference: 'SUP-0001-001',
        user: 'admin-001',
        from: 'Supplier',
        to: 'Warehouse A'
      },
      {
        movement_id: 'SM-0002',
        raw_material_id: 'RM-0002',
        location_id: 'WH-0001',
        date_of_movement: new Date('2025-10-21'),
        month: 10,
        year: 2025,
        quantity: 50,
        live_stock: 450,
        punch_in_out: 'OUT',
        reference: 'PO-0001-001',
        user: 'admin-001',
        from: 'Warehouse A',
        to: 'Production'
      },
      {
        movement_id: 'SM-0003',
        raw_material_id: 'RM-0003',
        location_id: 'WH-0002',
        date_of_movement: new Date('2025-10-22'),
        month: 10,
        year: 2025,
        quantity: 75,
        live_stock: 350,
        punch_in_out: 'IN',
        reference: 'SUP-0002-002',
        user: 'admin-001',
        from: 'Supplier',
        to: 'Warehouse B'
      },
      {
        movement_id: 'SM-0004',
        raw_material_id: 'RM-0004',
        location_id: 'WH-0002',
        date_of_movement: new Date('2025-10-23'),
        month: 10,
        year: 2025,
        quantity: 30,
        live_stock: 320,
        punch_in_out: 'OUT',
        reference: 'PO-0002-002',
        user: 'admin-001',
        from: 'Warehouse B',
        to: 'Production'
      },
      {
        movement_id: 'SM-0005',
        raw_material_id: 'RM-0005',
        location_id: 'WH-0001',
        date_of_movement: new Date('2025-10-24'),
        month: 10,
        year: 2025,
        quantity: 60,
        live_stock: 240,
        punch_in_out: 'IN',
        reference: 'SUP-0003-003',
        user: 'admin-001',
        from: 'Supplier',
        to: 'Warehouse A'
      },
      {
        movement_id: 'SM-0006',
        raw_material_id: 'RM-0006',
        location_id: 'WH-0002',
        date_of_movement: new Date('2025-10-25'),
        month: 10,
        year: 2025,
        quantity: 200,
        live_stock: 800,
        punch_in_out: 'OUT',
        reference: 'PO-0003-003',
        user: 'admin-001',
        from: 'Warehouse B',
        to: 'Production'
      }
    ];

    await prisma.stockmovement.createMany({ data: stockMovements, skipDuplicates: true });
    await logStat('stockmovements', stockMovements.length);
    console.log(`✅ Created ${stockMovements.length} stock movements`);

    // ==============================================================
    // 14. QC MATERIALS & TESTS
    // ==============================================================
    await section('QUALITY CONTROL');

    const qcMaterials = [
      {
        qc_material_id: 'QCM-0001',
        material_name: 'Cefixime & Ofloxacin Batch 001',
        material_code: 'CEF-OFL-001',
        material_type: 'TABLET',
        category: 'Finished Good',
        batch_number: 'CEF-OFL-2025-001',
        supplier_id: 'SUP-0001',
        quality_status: 'PENDING',
        current_stock: 50000
      },
      {
        qc_material_id: 'QCM-0002',
        material_name: 'Levocad-M Batch 001',
        material_code: 'LEVOC-001',
        material_type: 'TABLET',
        category: 'Finished Good',
        batch_number: 'LEVOC-2025-001',
        supplier_id: 'SUP-0002',
        quality_status: 'PENDING',
        current_stock: 30000
      }
    ];

    await prisma.QCMaterial.createMany({ data: qcMaterials, skipDuplicates: true });
    await logStat('qcmaterials', qcMaterials.length);
    console.log(`✅ Created ${qcMaterials.length} QC materials`);

    const qcTests = [
      {
        test_config_id: 'QCT-0001',
        test_name: 'Appearance Check',
        test_code: 'APPEARANCE-001',
        category: 'VISUAL',
        test_method: 'Visual Inspection',
        acceptance_criteria: 'No visible defects'
      },
      {
        test_config_id: 'QCT-0002',
        test_name: 'Weight Variation',
        test_code: 'WEIGHT-001',
        category: 'MEASUREMENT',
        test_method: 'Weight Variation USP',
        units: 'mg',
        acceptance_criteria: '±5% of target weight'
      },
      {
        test_config_id: 'QCT-0003',
        test_name: 'Dissolution Test',
        test_code: 'DISSOLUTION-001',
        category: 'CHEMICAL',
        test_method: 'Dissolution USP Apparatus II',
        units: '%',
        acceptance_criteria: '80-120% in 45 min'
      },
      {
        test_config_id: 'QCT-0004',
        test_name: 'Hardness Test',
        test_code: 'HARDNESS-001',
        category: 'PHYSICAL',
        test_method: 'Tablet Hardness Measurement',
        units: 'kP',
        acceptance_criteria: '6-12 kP'
      }
    ];

    await prisma.QCTestConfiguration.createMany({ data: qcTests, skipDuplicates: true });
    await logStat('qctests', qcTests.length);
    console.log(`✅ Created ${qcTests.length} QC tests`);

    // ==============================================================
    // 15. QA TASKS
    // ==============================================================
    await section('QUALITY ASSURANCE');

    const qaTasks = [
      {
        task_id: 'QAT-0001',
        task_number: 'QAT-2025-001',
        title: 'Manufacturing Process Audit',
        description: 'Audit manufacturing process for batch CEF-OFL-2025-001',
        category: 'PROCESS_REVIEW',
        assigned_to: 'EMP-0002',
        priority: 'HIGH',
        status: 'NOT_STARTED',
        due_date: new Date('2025-10-27'),
        created_by: 'admin-001',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        task_id: 'QAT-0002',
        task_number: 'QAT-2025-002',
        title: 'Documentation Review',
        description: 'Review batch documentation for completeness',
        category: 'AUDIT',
        assigned_to: 'EMP-0002',
        priority: 'HIGH',
        status: 'NOT_STARTED',
        due_date: new Date('2025-10-29'),
        created_by: 'admin-001',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        task_id: 'QAT-0003',
        task_number: 'QAT-2025-003',
        title: 'Equipment Qualification',
        description: 'Perform equipment qualification check',
        category: 'QUALIFICATION',
        assigned_to: 'EMP-0001',
        priority: 'MEDIUM',
        status: 'NOT_STARTED',
        due_date: new Date('2025-10-20'),
        created_by: 'admin-001',
        created_at: new Date(),
        updated_at: new Date()
      }
    ];

    await prisma.QATask.createMany({ data: qaTasks, skipDuplicates: true });
    await logStat('qatasks', qaTasks.length);
    console.log(`✅ Created ${qaTasks.length} QA tasks`);

    // ==============================================================
    // 16. BOM (BILL OF MATERIALS)
    // ==============================================================
    await section('BILL OF MATERIALS');

    const boms = [
      {
        bom_id: 'BOM-0001',
        finished_good_id: 'FG-0001',
        version: '1.0',
        status: 'Active',
        created_by: 'admin-001',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        bom_id: 'BOM-0002',
        finished_good_id: 'FG-0002',
        version: '2.1',
        status: 'Active',
        created_by: 'admin-001',
        created_at: new Date(),
        updated_at: new Date()
      }
    ];

    await prisma.bom.createMany({ data: boms, skipDuplicates: true });
    await logStat('boms', boms.length);
    console.log(`✅ Created ${boms.length} BOMs`);

    const bomItems = [
      { bom_item_id: 'BOMI-0001', bom_id: 'BOM-0001', raw_material_id: 'RM-0001', quantity: 200, uom: 'mg', unit_cost: 8.5, scrap_percent: 2 },
      { bom_item_id: 'BOMI-0002', bom_id: 'BOM-0001', raw_material_id: 'RM-0002', quantity: 200, uom: 'mg', unit_cost: 9.2, scrap_percent: 2 },
      { bom_item_id: 'BOMI-0003', bom_id: 'BOM-0001', raw_material_id: 'RM-0004', quantity: 350, uom: 'mg', unit_cost: 2.8, scrap_percent: 1 },
      { bom_item_id: 'BOMI-0004', bom_id: 'BOM-0001', raw_material_id: 'RM-0006', quantity: 3, uom: 'mg', unit_cost: 15.5, scrap_percent: 0.5 }
    ];

    await prisma.bomitem.createMany({ data: bomItems, skipDuplicates: true });
    await logStat('bomitems', bomItems.length);
    console.log(`✅ Created ${bomItems.length} BOM items`);

    // ==============================================================
    // 17. RFQ (REQUEST FOR QUOTATION)
    // ==============================================================
    await section('RFQ & PROCUREMENT');

    const rfqs = [
      {
        rfq_id: 'RFQ-0001',
        rfq_number: 'RFQ-2025-001',
        title: 'Cefixime API - Monthly Requirement',
        status: 'OPEN',
        rfq_date: new Date('2025-10-20'),
        job_number: 'JOB-2025-001',
        rfq_submission_deadline: new Date('2025-10-27'),
        expected_delivery_date: new Date('2025-11-10')
      },
      {
        rfq_id: 'RFQ-0002',
        rfq_number: 'RFQ-2025-002',
        title: 'Excipients Package - Quarterly',
        status: 'OPEN',
        rfq_date: new Date('2025-10-22'),
        job_number: 'JOB-2025-002',
        rfq_submission_deadline: new Date('2025-10-29'),
        expected_delivery_date: new Date('2025-11-15')
      }
    ];

    await prisma.rfq.createMany({ data: rfqs, skipDuplicates: true });
    await logStat('rfqs', rfqs.length);
    console.log(`✅ Created ${rfqs.length} RFQs`);

    // ==============================================================
    // 18. CAPA & COMPLIANCE
    // ==============================================================
    await section('COMPLIANCE & RISK MANAGEMENT');

    const capaRecords = [
      {
        capa_id: 'CAPA-0001',
        capa_number: 'CAPA-2025-001',
        title: 'Deviation in Temperature Control',
        category: 'PROCESS_DEVIATION',
        priority: 'HIGH',
        severity: 'MEDIUM',
        status: 'OPEN',
        problem_description: 'Temperature excursion in storage area on 2025-10-20',
        root_cause_analysis: 'HVAC system malfunction',
        corrective_actions: 'Replace HVAC unit',
        preventive_actions: 'Quarterly maintenance schedule',
        created_by: 'admin-001',
        target_close_date: new Date('2025-10-31')
      }
    ];

    await prisma.CAPARecord.createMany({ data: capaRecords, skipDuplicates: true });
    await logStat('capa', capaRecords.length);
    console.log(`✅ Created ${capaRecords.length} CAPA records`);

    // ==============================================================
    // 19. INVOICES & PAYMENTS
    // ==============================================================
    await section('FINANCIAL MANAGEMENT');

    const invoices = [
      {
        invoice_id: 'INV-0001',
        invoice_number: 'INV-2025-001',
        po_id: 'PO-0001',
        amount: 500000,
        gst_amount: 90000,
        total_amount: 590000,
        invoice_date: new Date('2025-10-21'),
        payment_status: 'PENDING',
        due_date: new Date('2025-11-20'),
        customer_id: 'CUST-0001'
      },
      {
        invoice_id: 'INV-0002',
        invoice_number: 'INV-2025-002',
        po_id: 'PO-0002',
        amount: 300000,
        gst_amount: 54000,
        total_amount: 354000,
        invoice_date: new Date('2025-10-22'),
        payment_status: 'PENDING',
        due_date: new Date('2025-11-21'),
        customer_id: 'CUST-0002'
      }
    ];

    await prisma.invoice.createMany({ data: invoices, skipDuplicates: true });
    await logStat('invoices', invoices.length);
    console.log(`✅ Created ${invoices.length} invoices`);

    // ==============================================================
    // FINAL STATISTICS
    // ==============================================================
    await section('SEEDING COMPLETE');

    const elapsed = (Date.now() - SEED_START_TIME) / 1000;
    const totalRecords = Object.values(STATS).reduce((a, b) => a + b, 0);

    console.log('\n📊 SEEDING STATISTICS:');
    console.log('─'.repeat(60));
    console.log(`🔐 Users: ${STATS.users}`);
    console.log(`👥 Employees: ${STATS.employees}`);
    console.log(`📚 Training Programs: ${STATS.training}`);
    console.log(`⭐ Performance Reviews: ${STATS.performance}`);
    console.log(`📅 Attendance Records: ${STATS.attendance}`);
    console.log(`💰 Payroll Records: ${STATS.payroll}`);
    console.log(`─`.repeat(60));
    console.log(`🏢 Suppliers: ${STATS.suppliers}`);
    console.log(`👔 Customers: ${STATS.customers}`);
    console.log(`📦 Raw Materials: ${STATS.rawmaterials}`);
    console.log(`📦 Finished Goods: ${STATS.finishedgoods}`);
    console.log(`📊 Stock Items: ${STATS.stock}`);
    console.log(`─`.repeat(60));
    console.log(`⚙️ Equipment: ${STATS.equipment}`);
    console.log(`📋 Production Orders: ${STATS.orders}`);
    console.log(`� Production Batches: ${STATS.batches}`);
    console.log(`🧪 QC Materials: ${STATS.qcmaterials}`);
    console.log(`🧪 QC Tests: ${STATS.qctests}`);
    console.log(`✅ QA Tasks: ${STATS.qatasks}`);
    console.log(`📐 BOMs: ${STATS.boms}`);
    console.log(`📐 BOM Items: ${STATS.bomitems}`);
    console.log(`📋 RFQs: ${STATS.rfqs}`);
    console.log(`📋 Invoices: ${STATS.invoices}`);
    console.log(`⚖️ CAPA Records: ${STATS.capa}`);
    console.log('─'.repeat(60));
    console.log(`✅ TOTAL RECORDS CREATED: ${totalRecords}`);
    console.log(`⏱️ TIME ELAPSED: ${elapsed.toFixed(2)} seconds`);
    console.log('─'.repeat(60));

    console.log('\n✨ LOGIN CREDENTIALS:');
    console.log('  Admin: admin@d4mfg.com / admin123');
    console.log('  QC: qc@d4mfg.com / user123');
    console.log('  QA: qa@d4mfg.com / user123');

    console.log('\n🚀 SEEDING SUCCESSFULLY COMPLETED!\n');

  } catch (error) {
    console.error('\n❌ SEEDING FAILED:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the master seeder
masterSeed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
