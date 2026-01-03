import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Dashboard metrics
router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    // Shipments
    const totalShipments = await prisma.shipment.count();
    const inTransit = await prisma.shipment.count({ where: { status: 'IN_TRANSIT' } });
    const delivered = await prisma.shipment.count({ where: { status: 'DELIVERED' } });
    const returns = await prisma.return.count();

    // Revenue: sum of refund_amount from returns
    const revenueAgg = await prisma.return.aggregate({
      _sum: { refund_amount: true }
    });
    const revenue = revenueAgg._sum.refund_amount || 0;

    // Average delivery time (in days) for delivered shipments
    const deliveredShipments = await prisma.shipment.findMany({
      where: {
        status: 'DELIVERED',
        delivered_at: { not: null }
        // removed: dispatched_at: { not: null }
      },
      select: { delivered_at: true, dispatched_at: true, estimated_delivery: true }
    });
    
    let avgDelivery = '-';
    if (deliveredShipments.length > 0) {
      const totalDays = deliveredShipments.reduce((sum, s) => {
        if (s.delivered_at && s.dispatched_at) {
          const delivered = new Date(s.delivered_at);
          const dispatched = new Date(s.dispatched_at);
          return sum + ((delivered.getTime() - dispatched.getTime()) / (1000 * 60 * 60 * 24));
        }
        return sum;
      }, 0);
      avgDelivery = Math.round((totalDays / deliveredShipments.length) * 10) / 10;
    }

    // On-time rate: % of delivered shipments delivered on or before estimated_delivery
    let onTimeRate = '-';
    if (deliveredShipments.length > 0) {
      let onTimeCount = 0;
      for (const s of deliveredShipments) {
        if (s.delivered_at && s.estimated_delivery && new Date(s.delivered_at) <= new Date(s.estimated_delivery)) {
          onTimeCount++;
        }
      }
      onTimeRate = Math.round((onTimeCount / deliveredShipments.length) * 100);
    }

    res.json({
      success: true,
      data: {
        totalShipments,
        inTransit,
        delivered,
        returns,
        revenue,
        avgDelivery,
        onTimeRate
      }
    });
  } catch (error) {
    console.error('Error fetching logistics dashboard:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard metrics', message: error.message });
  }
});

// List shipments (for Dispatch, Tracking, Delivered, Returned)
router.get('/shipments', authenticateToken, async (req, res) => {
  try {
    const { status } = req.query;
    const where = status ? { status } : {};
    const shipments = await prisma.shipment.findMany({
      where,
      include: {
        provider: true,
        batch: true,
        tracking: true,
        returns: true,
        routes: true,
        checklist: true,
        salesInvoice: true
      },
      orderBy: { dispatched_at: 'desc' }
    });
    // Derive computed status for Dispatch list: PENDING remains until checklist complete
    const data = shipments.map(s => ({
      ...s,
      dispatchStatus: (() => {
        const c = s.checklist;
        if (c && c.quality_check_complete && c.packaging_complete && c.documentation_ready && c.payment_received && c.customer_approval) {
          return 'READY';
        }
        const completed = [
          c?.quality_check_complete,
          c?.packaging_complete,
          c?.documentation_ready,
          c?.payment_received,
          c?.customer_approval
        ].filter(Boolean).length;
        return completed > 0 ? `IN_PROGRESS (${completed}/5)` : 'PENDING (0/5)';
      })()
    }));
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch shipments', message: error.message });
  }
});

// Create shipment (Dispatch)
router.post('/shipments', authenticateToken, async (req, res) => {
  try {
    const {
      batch_id, provider_id, customer_name, product_name, sku_code, quantity,
      priority, weight, size, ready_date, estimated_delivery
    } = req.body;
    const newStatus = 'PENDING';
    let shipment;
    try {
      shipment = await prisma.shipment.create({
        data: {
          shipment_number: `SHP-${Date.now()}`,
          // Prefer relation connect for required relations
          batch: { connect: { batch_id } },
          ...(provider_id ? { provider: { connect: { provider_id } } } : {}),
          customer_name,
          product_name,
          sku_code,
          quantity: Number(quantity),
          priority,
          weight: weight ? Number(weight) : null,
          size,
          status: newStatus,
          ready_date: new Date(ready_date),
          estimated_delivery: new Date(estimated_delivery),
          dispatched_at: new Date()
        },
        include: { provider: true, batch: true }
      });
    } catch (err) {
      // Fallback to scalar FKs if relation connect is not supported in current Prisma mappings
      const msg = String(err.message || '');
      if (msg.includes('Unknown argument `provider`') || msg.includes('Unknown argument `batch`')) {
        shipment = await prisma.shipment.create({
          data: {
            shipment_number: `SHP-${Date.now()}`,
            batch_id,
            provider_id,
            customer_name,
            product_name,
            sku_code,
            quantity: Number(quantity),
            priority,
            weight: weight ? Number(weight) : null,
            size,
            status: newStatus,
            ready_date: new Date(ready_date),
            estimated_delivery: new Date(estimated_delivery),
            dispatched_at: new Date()
          },
          include: { provider: true, batch: true }
        });
      } else {
        throw err;
      }
    }
    // No automatic tracking entry on creation; shipment remains in PENDING (Dispatch)
    res.status(201).json({ success: true, data: shipment });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create shipment', message: error.message });
  }
});

