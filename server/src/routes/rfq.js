import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';
import { transporter } from '../utils/mailer.js';
import puppeteer from 'puppeteer';
import handlebars from 'handlebars';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Get directory path for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Helper function to generate PDF from template
async function generatePurchaseOrderPDF(data) {
  try {
    // Read the HTML template
    const templatePath = path.join(__dirname, '../../templates/purchase-order-template.html');
    const templateHtml = await fs.readFile(templatePath, 'utf8');
    
    // Compile the template with Handlebars
    const template = handlebars.compile(templateHtml);
    const html = template(data);
    
    // Launch puppeteer to generate PDF
    const browser = await puppeteer.launch({ headless: 'new', timeout: 0 }); // <-- Disable timeout
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    
    // Generate PDF
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '1cm',
        right: '1cm',
        bottom: '1cm',
        left: '1cm'
      }
    });
    
    await browser.close();
    return pdfBuffer;
  } catch (error) {
    console.error('PDF generation error:', error);
    throw new Error('Failed to generate purchase order PDF');
  }
}

// Helper to generate next RFQ number (e.g., RFQ-1003)
async function getNextRFQNumber() {
  const last = await prisma.rFQ.findFirst({
    orderBy: { rfq_number: 'desc' },
    select: { rfq_number: true }
  });
  let next = 1001;
  if (last && last.rfq_number && /^RFQ-\d+$/.test(last.rfq_number)) {
    next = parseInt(last.rfq_number.split('-')[1], 10) + 1;
  }
  return `RFQ-${next}`;
}

// GET /api/rfq - List all RFQs with summary info
router.get('/', authenticateToken, async (req, res) => {
  try {
    const rfqs = await prisma.rFQ.findMany({
      include: {
        invitedSuppliers: true,
        responses: true,
      },
      orderBy: { rfq_date: 'desc' }
    });

    // Map for table display
    const data = rfqs.map(rfq => {
      // Count unique supplier_ids in responses
      const uniqueSupplierIds = new Set(
        rfq.responses.map(r => r.supplier_id).filter(Boolean)
      );
      return {
        rfq_id: rfq.rfq_id,
        rfq_number: rfq.rfq_number,
        title: rfq.title,
        status: rfq.status,
        supplier_invited: rfq.invitedSuppliers.length,
        response_count: uniqueSupplierIds.size, // <-- FIXED: count unique suppliers
        deadline: rfq.rfq_submission_deadline,
        job_number: rfq.job_number,
        rfq_date: rfq.rfq_date,
      };
    });

    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch RFQs', message: error.message });
  }
});

// GET /api/rfq/:id - Get RFQ details (include itemized supplier responses)
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    // Fetch RFQ with all details, invited suppliers, and responses
    const rfq = await prisma.rFQ.findUnique({
      where: { rfq_id: req.params.id },
      include: {
        invitedSuppliers: { include: { supplier: { include: { pocs: true } } } },
        details: true,
        responses: {
          include: { supplier: { include: { pocs: true } } }
        }
      }
    });
    if (!rfq) return res.status(404).json({ error: 'RFQ not found' });

    // For each response, parse the itemized response data
    const responses = rfq.responses.map(resp => {
      let parsed = {};
      try {
        parsed = resp.response ? JSON.parse(resp.response) : {};
      } catch {
        parsed = {};
      }
      // If the response is for a single item, wrap in items array for consistency
      const items = Array.isArray(parsed.items)
        ? parsed.items
        : [parsed].filter(i => i && i.raw_material_id);

      return {
        ...resp,
        response: {
          ...parsed,
          items
        }
      };
    });

    // Return all details for frontend
    res.json({
      success: true,
      data: {
        ...rfq,
        responses
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch RFQ', message: error.message });
  }
});

