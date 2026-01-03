import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';
import { transporter } from '../utils/mailer.js';
import multer from 'multer';
import fs from 'fs/promises';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();
const upload = multer({ storage: multer.memoryStorage() });

// GET /api/procurement/tracking - Get all POs with invoice data
router.get('/tracking', authenticateToken, async (req, res) => {
  try {
    const { status, supplier_id, fromDate, toDate, search } = req.query;
    const where = {};

    // Build where clause
    if (status) where.status = status;
    if (supplier_id) where.supplier_id = supplier_id;
    if (fromDate || toDate) {
      where.delivery_date = {};
      if (fromDate) where.delivery_date.gte = new Date(fromDate);
      if (toDate) where.delivery_date.lte = new Date(toDate);
    }

    // Fetch all POs with their related data
    const purchaseOrders = await prisma.purchaseOrder.findMany({
      where,
      include: {
        supplier: true,
        rfq: true
      },
      orderBy: { created_at: 'desc' },
    });

    // Fetch invoices for each PO
    let poWithInvoices = [];
    if (purchaseOrders && purchaseOrders.length > 0) {
      poWithInvoices = await Promise.all(
        purchaseOrders.map(async po => {
          if (!po.po_id) return { ...po, invoices: [] };
          if (!prisma.invoice || typeof prisma.invoice.findMany !== 'function') return { ...po, invoices: [] };
          const invoices = await prisma.invoice.findMany({
            where: { po_id: po.po_id },
            orderBy: { invoice_date: 'desc' }
          });
          return { ...po, invoices };
        })
      );
    }

    // Filter by search in JS
    let filtered = poWithInvoices;
    if (search) {
      const s = search.toLowerCase();
      filtered = filtered.filter(po =>
        (po.po_number && po.po_number.toLowerCase().includes(s)) ||
        (po.supplier?.supplier_name && po.supplier.supplier_name.toLowerCase().includes(s))
      );
    }

    // Transform data - ONE ROW PER PO (not per item)
    const data = [];
    filtered.forEach(po => {
      const invoice = po.invoices && po.invoices.length > 0 ? po.invoices[0] : null;
      
      // Parse items from JSON
      let items = [];
      try {
        items = po.items ? JSON.parse(po.items) : [];
      } catch (e) {
        console.error('Error parsing PO items:', e);
        items = [];
      }

      // Calculate totals for all items in this PO
      const totalQtyOrdered = items.reduce((sum, item) => sum + (item.quantity || 0), 0);
      const totalQtyDelivered = items.reduce((sum, item) => sum + (item.qty_delivered || 0), 0);
      const itemNames = items.map(item => item.raw_material_name).join(', ') || 'Multiple Items';

      // Use expected_delivery_date from RFQ table
      const deliveryDate = po.rfq?.expected_delivery_date || po.delivery_date;

      // Create ONE row per PO
      data.push({
        po_id: po.po_id,
        po_number: po.po_number,
        invoice_number: invoice?.invoice_number || null,
        invoice_id: invoice?.invoice_id || null,
        supplier_name: po.supplier?.supplier_name || '',
        supplier_id: po.supplier_id,
        item_name: itemNames,
        raw_material_id: null, // Not applicable for consolidated view
        qty_ordered: totalQtyOrdered,
        qty_delivered: totalQtyDelivered,
        unit_price: 0, // Not applicable for consolidated view
        po_amount: po.total_amount || 0,
        invoice_amount: invoice?.total_amount || null,
        delivery_date: deliveryDate, // <-- Use expected_delivery_date from RFQ
        status: po.status,
        payment_status: invoice?.payment_status || null,
        has_gst: invoice?.gst_amount > 0,
        items_count: items.length
      });
    });

    res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching procurement tracking:', error);
    res.status(500).json({ error: 'Failed to fetch procurement tracking data', message: error.message });
  }
});