// Checklist endpoints
router.get('/shipments/:id/checklist', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const checklist = await prisma.shipmentChecklist.findUnique({ where: { shipment_id: id } });
    res.json({ success: true, data: checklist });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch checklist', message: error.message });
  }
});

router.post('/shipments/:id/checklist', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const payload = req.body || {};
    // Upsert checklist
    const checklist = await prisma.shipmentChecklist.upsert({
      where: { shipment_id: id },
      create: { shipment_id: id, ...payload },
      update: { ...payload }
    });

    // If all items complete, move shipment to IN_TRANSIT and add tracking entry
    const allDone = checklist.quality_check_complete && checklist.packaging_complete && checklist.documentation_ready && checklist.payment_received && checklist.customer_approval;
    let updatedShipment = null;
    if (allDone) {
      updatedShipment = await prisma.shipment.update({
        where: { shipment_id: id },
        data: { status: 'IN_TRANSIT' }
      });
      await prisma.shipmentTracking.create({
        data: { shipment_id: id, status: 'IN_TRANSIT', location: null }
      });
    }

    res.json({ success: true, data: { checklist, shipment: updatedShipment }, message: allDone ? 'Checklist completed. Shipment moved to tracking.' : 'Checklist updated.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update checklist', message: error.message });
  }
});

// Generate sales invoice for a shipment
router.post('/shipments/:id/generate-invoice', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { unit_price, due_date } = req.body;
    const shipment = await prisma.shipment.findUnique({ where: { shipment_id: id } });
    if (!shipment) return res.status(404).json({ error: 'Shipment not found' });

    const invoice = await prisma.salesInvoice.create({
      data: {
        invoice_number: `INV-${new Date().getFullYear()}-${Math.floor(Math.random() * 900000 + 100000)}`,
        shipment_id: id,
        customer_name: shipment.customer_name,
        product_name: shipment.product_name,
        sku_code: shipment.sku_code,
        quantity: shipment.quantity,
        unit_price: Number(unit_price),
        total_amount: Number(unit_price) * shipment.quantity,
        status: 'PENDING_EMAIL',
        due_date: due_date ? new Date(due_date) : null
      }
    });

    res.status(201).json({ success: true, data: invoice });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate invoice', message: error.message });
  }
});

// Update shipment status (Tracking)
router.patch('/shipments/:id/status', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, location } = req.body;
    const shipment = await prisma.shipment.update({
      where: { shipment_id: id },
      data: { status, current_location: location }
    });
    // Add tracking entry
    await prisma.shipmentTracking.create({
      data: {
        shipment_id: id,
        status,
        location
      }
    });
    res.json({ success: true, data: shipment });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update shipment status', message: error.message });
  }
});

// Update shipment (General update endpoint)
router.patch('/shipments/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      customer_name,
      provider_id,
      priority,
      weight,
      size,
      ready_date,
      estimated_delivery,
      current_location,
      status
    } = req.body;

    // Prepare update data
    const updateData = {};
    if (customer_name !== undefined) updateData.customer_name = customer_name;
    if (provider_id !== undefined && provider_id) {
      updateData.provider = { connect: { provider_id } };
    }
    if (priority !== undefined) updateData.priority = priority;
    if (weight !== undefined) updateData.weight = weight ? Number(weight) : null;
    if (size !== undefined) updateData.size = size;
    if (ready_date !== undefined) updateData.ready_date = ready_date ? new Date(ready_date) : null;
    if (estimated_delivery !== undefined) updateData.estimated_delivery = estimated_delivery ? new Date(estimated_delivery) : null;
    if (current_location !== undefined) updateData.current_location = current_location;
    if (status !== undefined) updateData.status = status;

    // No automatic status transition on provider assignment; remains in current status until explicitly updated

    // Update delivered_at when status changes to DELIVERED
    if (status === 'DELIVERED' && updateData.status === 'DELIVERED') {
      updateData.delivered_at = new Date();
    }

    let shipment;
    try {
      shipment = await prisma.shipment.update({
        where: { shipment_id: id },
        data: updateData,
        include: {
          provider: true,
          batch: true
        }
      });
    } catch (err) {
      // Fallback between relation connect vs scalar FK depending on Prisma model generation
      if (provider_id && String(err.message || '').includes('Unknown argument `provider`')) {
        const fallbackData = { ...updateData };
        delete fallbackData.provider;
        fallbackData.provider_id = provider_id;
        shipment = await prisma.shipment.update({
          where: { shipment_id: id },
          data: fallbackData,
          include: { provider: true, batch: true }
        });
      } else if (provider_id && String(err.message || '').includes('Unknown argument `provider_id`')) {
        const fallbackData = { ...updateData, provider: { connect: { provider_id } } };
        delete fallbackData.provider_id;
        shipment = await prisma.shipment.update({
          where: { shipment_id: id },
          data: fallbackData,
          include: { provider: true, batch: true }
        });
      } else {
        throw err;
      }
    }

    // Add tracking entry only if status or location changed explicitly
    if (status || current_location) {
      await prisma.shipmentTracking.create({
        data: {
          shipment_id: id,
          status: status || shipment.status,
          location: current_location || shipment.current_location
        }
      });
    }

    res.json({ success: true, data: shipment, message: 'Shipment updated successfully' });
  } catch (error) {
    console.error('Update shipment error:', error);
    res.status(500).json({ error: 'Failed to update shipment', message: error.message });
  }
});