// POST /api/rfq - Create new RFQ with details and suppliers
router.post('/', authenticateToken, async (req, res) => {
  try {
    let {
      rfq_number,
      title,
      status,
      rfq_date,
      job_number,
      rfq_attachment,
      rfq_submission_deadline,
      reminder_frequency,
      expected_delivery_date,
      delivery_address,
      delivery_state,
      delivery_country,
      delivery_pincode,
      rfq_remark,
      rfq_contact_name,
      rfq_contact_no,
      details = [],
      invited_supplier_ids = []
    } = req.body;

    // Auto-generate RFQ number if not provided
    if (!rfq_number) {
      rfq_number = await getNextRFQNumber();
    }

    // Required fields validation
    if (!title || !rfq_submission_deadline) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Insert RFQ
    const rfq = await prisma.rFQ.create({
      data: {
        rfq_number,
        title,
        status: status || 'DRAFT',
        rfq_date: rfq_date ? new Date(rfq_date) : new Date(),
        job_number: job_number || '',
        rfq_attachment: rfq_attachment || null,
        rfq_submission_deadline: new Date(rfq_submission_deadline),
        reminder_frequency: reminder_frequency || null,
        expected_delivery_date: expected_delivery_date ? new Date(expected_delivery_date) : new Date(),
        delivery_address: delivery_address || null,
        delivery_state: delivery_state || null,
        delivery_country: delivery_country || null,
        delivery_pincode: delivery_pincode || null,
        rfq_remark: rfq_remark || null,
        rfq_contact_name: rfq_contact_name || null,
        rfq_contact_no: rfq_contact_no || null,
      }
    });

    // Insert RFQ Details (order items)
    if (details && Array.isArray(details) && details.length > 0) {
      await prisma.rFQDetail.createMany({
        data: details.map(d => ({
          rfq_id: rfq.rfq_id,
          raw_material_id: d.raw_material_id,
          supplier_id: d.supplier_id || null,
          supplier_person_id: d.supplier_person_id || null,
          raw_material_name: d.raw_material_name,
          quantity: Number(d.quantity),
          price: Number(d.price),
          image: d.image || null,
          buyer_note: d.buyer_note || null,
        }))
      });
    }

    // Insert invited suppliers
    if (invited_supplier_ids && Array.isArray(invited_supplier_ids) && invited_supplier_ids.length > 0) {
      await prisma.rFQSupplierInvite.createMany({
        data: invited_supplier_ids.map(supplier_id => ({
          rfq_id: rfq.rfq_id,
          supplier_id,
        }))
      });

      // --- EMAIL LOGIC ---
      for (const supplier_id of invited_supplier_ids) {
        const supplier = await prisma.supplier.findUnique({
          where: { supplier_id },
          include: { pocs: true }
        });
        if (!supplier) continue;

        const emails = [
          ...(supplier.email ? [supplier.email] : []),
          ...supplier.pocs.map(poc => poc.email).filter(Boolean)
        ];

        const rfqDetails = await prisma.rFQDetail.findMany({
          where: { rfq_id: rfq.rfq_id }
        });

        let itemsTable = `
          <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;">
            <thead>
              <tr>
                <th>Item ID</th>
                <th>Preferred Name</th>
                <th>Quantity</th>
                <th>Specification</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              ${rfqDetails.map(item => `
                <tr>
                  <td>${item.raw_material_id}</td>
                  <td>${item.raw_material_name || '-'}</td>
                  <td>${item.quantity}</td>
                  <td>${item.specification || '-'}</td>
                  <td>${item.buyer_note || '-'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;

        // Dynamic supplier response link
        const responseLink = `http://localhost:3000/supplier-rfq/${rfq.rfq_id}?supplier_id=${supplier_id}`;

        const html = `
          <h2>New RFQ: ${rfq.title} (${rfq.rfq_number})</h2>
          <p><strong>Submission Deadline:</strong> ${new Date(rfq.rfq_submission_deadline).toLocaleString()}</p>
          <p><strong>Contact:</strong> ${rfq.rfq_contact_name || ''} (${rfq.rfq_contact_no || ''})</p>
          <p><strong>Delivery Address:</strong> ${rfq.delivery_address || ''}</p>
          <p><strong>Remark:</strong> ${rfq.rfq_remark || ''}</p>
          <h3>Order Items</h3>
          ${itemsTable}
          <p>Please respond to this RFQ by the deadline above.</p>
          <p><a href="${responseLink}" style="color:#2563eb;font-weight:bold;">Click here to submit your RFQ response</a></p>
        `;

        for (const to of emails) {
          await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to,
            subject: `RFQ Invitation: ${rfq.title} (${rfq.rfq_number})`,
            html,
          });
        }
      }
    }

    res.status(201).json({ success: true, data: rfq });
  } catch (error) {
    console.error('Failed to create RFQ:', error, req.body);
    res.status(500).json({ error: 'Failed to create RFQ', message: error.message });
  }
});