// PATCH /api/procurement/po/:id - Update PO details (delivery status, etc)
router.patch('/po/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { qty_delivered, status, item_index } = req.body;

    // Get current PO
    const currentPO = await prisma.purchaseOrder.findUnique({
      where: { po_id: id }
    });

    if (!currentPO) {
      return res.status(404).json({ error: 'Purchase Order not found' });
    }

    // Parse items from JSON
    let items = [];
    try {
      items = currentPO.items ? JSON.parse(currentPO.items) : [];
    } catch (e) {
      return res.status(400).json({ error: 'Invalid PO items data' });
    }

    // Update delivery quantity for specific item if item_index provided
    if (qty_delivered !== undefined && item_index !== undefined) {
      if (item_index >= 0 && item_index < items.length) {
        const previousQty = items[item_index].qty_delivered || 0;
        items[item_index].qty_delivered = parseInt(qty_delivered);
        
        // Update stock based on difference
        const quantityDifference = parseInt(qty_delivered) - previousQty;
        if (quantityDifference !== 0) {
          await prisma.stock.updateMany({
            where: { raw_material_id: items[item_index].raw_material_id },
            data: { live_stock: { increment: quantityDifference } }
          });
        }
      }
    }

    // Calculate overall PO status based on all items
    let newStatus = status || currentPO.status;
    if (!status) {
      const totalOrdered = items.reduce((sum, item) => sum + item.quantity, 0);
      const totalDelivered = items.reduce((sum, item) => sum + (item.qty_delivered || 0), 0);
      
      if (totalDelivered >= totalOrdered) {
        newStatus = 'DELIVERED';
      } else if (totalDelivered > 0) {
        newStatus = 'PARTIAL';
      } else {
        newStatus = 'PENDING';
      }
    }

    // Update PO with new items and status
    const po = await prisma.purchaseOrder.update({
      where: { po_id: id },
      data: {
        items: JSON.stringify(items),
        status: newStatus
      }
    });

    // --- Add stock movement if status is DELIVERED ---
    if (newStatus === 'DELIVERED') {
      // Fetch PO with items and supplier/warehouse info
      const updatedPO = await prisma.purchaseOrder.findUnique({
        where: { po_id: id },
        include: {
          supplier: true,
          rfq: true
        }
      });
      let poItems = [];
      try {
        poItems = updatedPO.items ? JSON.parse(updatedPO.items) : [];
      } catch {}
      for (const item of poItems) {
        // Find stock record for this item (raw_material_id + warehouse)
        const stock = await prisma.stock.findFirst({
          where: { raw_material_id: item.raw_material_id }
        });
        if (stock) {
          // Check if a movement for this PO already exists to avoid duplicates
          const existingMovement = await prisma.stockMovement.findFirst({
            where: {
              reference: updatedPO.po_number,
              raw_material_id: item.raw_material_id
            }
          });
          if (!existingMovement) {
            await prisma.stockMovement.create({
              data: {
                date_of_movement: new Date(),
                month: new Date().getMonth() + 1,
                year: new Date().getFullYear(),
                raw_material_id: item.raw_material_id,
                quantity: item.quantity,
                live_stock: stock.live_stock,
                punch_in_out: 'IN',
                location_id: stock.location_id,
                reference: updatedPO.po_number,
                user: null,
                from: null,
                to: null,
                image: null,
                time: null
              }
            });
          }
        }
      }
    }

    res.json({ success: true, data: po });
  } catch (error) {
    console.error('Error updating PO:', error);
    res.status(500).json({ error: 'Failed to update purchase order', message: error.message });
  }
});

// POST /api/procurement/po/:id/invoice - Create invoice for a PO
router.post('/po/:id/invoice', authenticateToken, upload.single('file_attachment'), async (req, res) => {
  try {
    const { id } = req.params;
    const { invoice_number, amount, gst_amount = 0, total_amount, invoice_date } = req.body;

    // Validate required fields
    if (!invoice_number || !amount || !total_amount) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Create the invoice
    const invoice = await prisma.invoice.create({
      data: {
        invoice_number,
        po_id: id,
        amount: parseFloat(amount),
        gst_amount: parseFloat(gst_amount || 0),
        total_amount: parseFloat(total_amount),
        invoice_date: invoice_date ? new Date(invoice_date) : new Date(),
        file_attachment: req.file ? req.file.buffer : null,
      }
    });

    // Update PO status if needed
    const po = await prisma.purchaseOrder.findUnique({ where: { po_id: id } });
    if (po && po.status === 'PENDING') {
      await prisma.purchaseOrder.update({
        where: { po_id: id },
        data: { 
          status: po.quantity === po.qty_delivered ? 'DELIVERED' : 'PARTIAL',
        }
      });
    }

    // --- Add stock movement for each item if PO is DELIVERED after invoice upload ---
    const poForMovement = await prisma.purchaseOrder.findUnique({ where: { po_id: id } });
    if (poForMovement && poForMovement.status === 'DELIVERED') {
      let poItems = [];
      try {
        poItems = poForMovement.items ? JSON.parse(poForMovement.items) : [];
      } catch {}
      for (const item of poItems) {
        const stock = await prisma.stock.findFirst({
          where: { raw_material_id: item.raw_material_id }
        });
        if (stock) {
          // Check if a movement for this PO/invoice already exists
          const existingMovement = await prisma.stockMovement.findFirst({
            where: {
              reference: poForMovement.po_number,
              raw_material_id: item.raw_material_id
            }
          });
          if (!existingMovement) {
            await prisma.stockMovement.create({
              data: {
                date_of_movement: new Date(),
                month: new Date().getMonth() + 1,
                year: new Date().getFullYear(),
                raw_material_id: item.raw_material_id,
                quantity: item.quantity,
                live_stock: stock.live_stock,
                punch_in_out: 'IN',
                location_id: stock.location_id,
                reference: poForMovement.po_number,
                user: null,
                from: null,
                to: null,
                image: null,
                time: null
              }
            });
          }
        }
      }
    }

    res.status(201).json({ success: true, data: invoice });
  } catch (error) {
    console.error('Error creating invoice:', error);
    res.status(500).json({ error: 'Failed to create invoice', message: error.message });
  }
});

