import pkg from '@prisma/client';

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

async function seedARAPData() {
  console.log('🌱 Seeding Accounts Receivable and Payable data...');
  
  try {
    // ========== SALES INVOICES (AR) ==========
    const customers = [
      { id: 'CUST001', name: 'Pharma Corp India', email: 'accounts@pharmacorp.com', phone: '9876543210' },
      { id: 'CUST002', name: 'Health Supplies Ltd', email: 'billing@healthsupplies.com', phone: '9123456789' },
      { id: 'CUST003', name: 'Wellness Distributors', email: 'ap@wellnessdist.com', phone: '9234567891' },
    ];
    
    const salesInvoices = [
      {
        sales_invoice_id: 'SI-001',
        invoice_number: 'INV-2025-001',
        invoice_date: new Date('2025-01-01'),
        due_date: new Date('2025-02-01'),
        customer_id: customers[0].id,
        customer_name: customers[0].name,
        customer_email: customers[0].email,
        customer_phone: customers[0].phone,
        invoice_amount: 150000,
        tax_amount: 27000,
        discount_amount: 5000,
        total_amount: 172000,
        amount_due: 172000,
        amount_paid: 0,
        status: 'SENT',
        payment_status: 'UNPAID',
        description: 'Monthly supply of pharmaceutical products',
        created_by: 'admin',
        sent_date: new Date('2025-01-02'),
      },
      {
        sales_invoice_id: 'SI-002',
        invoice_number: 'INV-2025-002',
        invoice_date: new Date('2025-01-05'),
        due_date: new Date('2025-02-05'),
        customer_id: customers[1].id,
        customer_name: customers[1].name,
        customer_email: customers[1].email,
        customer_phone: customers[1].phone,
        invoice_amount: 85000,
        tax_amount: 15300,
        discount_amount: 0,
        total_amount: 100300,
        amount_due: 50300,
        amount_paid: 50000,
        status: 'PARTIALLY_PAID',
        payment_status: 'PARTIALLY_PAID',
        description: 'Medical equipment and supplies',
        created_by: 'admin',
        sent_date: new Date('2025-01-05'),
        paid_date: new Date('2025-01-15'),
      },
      {
        sales_invoice_id: 'SI-003',
        invoice_number: 'INV-2025-003',
        invoice_date: new Date('2024-12-20'),
        due_date: new Date('2025-01-20'),
        customer_id: customers[2].id,
        customer_name: customers[2].name,
        customer_email: customers[2].email,
        customer_phone: customers[2].phone,
        invoice_amount: 200000,
        tax_amount: 36000,
        discount_amount: 10000,
        total_amount: 226000,
        amount_due: 226000,
        amount_paid: 0,
        status: 'SENT',
        payment_status: 'UNPAID',
        description: 'Q4 bulk order shipment',
        created_by: 'admin',
        sent_date: new Date('2024-12-20'),
      },
      {
        sales_invoice_id: 'SI-004',
        invoice_number: 'INV-2025-004',
        invoice_date: new Date('2025-01-10'),
        due_date: new Date('2025-02-10'),
        customer_id: customers[0].id,
        customer_name: customers[0].name,
        customer_email: customers[0].email,
        customer_phone: customers[0].phone,
        invoice_amount: 120000,
        tax_amount: 21600,
        discount_amount: 0,
        total_amount: 141600,
        amount_due: 0,
        amount_paid: 141600,
        status: 'PAID',
        payment_status: 'PAID',
        description: 'Special order - API products',
        created_by: 'admin',
        sent_date: new Date('2025-01-10'),
        paid_date: new Date('2025-01-18'),
      },
      {
        sales_invoice_id: 'SI-005',
        invoice_number: 'INV-2025-005',
        invoice_date: new Date('2024-11-15'),
        due_date: new Date('2024-12-15'),
        customer_id: customers[1].id,
        customer_name: customers[1].name,
        customer_email: customers[1].email,
        customer_phone: customers[1].phone,
        invoice_amount: 95000,
        tax_amount: 17100,
        discount_amount: 0,
        total_amount: 112100,
        amount_due: 112100,
        amount_paid: 0,
        status: 'OVERDUE',
        payment_status: 'UNPAID',
        description: 'November supplies',
        created_by: 'admin',
        sent_date: new Date('2024-11-15'),
      },
    ];
    
    // Seed Sales Invoices
    for (const invoice of salesInvoices) {
      await prisma.SalesInvoice.create({ data: invoice }).catch(() => null);
    }
    console.log('✅ Sales Invoices seeded');
    
    // ========== AR PAYMENTS ==========
    const arPayments = [
      {
        ar_payment_id: 'ARP-001',
        sales_invoice_id: 'SI-002',
        payment_number: 'PAY-AR-001',
        payment_date: new Date('2025-01-15'),
        payment_method: 'BANK_TRANSFER',
        payment_amount: 50000,
        currency: 'INR',
        reference_number: 'TXN-2025-001',
        status: 'COMPLETED',
        created_by: 'admin',
      },
      {
        ar_payment_id: 'ARP-002',
        sales_invoice_id: 'SI-004',
        payment_number: 'PAY-AR-002',
        payment_date: new Date('2025-01-18'),
        payment_method: 'BANK_TRANSFER',
        payment_amount: 141600,
        currency: 'INR',
        reference_number: 'TXN-2025-002',
        status: 'COMPLETED',
        created_by: 'admin',
      },
    ];
    
    for (const payment of arPayments) {
      await prisma.ARPayment.create({ data: payment }).catch(() => null);
    }
    console.log('✅ AR Payments seeded');
    
    // ========== PURCHASE BILLS (AP) ==========
    const vendors = [
      { id: 'VEND001', name: 'Chemical Solutions Inc', email: 'sales@chemsol.com', phone: '9876543211' },
      { id: 'VEND002', name: 'Premium Reagents Ltd', email: 'billing@premiumreagents.com', phone: '9123456780' },
      { id: 'VEND003', name: 'Global Pharma Supplies', email: 'accounts@globalpharma.com', phone: '9234567892' },
    ];
    
    const purchaseBills = [
      {
        purchase_bill_id: 'PB-001',
        bill_number: 'BILL-2025-001',
        bill_date: new Date('2025-01-02'),
        due_date: new Date('2025-02-02'),
        vendor_id: vendors[0].id,
        vendor_name: vendors[0].name,
        vendor_email: vendors[0].email,
        vendor_phone: vendors[0].phone,
        bill_amount: 75000,
        tax_amount: 13500,
        discount_amount: 2000,
        total_amount: 86500,
        amount_due: 86500,
        amount_paid: 0,
        status: 'RECEIVED',
        payment_status: 'UNPAID',
        purchase_order_number: 'PO-2025-001',
        description: 'Raw materials - Chemicals',
        created_by: 'admin',
        received_date: new Date('2025-01-03'),
      },
      {
        purchase_bill_id: 'PB-002',
        bill_number: 'BILL-2025-002',
        bill_date: new Date('2025-01-08'),
        due_date: new Date('2025-02-08'),
        vendor_id: vendors[1].id,
        vendor_name: vendors[1].name,
        vendor_email: vendors[1].email,
        vendor_phone: vendors[1].phone,
        bill_amount: 120000,
        tax_amount: 21600,
        discount_amount: 0,
        total_amount: 141600,
        amount_due: 70800,
        amount_paid: 70800,
        status: 'PARTIALLY_PAID',
        payment_status: 'PARTIALLY_PAID',
        purchase_order_number: 'PO-2025-002',
        description: 'Laboratory reagents and supplies',
        created_by: 'admin',
        received_date: new Date('2025-01-09'),
        paid_date: new Date('2025-01-20'),
        approved_by: 'manager1',
        approved_date: new Date('2025-01-10'),
      },
      {
        purchase_bill_id: 'PB-003',
        bill_number: 'BILL-2025-003',
        bill_date: new Date('2024-12-25'),
        due_date: new Date('2025-01-25'),
        vendor_id: vendors[2].id,
        vendor_name: vendors[2].name,
        vendor_email: vendors[2].email,
        vendor_phone: vendors[2].phone,
        bill_amount: 180000,
        tax_amount: 32400,
        discount_amount: 5000,
        total_amount: 207400,
        amount_due: 207400,
        amount_paid: 0,
        status: 'APPROVED',
        payment_status: 'UNPAID',
        purchase_order_number: 'PO-2025-003',
        description: 'Quarterly pharmaceutical raw materials',
        created_by: 'admin',
        received_date: new Date('2024-12-26'),
        approved_by: 'manager1',
        approved_date: new Date('2024-12-27'),
      },
      {
        purchase_bill_id: 'PB-004',
        bill_number: 'BILL-2025-004',
        bill_date: new Date('2025-01-03'),
        due_date: new Date('2025-02-03'),
        vendor_id: vendors[0].id,
        vendor_name: vendors[0].name,
        vendor_email: vendors[0].email,
        vendor_phone: vendors[0].phone,
        bill_amount: 95000,
        tax_amount: 17100,
        discount_amount: 0,
        total_amount: 112100,
        amount_due: 0,
        amount_paid: 112100,
        status: 'PAID',
        payment_status: 'PAID',
        purchase_order_number: 'PO-2025-004',
        description: 'Monthly chemical supplies',
        created_by: 'admin',
        received_date: new Date('2025-01-04'),
        paid_date: new Date('2025-01-17'),
        approved_by: 'manager1',
        approved_date: new Date('2025-01-05'),
      },
      {
        purchase_bill_id: 'PB-005',
        bill_number: 'BILL-2024-051',
        bill_date: new Date('2024-11-20'),
        due_date: new Date('2024-12-20'),
        vendor_id: vendors[1].id,
        vendor_name: vendors[1].name,
        vendor_email: vendors[1].email,
        vendor_phone: vendors[1].phone,
        bill_amount: 65000,
        tax_amount: 11700,
        discount_amount: 0,
        total_amount: 76700,
        amount_due: 76700,
        amount_paid: 0,
        status: 'OVERDUE',
        payment_status: 'UNPAID',
        purchase_order_number: 'PO-2024-051',
        description: 'November reagents',
        created_by: 'admin',
        received_date: new Date('2024-11-21'),
      },
    ];
    
    // Seed Purchase Bills
    for (const bill of purchaseBills) {
      await prisma.PurchaseBill.create({ data: bill }).catch(() => null);
    }
    console.log('✅ Purchase Bills seeded');
    
    // ========== AP PAYMENTS ==========
    const apPayments = [
      {
        ap_payment_id: 'APP-001',
        purchase_bill_id: 'PB-002',
        payment_number: 'PAY-AP-001',
        payment_date: new Date('2025-01-20'),
        payment_method: 'BANK_TRANSFER',
        payment_amount: 70800,
        currency: 'INR',
        reference_number: 'TXN-2025-003',
        status: 'COMPLETED',
        created_by: 'admin',
      },
      {
        ap_payment_id: 'APP-002',
        purchase_bill_id: 'PB-004',
        payment_number: 'PAY-AP-002',
        payment_date: new Date('2025-01-17'),
        payment_method: 'BANK_TRANSFER',
        payment_amount: 112100,
        currency: 'INR',
        reference_number: 'TXN-2025-004',
        status: 'COMPLETED',
        created_by: 'admin',
      },
    ];
    
    for (const payment of apPayments) {
      await prisma.APPayment.create({ data: payment }).catch(() => null);
    }
    console.log('✅ AP Payments seeded');
    
    console.log('🎉 AR/AP data seeding completed successfully!');
  } catch (error) {
    console.error('❌ Error seeding AR/AP data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seeder
seedARAPData();