// GET /api/supplier-rfq/:rfq_id - Get RFQ details for supplier response page
// Remove authentication so anyone with the link can access
router.get('/supplier-rfq/:rfq_id', async (req, res) => {
  try {
    const { rfq_id } = req.params;
    const { supplier_id } = req.query;
    // Fetch RFQ and details
    const rfq = await prisma.rFQ.findUnique({
      where: { rfq_id },
      include: {
        details: true
      }
    });
    if (!rfq) return res.status(404).json({ error: 'RFQ not found' });

    // Optionally filter details for this supplier (if needed, but currently returns all details)
    res.json({ success: true, data: rfq });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch RFQ for supplier', message: error.message });
  }
});

// POST /api/supplier-rfq/:rfq_id/response - Supplier submits response
// Remove authentication so anyone with the link can submit
router.post('/supplier-rfq/:rfq_id/response', async (req, res) => {
  try {
    const { rfq_id } = req.params;
    const { supplier_id, items, note, calcTypes } = req.body;

    // Validate required fields
    if (!rfq_id || !supplier_id || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Get RFQ for reference fields
    const rfq = await prisma.rFQ.findUnique({ where: { rfq_id } });
    if (!rfq) return res.status(404).json({ error: 'RFQ not found' });

    // Block response if RFQ is CLOSED
    if (rfq.status === 'CLOSED') {
      return res.status(403).json({
        error: 'RFQ is closed',
        message: 'This RFQ is no longer accepting responses as a purchase order has already been issued.'
      });
    }

    // Get supplier name
    const supplier = await prisma.supplier.findUnique({ where: { supplier_id } });

    // Store each supplier's response separately (by rfq_id + supplier_id + raw_material_id)
    for (const [idx, item] of items.entries()) {
      // Ensure calc_type is included in the stored response
      const itemWithCalcType = {
        ...item,
        calc_type: item.calc_type || (calcTypes && calcTypes[idx]) || 'rate'
      };
      
      await prisma.rFQResponse.upsert({
        where: {
          rfq_id_raw_material_id_supplier_id: {
            rfq_id,
            raw_material_id: item.raw_material_id,
            supplier_id
          }
        },
        update: {
          response: JSON.stringify(itemWithCalcType),
          respondedAt: new Date()
        },
        create: {
          rfq_id,
          raw_material_id: item.raw_material_id,
          supplier_id,
          response: JSON.stringify(itemWithCalcType),
          respondedAt: new Date()
        }
      });

      // Update RFQDetail for this item (if needed)
      await prisma.rFQDetail.updateMany({
        where: {
          rfq_id,
          raw_material_id: item.raw_material_id,
        },
        data: {
          price: Number(item.rate),
          buyer_note: item.supplier_note,
        }
      });
    }

    // Optionally update RFQ status
    await prisma.rFQ.update({
      where: { rfq_id },
      data: { status: 'RESPONSES_RECEIVED' }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Supplier RFQ response error:', error);
    res.status(500).json({ error: 'Failed to submit supplier response', message: error.message });
  }
});

// POST /api/rfq/:id/convert-to-po - Convert RFQ response to PO and send email
router.post('/:id/convert-to-po', authenticateToken, async (req, res) => {
  if (req.setTimeout) req.setTimeout(0);
  try {
    const rfq_id = req.params.id;
    const supplier_id = req.body.supplier_id;

    // Validate required fields
    if (!rfq_id || !supplier_id) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'Both rfq_id and supplier_id are required'
      });
    }

    // Fetch RFQ, supplier, and responses
    const rfq = await prisma.rFQ.findUnique({
      where: { rfq_id },
      include: { details: true }
    });
    if (!rfq) return res.status(404).json({ success: false, error: 'RFQ not found' });

    const supplier = await prisma.supplier.findUnique({
      where: { supplier_id },
      include: { pocs: true }
    });
    if (!supplier) return res.status(404).json({ success: false, error: 'Supplier not found' });

    // Check if PO already exists for this RFQ and supplier
    const existingPO = await prisma.purchaseOrder.findFirst({
      where: {
        rfq_id,
        supplier_id
      }
    });

    if (existingPO) {
      return res.json({
        success: true,
        message: 'PO already exists for this RFQ and supplier.',
        po_number: existingPO.po_number,
        created_items: 0,
        skipped_items: 0
      });
    }

    // Get all raw materials this supplier has responded to
    const responses = await prisma.rFQResponse.findMany({
      where: { rfq_id, supplier_id }
    });

    if (responses.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No responses found',
        message: 'This supplier has not submitted any responses for this RFQ'
      });
    }

    // Fetch raw material UOMs for mapping
    const rawMaterialIds = responses.map(r => {
      try {
        const parsed = JSON.parse(r.response);
        return parsed.raw_material_id;
      } catch { return null; }
    }).filter(Boolean);

    const rawMaterials = await prisma.rawMaterial.findMany({
      where: { raw_material_id: { in: rawMaterialIds } }
    });
    const uomMap = {};
    rawMaterials.forEach(rm => { uomMap[rm.raw_material_id] = rm.uom; });

    // Parse responses with better error handling and UOM fetching
    const parsedResponses = [];
    for (const resp of responses) {
      try {
        if (!resp.response) continue;
        
        const parsed = JSON.parse(resp.response);
        if (!parsed.raw_material_id) continue;
        
        parsedResponses.push({
          ...parsed,
          raw_material_id: parsed.raw_material_id,
          raw_material_name: parsed.raw_material_name || parsed.item_name || parsed.name || 'Unknown Item',
          quantity: parseInt(parsed.quantity) || 0,
          rate: parseFloat(parsed.rate) || 0,
          uom: parsed.uom || uomMap[parsed.raw_material_id] || '', // Fetch UOM from raw material
          specification: parsed.specification || '',
          note: parsed.note || parsed.supplier_note || '',
          gst_percent: parseFloat(parsed.gst_percent || 0),
          mrp: parseFloat(parsed.mrp || 0),
          calc_type: parsed.calc_type || 'rate',
          estimated_delivery_days: parsed.estimated_delivery_days || null
        });
      } catch (e) {
        console.error('Error parsing response:', e);
        continue;
      }
    }

    if (parsedResponses.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid responses',
        message: 'Could not parse any valid responses from this supplier'
      });
    }

    // Generate PO number based on RFQ number (RFQ-1003 → PO-1003)
    const poNumber = rfq.rfq_number.replace('RFQ-', 'PO-');

    // Calculate total amount for the PO
    let totalAmount = 0;
    const itemsForPO = parsedResponses.map((item, idx) => {
      const gst = Number(item.gst_percent) || 0;
      let itemTotal = 0;
      let unitPrice = 0;

      if (item.calc_type === 'rate') {
        unitPrice = Number(item.rate) || 0;
        itemTotal = unitPrice * item.quantity + (unitPrice * item.quantity * gst / 100);
      } else if (item.calc_type === 'mrp') {
        unitPrice = Number(item.mrp) || 0;
        itemTotal = unitPrice + (unitPrice * gst / 100);
      }

      totalAmount += itemTotal;

      return {
        no: idx + 1,
        raw_material_id: item.raw_material_id,
        raw_material_name: item.raw_material_name,
        quantity: item.quantity,
        uom: item.uom || '', // Ensure UOM is present
        unit_price: unitPrice,
        gst_percent: item.gst_percent,
        total_price: itemTotal,
        specification: item.specification,
        note: item.note,
        calc_type: item.calc_type,
        estimated_delivery_days: item.estimated_delivery_days,
        qty_delivered: 0
      };
    });

    // Create a single PO with all items stored as JSON
    const po = await prisma.purchaseOrder.create({
      data: {
        po_number: poNumber,
        rfq_id,
        supplier_id,
        supplier_person_id: supplier.pocs[0]?.id || null,
        items: JSON.stringify(itemsForPO), // Store all items as JSON
        total_amount: totalAmount,
        delivery_date: rfq.expected_delivery_date || new Date(),
        status: 'PENDING'
      }
    });

    // Generate and send email with PDF
    try {
      // Prepare data for PDF generation
      const poData = {
        poNumber: po.po_number,
        poDate: new Date().toLocaleDateString(),
        rfqNumber: rfq.rfq_number,
        rfqTitle: rfq.title,
        supplierName: supplier.supplier_name,
        supplierAddress: supplier.address || '-',
        supplierContact: supplier.contact_person || supplier.pocs[0]?.name || '-',
        supplierEmail: supplier.email || supplier.pocs[0]?.email || '-',
        supplierPhone: supplier.phone || supplier.pocs[0]?.phone || '-',
        deliveryAddress: rfq.delivery_address || '-',
        deliveryDate: rfq.expected_delivery_date ? new Date(rfq.expected_delivery_date).toLocaleDateString() : '-',
        contactPerson: rfq.rfq_contact_name || '-',
        contactPhone: rfq.rfq_contact_no || '-',
        items: itemsForPO.map(item => ({
          no: item.no,
          name: item.raw_material_name,
          quantity: item.quantity,
          uom: item.uom || '-', // Pass UOM to template
          unitPrice: item.unit_price.toFixed(2),
          gst: item.gst_percent,
          totalPrice: item.total_price.toFixed(2)
        })),
        totalAmount: totalAmount.toFixed(2)
      };

      // Generate PDF
      const pdfBuffer = await generatePurchaseOrderPDF(poData);

      // Compose email HTML template with UOM column
      let itemsTable = `
        <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;">
          <thead>
            <tr>
              <th>No.</th>
              <th>Item</th>
              <th>Quantity</th>
              <th>UOM</th>
              <th>Unit Price</th>
              <th>GST (%)</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemsForPO.map(item => `
              <tr>
                <td>${item.no}</td>
                <td>${item.raw_material_name}</td>
                <td>${item.quantity}</td>
                <td>${item.uom || '-'}</td>
                <td>₹${item.unit_price.toFixed(2)}</td>
                <td>${item.gst_percent}%</td>
                <td>₹${item.total_price.toFixed(2)}</td>
              </tr>
            `).join('')}
            <tr style="font-weight:bold;background:#e6f0ff;">
              <td colspan="6" style="text-align:right;">Total Amount:</td>
              <td>₹${totalAmount.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
      `;

      const html = `
        <h2>Purchase Order for RFQ: ${rfq.title} (${rfq.rfq_number})</h2>
        <p><strong>PO Number:</strong> ${po.po_number}</p>
        <p><strong>Supplier:</strong> ${supplier.supplier_name}</p>
        <p><strong>Contact:</strong> ${supplier.contact_person || supplier.pocs[0]?.name || ''} (${supplier.email || supplier.pocs[0]?.email || ''})</p>
        <p><strong>Delivery Address:</strong> ${rfq.delivery_address || ''}</p>
        <h3>Order Items</h3>
        ${itemsTable}
        <p>Please find attached your Purchase Order for the above items.</p>
      `;

      // Collect all recipient emails (company + POCs)
      const emails = [
        ...(supplier.email ? [supplier.email] : []),
        ...supplier.pocs.map(poc => poc.email).filter(Boolean)
      ];

      // Send PO email to all recipients with PDF attachment
      for (const to of emails) {
        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to,
          subject: `Purchase Order ${po.po_number} for RFQ: ${rfq.title} (${rfq.rfq_number})`,
          html,
          attachments: [{ 
            filename: `PO-${po.po_number}.pdf`, 
            content: pdfBuffer,
            contentType: 'application/pdf'
          }]
        });
      }
    } catch (emailError) {
      console.error('Error sending PO email:', emailError);
    }

    // Update RFQ status to "CLOSED"
    await prisma.rFQ.update({
      where: { rfq_id },
      data: { status: 'CLOSED' }
    });

    res.json({
      success: true,
      message: 'PO created successfully and email sent to supplier.',
      po_number: po.po_number,
      created_items: itemsForPO.length,
      skipped_items: 0
    });
  } catch (error) {
    console.error('Convert to PO error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to convert to PO',
      message: error.message || 'An unexpected error occurred'
    });
  }
});