// Create return request
router.post('/returns', authenticateToken, async (req, res) => {
  try {
    const {
      shipment_id, reason, customer_notes, refund_amount, replacement_needed
    } = req.body;
    const shipment = await prisma.shipment.findUnique({ where: { shipment_id } });
    if (!shipment) return res.status(404).json({ error: 'Shipment not found' });
    const ret = await prisma.return.create({
      data: {
        return_number: `RET-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000)}`,
        shipment_id,
        customer_name: shipment.customer_name,
        product_name: shipment.product_name,
        reason,
        customer_notes,
        refund_amount: Number(refund_amount),
        replacement_needed: !!replacement_needed,
        status: 'PROCESSING',
        return_date: new Date()
      }
    });
    res.status(201).json({ success: true, data: ret });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create return', message: error.message });
  }
});

// List returns
router.get('/returns', authenticateToken, async (req, res) => {
  try {
    const returns = await prisma.return.findMany({
      include: { shipment: true },
      orderBy: { return_date: 'desc' }
    });
    res.json({ success: true, data: returns });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch returns', message: error.message });
  }
});

// List logistics providers
router.get('/providers', authenticateToken, async (req, res) => {
  try {
    const providers = await prisma.logisticsProvider.findMany({
      orderBy: { rating: 'desc' }
    });
    res.json({ success: true, data: providers });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch providers', message: error.message });
  }
});

// List routes
router.get('/routes', authenticateToken, async (req, res) => {
  try {
    const routes = await prisma.route.findMany({
      include: { shipment: true },
      orderBy: { created_at: 'desc' }
    });
    res.json({ success: true, data: routes });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch routes', message: error.message });
  }
});

// Create route
router.post('/routes', authenticateToken, async (req, res) => {
  try {
    const { shipment_id, route_name, stops } = req.body;
    const route = await prisma.route.create({
      data: {
        shipment_id,
        route_name,
        stops: stops ? JSON.stringify(stops) : null,
        status: 'ACTIVE'
      }
    });
    res.status(201).json({ success: true, data: route });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create route', message: error.message });
  }
});

// List shipments ready for dispatch (QC completed, shipment status PENDING)
router.get('/ready-for-dispatch', authenticateToken, async (req, res) => {
  try {
    // Get all shipments with status PENDING and batch status COMPLETED
    const allPendingShipments = await prisma.shipment.findMany({
      where: {
        status: 'PENDING'
      },
      include: {
        batch: true,
        provider: true,
        checklist: true,
        salesInvoice: true
      },
      orderBy: { ready_date: 'asc' }
    });

    // Filter for shipments with completed QC batches
    const readyShipments = allPendingShipments.filter(s => {
      const hasValidBatch = s.batch && s.batch.status;
      const isCompleted = hasValidBatch && s.batch.status.toUpperCase() === 'COMPLETED';
      return isCompleted;
    });

    // Return all ready shipments (QC COMPLETED) that are still PENDING, regardless of provider assignment
    const data = readyShipments.map(s => ({
      shipment_id: s.shipment_id,
      shipment_number: s.shipment_number,
      product_name: s.product_name,
      sku_code: s.sku_code,
      batch_number: s.batch?.batch_number,
      batch_qty: s.batch?.size,
      customer_name: s.customer_name,
      priority: s.priority,
      weight: s.weight,
      size: s.size,
      ready_date: s.ready_date,
      status: s.status,
      dispatchStatus: (() => {
        const c = s.checklist;
        if (c && c.quality_check_complete && c.packaging_complete && c.documentation_ready && c.payment_received && c.customer_approval) {
          return 'READY (5/5)';
        }
        const completed = [
          c?.quality_check_complete,
          c?.packaging_complete,
          c?.documentation_ready,
          c?.payment_received,
          c?.customer_approval
        ].filter(Boolean).length;
        return completed > 0 ? `IN_PROGRESS (${completed}/5)` : 'PENDING (0/5)';
      })(),
      checklist: s.checklist,
      salesInvoice: s.salesInvoice ? { invoice_number: s.salesInvoice.invoice_number, total_amount: s.salesInvoice.total_amount, status: s.salesInvoice.status } : null,
      provider_id: s.provider_id ?? s.provider?.provider_id,
      provider: s.provider ? { provider_id: s.provider.provider_id, name: s.provider.name } : undefined,
      current_location: s.current_location,
      dispatched_at: s.dispatched_at,
      estimated_delivery: s.estimated_delivery
    }));

    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch ready for dispatch shipments', message: error.message });
  }
});

export default router;