// POST /api/procurement/po/:id/reminder - Send reminder email for a PO
router.post('/po/:id/reminder', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body;

    // Get PO with supplier info
    const po = await prisma.purchaseOrder.findUnique({
      where: { po_id: id },
      include: {
        supplier: {
          include: { pocs: true }
        },
        rfq: true
      }
    });

    if (!po) {
      return res.status(404).json({ error: 'Purchase order not found' });
    }

    // Collect all recipient emails
    const emails = [
      ...(po.supplier.email ? [po.supplier.email] : []),
      ...po.supplier.pocs.map(poc => poc.email).filter(Boolean)
    ];

    if (emails.length === 0) {
      return res.status(400).json({ error: 'No recipient emails found for this supplier' });
    }

    // Compose email HTML
    const html = `
      <h2>Purchase Order Reminder: ${po.po_number}</h2>
      <p>This is a reminder regarding your purchase order for ${po.raw_material_name}.</p>
      <p><strong>PO Number:</strong> ${po.po_number}</p>
      <p><strong>Order Date:</strong> ${new Date(po.created_at).toLocaleDateString()}</p>
      <p><strong>Expected Delivery Date:</strong> ${new Date(po.delivery_date).toLocaleDateString()}</p>
      <p><strong>Item:</strong> ${po.raw_material_name}</p>
      <p><strong>Quantity:</strong> ${po.quantity} ${po.uom}</p>
      <p><strong>Delivered:</strong> ${po.qty_delivered} ${po.uom}</p>
      <p><strong>Status:</strong> ${po.status}</p>
      ${message ? `<p><strong>Message:</strong> ${message}</p>` : ''}
      <p>Please update us on the status of this order or let us know if you need any assistance.</p>
      <p>Thank you for your attention to this matter.</p>
    `;

    // Send email to all recipients
    for (const email of emails) {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: `Reminder: Purchase Order ${po.po_number} for ${po.raw_material_name}`,
        html
      });
    }

    res.json({ 
      success: true, 
      message: `Reminder sent to ${emails.length} recipient(s)`,
      recipients: emails
    });
  } catch (error) {
    console.error('Error sending reminder:', error);
    res.status(500).json({ error: 'Failed to send reminder email', message: error.message });
  }
});

// GET /api/procurement/po/:id - Get detailed PO information
router.get('/po/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const po = await prisma.purchaseOrder.findUnique({
      where: { po_id: id },
      include: {
        supplier: true,
        supplierPOC: true,
        rfq: true
      }
    });

    if (!po) {
      return res.status(404).json({ error: 'Purchase order not found' });
    }

    // Parse items from JSON
    let items = [];
    try {
      items = po.items ? JSON.parse(po.items) : [];
    } catch (e) {
      console.error('Error parsing PO items:', e);
    }

    // Fetch invoices separately
    const invoices = await prisma.invoice.findMany({
      where: { po_id: id },
      orderBy: { invoice_date: 'desc' }
    });

    // Return PO with parsed items and invoices
    res.json({ 
      success: true, 
      data: { 
        ...po, 
        items: items, // Return parsed items array
        invoices 
      } 
    });
  } catch (error) {
    console.error('Error fetching PO details:', error);
    res.status(500).json({ error: 'Failed to fetch purchase order details', message: error.message });
  }
});

// GET /api/procurement/invoice/:id - Get invoice details with attachment
router.get('/invoice/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const invoice = await prisma.invoice.findUnique({
      where: { invoice_id: id },
      include: {
        purchaseOrder: {
          include: {
            supplier: true,
            rawMaterial: true
          }
        }
      }
    });

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    // Remove binary data from response
    const responseData = {
      ...invoice,
      has_attachment: !!invoice.file_attachment,
      file_attachment: undefined // Don't send binary data in main response
    };

    res.json({ success: true, data: responseData });
  } catch (error) {
    console.error('Error fetching invoice details:', error);
    res.status(500).json({ error: 'Failed to fetch invoice details', message: error.message });
  }
});

// GET /api/procurement/invoice/:id/download - Download invoice attachment
router.get('/invoice/:id/download', async (req, res) => {
  try {
    const { id } = req.params;
    
    const invoice = await prisma.invoice.findUnique({
      where: { invoice_id: id },
      select: { invoice_number: true, file_attachment: true }
    });

    if (!invoice || !invoice.file_attachment) {
      return res.status(404).json({ error: 'Invoice attachment not found' });
    }

    // Set headers for file download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="invoice-${invoice.invoice_number}.pdf"`);

    // Send the file buffer
    res.send(invoice.file_attachment);
  } catch (error) {
    console.error('Error downloading invoice:', error);
    res.status(500).json({ error: 'Failed to download invoice', message: error.message });
  }
});


export default router;