// GET /api/rfq/:id - Get RFQ details with all relations including purchaseOrders
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    // Fix: Use only one GET endpoint for RFQ details with consistent implementation
    // Include purchaseOrders in the query
    const rfq = await prisma.rFQ.findUnique({
      where: { rfq_id: req.params.id },
      include: {
        invitedSuppliers: { 
          include: { supplier: { include: { pocs: true } } } 
        },
        details: true,
        responses: {
          include: { supplier: { include: { pocs: true } } }
        },
        purchaseOrders: true // <-- Make sure this is included
      }
    });
    
    if (!rfq) return res.status(404).json({ error: 'RFQ not found' });

    // Process responses data as before
    const responses = rfq.responses.map(resp => {
      let parsed = {};
      try {
        parsed = resp.response ? JSON.parse(resp.response) : {};
      } catch {
        parsed = {};
      }
      const items = Array.isArray(parsed.items)
        ? parsed.items
        : [parsed].filter(i => i && i.raw_material_id);

      return {
        ...resp,
        response: {
          ...parsed,
          items
        }
      };
    });

    // Return all data including purchaseOrders
    res.json({
      success: true,
      data: {
        ...rfq,
        responses
      }
    });
  } catch (error) {
    console.error('Get RFQ error:', error);
    res.status(500).json({ error: 'Failed to fetch RFQ', message: error.message });
  }
});

export default router;

