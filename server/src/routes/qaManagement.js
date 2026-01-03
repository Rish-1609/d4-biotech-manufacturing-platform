import express from 'express';
import pkg from '@prisma/client';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Helper function to calculate risk level
const calculateRiskLevel = (probability, impact) => {
  if (probability === 'LOW' && impact === 'LOW') return 'LOW';
  if ((probability === 'LOW' && impact === 'MEDIUM') || (probability === 'MEDIUM' && impact === 'LOW')) return 'MEDIUM';
  if ((probability === 'LOW' && impact === 'HIGH') || (probability === 'MEDIUM' && impact === 'MEDIUM') || (probability === 'HIGH' && impact === 'LOW')) return 'HIGH';
  return 'CRITICAL';
};

// Helper function to generate CAPA number in sequential format CAPA-00001
const generateCAPANumber = async () => {
  // Find last created CAPA ordered by created_at desc
  const lastCapa = await prisma.cAPARecord.findFirst({
    orderBy: { created_at: 'desc' },
    select: { capa_number: true }
  });

  let nextNumber = 1;
  if (lastCapa && lastCapa.capa_number) {
    const m = String(lastCapa.capa_number).match(/(\d+)$/);
    if (m) {
      nextNumber = (parseInt(m[1], 10) || 0) + 1;
    }
  }

  return `CAPA-${String(nextNumber).padStart(5, '0')}`; // CAPA-00001
};

// Helper function to generate Risk number (RISK-00001, RISK-00002, ...)
const generateRiskNumber = async () => {
  // Find last created risk (most recent)
  const lastRisk = await prisma.riskAssessment.findFirst({
    where: {
      risk_number: { startsWith: 'RISK-' }
    },
    orderBy: { created_at: 'desc' }
  });

  let nextNumber = 1;
  if (lastRisk && lastRisk.risk_number) {
    // extract trailing numeric part
    const m = String(lastRisk.risk_number).match(/(\d+)$/);
    if (m) {
      const lastNum = parseInt(m[1], 10) || 0;
      nextNumber = lastNum + 1;
    }
  }

  return `RISK-${String(nextNumber).padStart(5, '0')}`;
};

// CAPA Records Routes
router.get('/capa', async (req, res) => {
  try {
    const { category } = req.query;
    const where = category ? { category } : {};
    
    const capaRecords = await prisma.cAPARecord.findMany({
      where,
      orderBy: { created_at: 'desc' }
    });
    
    res.json({ success: true, data: capaRecords });
  } catch (error) {
    console.error('Error fetching CAPA records:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch CAPA records' });
  }
});

router.post('/capa', async (req, res) => {
  try {
    const capa_number = await generateCAPANumber();

    // Validate and parse date fields
    let targetDate = null;
    if (req.body.target_completion_date !== undefined && req.body.target_completion_date !== null && req.body.target_completion_date !== '') {
      const d = new Date(req.body.target_completion_date);
      if (isNaN(d.getTime())) {
        return res.status(400).json({ success: false, error: 'Invalid target_completion_date. Use YYYY-MM-DD or ISO format.' });
      }
      targetDate = d;
    }

    let actualDate = null;
    if (req.body.actual_completion_date !== undefined && req.body.actual_completion_date !== null && req.body.actual_completion_date !== '') {
      const d2 = new Date(req.body.actual_completion_date);
      if (isNaN(d2.getTime())) {
        return res.status(400).json({ success: false, error: 'Invalid actual_completion_date. Use YYYY-MM-DD or ISO format.' });
      }
      actualDate = d2;
    }

    // Whitelist allowed fields to avoid sending unexpected types to Prisma
    const data = {
      title: req.body.title,
      category: req.body.category,
      priority: req.body.priority,
      assigned_to: req.body.assigned_to || null,
      target_completion_date: targetDate,
      actual_completion_date: actualDate,
      description: req.body.description || null,
      root_cause_analysis: req.body.root_cause_analysis || null,
      immediate_actions: req.body.immediate_actions || null,
      corrective_actions: req.body.corrective_actions || null,
      preventive_actions: req.body.preventive_actions || null,
      capa_number,
      created_by: req.body.created_by || 'Admin User'
    };

    const capaRecord = await prisma.cAPARecord.create({
      data
    });

    res.json({ success: true, data: capaRecord });
  } catch (error) {
    console.error('Error creating CAPA record:', error);
    res.status(500).json({ success: false, error: 'Failed to create CAPA record', details: error.message });
  }
});

router.get('/capa/:id', async (req, res) => {
  try {
    const capaRecord = await prisma.cAPARecord.findUnique({
      where: { capa_id: req.params.id }
    });
    
    if (!capaRecord) {
      return res.status(404).json({ success: false, error: 'CAPA record not found' });
    }
    
    res.json({ success: true, data: capaRecord });
  } catch (error) {
    console.error('Error fetching CAPA record:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch CAPA record' });
  }
});

router.put('/capa/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Parse and validate date fields if present
    const updateData = {};
    if (req.body.title !== undefined) updateData.title = req.body.title;
    if (req.body.category !== undefined) updateData.category = req.body.category;
    if (req.body.priority !== undefined) updateData.priority = req.body.priority;
    if (req.body.assigned_to !== undefined) updateData.assigned_to = req.body.assigned_to;
    if (req.body.description !== undefined) updateData.description = req.body.description;
    if (req.body.root_cause_analysis !== undefined) updateData.root_cause_analysis = req.body.root_cause_analysis;
    if (req.body.immediate_actions !== undefined) updateData.immediate_actions = req.body.immediate_actions;
    if (req.body.corrective_actions !== undefined) updateData.corrective_actions = req.body.corrective_actions;
    if (req.body.preventive_actions !== undefined) updateData.preventive_actions = req.body.preventive_actions;
    if (req.body.status !== undefined) updateData.status = req.body.status;

    if (req.body.target_completion_date !== undefined) {
      if (req.body.target_completion_date === '' || req.body.target_completion_date === null) {
        updateData.target_completion_date = null;
      } else {
        const td = new Date(req.body.target_completion_date);
        if (isNaN(td.getTime())) {
          return res.status(400).json({ success: false, error: 'Invalid target_completion_date. Use YYYY-MM-DD or ISO format.' });
        }
        updateData.target_completion_date = td;
      }
    }

    if (req.body.actual_completion_date !== undefined) {
      if (req.body.actual_completion_date === '' || req.body.actual_completion_date === null) {
        updateData.actual_completion_date = null;
      } else {
        const ad = new Date(req.body.actual_completion_date);
        if (isNaN(ad.getTime())) {
          return res.status(400).json({ success: false, error: 'Invalid actual_completion_date. Use YYYY-MM-DD or ISO format.' });
        }
        updateData.actual_completion_date = ad;
      }
    }

    const updated = await prisma.cAPARecord.update({
      where: { capa_id: id },
      data: updateData
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating CAPA record:', error);
    res.status(500).json({ success: false, error: 'Failed to update CAPA record', details: error.message });
  }
});

router.delete('/capa/:id', async (req, res) => {
  try {
    await prisma.cAPARecord.delete({
      where: { capa_id: req.params.id }
    });
    
    res.json({ success: true, message: 'CAPA record deleted successfully' });
  } catch (error) {
    console.error('Error deleting CAPA record:', error);
    res.status(500).json({ success: false, error: 'Failed to delete CAPA record' });
  }
});

// Risk Assessment Routes
router.get('/risks', async (req, res) => {
  try {
    const riskAssessments = await prisma.riskAssessment.findMany({
      orderBy: { created_at: 'desc' }
    });
    
    res.json({ success: true, data: riskAssessments });
  } catch (error) {
    console.error('Error fetching risk assessments:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch risk assessments' });
  }
});

router.post('/risks', async (req, res) => {
  try {
    const risk_number = await generateRiskNumber();
    const risk_level = calculateRiskLevel(req.body.probability, req.body.impact);

    // Parse and validate review_date if provided
    let reviewDate;
    if (req.body.review_date !== undefined && req.body.review_date !== null && req.body.review_date !== '') {
      reviewDate = new Date(req.body.review_date);
      if (isNaN(reviewDate.getTime())) {
        return res.status(400).json({ success: false, error: 'Invalid review_date. Expecting a valid date (YYYY-MM-DD or ISO format).' });
      }
    }

    const riskData = {
      // copy allowed fields explicitly to avoid passing invalid types
      title: req.body.title,
      category: req.body.category,
      process: req.body.process || null,
      probability: req.body.probability,
      impact: req.body.impact,
      description: req.body.description || null,
      current_controls: req.body.current_controls || null,
      proposed_mitigations: req.body.proposed_mitigations || null,
      owner: req.body.owner || null,
      review_date: reviewDate,
      risk_number,
      risk_level,
      created_by: req.body.created_by || 'Admin User'
    };

    const riskAssessment = await prisma.riskAssessment.create({
      data: riskData
    });

    res.json({ success: true, data: riskAssessment });
  } catch (error) {
    console.error('Error creating risk assessment:', error);
    res.status(500).json({ success: false, error: 'Failed to create risk assessment', details: error.message });
  }
});

router.get('/risks/:id', async (req, res) => {
  try {
    const riskAssessment = await prisma.riskAssessment.findUnique({
      where: { risk_id: req.params.id }
    });
    
    if (!riskAssessment) {
      return res.status(404).json({ success: false, error: 'Risk assessment not found' });
    }
    
    res.json({ success: true, data: riskAssessment });
  } catch (error) {
    console.error('Error fetching risk assessment:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch risk assessment' });
  }
});

router.put('/risks/:id', async (req, res) => {
  try {
    // calculate risk level based on updated values (fall back to existing request fields)
    const risk_level = calculateRiskLevel(req.body.probability, req.body.impact);

    // Prepare update payload and parse review_date if present
    const updateData = {
      ...req.body,
      risk_level
    };

    if (req.body.review_date !== undefined) {
      if (req.body.review_date === null || req.body.review_date === '') {
        updateData.review_date = null;
      } else {
        const rd = new Date(req.body.review_date);
        if (isNaN(rd.getTime())) {
          return res.status(400).json({ success: false, error: 'Invalid review_date. Expecting a valid date (YYYY-MM-DD or ISO format).' });
        }
        updateData.review_date = rd;
      }
    }

    // Ensure we don't accidentally pass raw strings for dates or unsupported fields
    const allowedUpdates = [
      'title','category','process','probability','impact','description','current_controls',
      'proposed_mitigations','owner','review_date','status','risk_level'
    ];
    const sanitized = {};
    for (const k of allowedUpdates) {
      if (Object.prototype.hasOwnProperty.call(updateData, k)) sanitized[k] = updateData[k];
    }

    const riskAssessment = await prisma.riskAssessment.update({
      where: { risk_id: req.params.id },
      data: sanitized
    });

    res.json({ success: true, data: riskAssessment });
  } catch (error) {
    console.error('Error updating risk assessment:', error);
    res.status(500).json({ success: false, error: 'Failed to update risk assessment', details: error.message });
  }
});

router.delete('/risks/:id', async (req, res) => {
  try {
    await prisma.riskAssessment.delete({
      where: { risk_id: req.params.id }
    });
    
    res.json({ success: true, message: 'Risk assessment deleted successfully' });
  } catch (error) {
    console.error('Error deleting risk assessment:', error);
    res.status(500).json({ success: false, error: 'Failed to delete risk assessment' });
  }
});

// --- QA Activities ---
router.get('/activities', async (req, res) => {
  try {
    const activities = await prisma.qAActivity.findMany({ orderBy: { created_at: 'desc' } });
    res.json({ success: true, data: activities });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch QA activities' });
  }
});

router.post('/activities', async (req, res) => {
  try {
    let dueDate = null;
    if (req.body.due_date) {
      const d = new Date(req.body.due_date);
      if (isNaN(d.getTime())) return res.status(400).json({ success: false, error: 'Invalid due_date' });
      dueDate = d;
    }
    const activity = await prisma.qAActivity.create({
      data: {
        title: req.body.title,
        description: req.body.description || null,
        category: req.body.category || null,
        priority: req.body.priority || null,
        assignee: req.body.assignee || null,
        due_date: dueDate,
        status: req.body.status || 'PENDING',
        related_capa_id: req.body.related_capa_id || null,
        created_by: req.body.created_by || 'Admin User'
      }
    });
    res.json({ success: true, data: activity });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create QA activity' });
  }
});

router.put('/activities/:id', async (req, res) => {
  try {
    let dueDate = undefined;
    if (req.body.due_date !== undefined) {
      if (req.body.due_date === '' || req.body.due_date === null) dueDate = null;
      else {
        const d = new Date(req.body.due_date);
        if (isNaN(d.getTime())) return res.status(400).json({ success: false, error: 'Invalid due_date' });
        dueDate = d;
      }
    }
    const update = { ...req.body };
    if (dueDate !== undefined) update.due_date = dueDate;
    const updated = await prisma.qAActivity.update({
      where: { activity_id: req.params.id },
      data: update
    });
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update QA activity' });
  }
});

router.delete('/activities/:id', async (req, res) => {
  try {
    await prisma.qAActivity.delete({ where: { activity_id: req.params.id } });
    res.json({ success: true, message: 'QA activity deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete QA activity' });
  }
});

// --- SOP Management ---
router.get('/sop', async (req, res) => {
  try {
    const sops = await prisma.sOP.findMany({ orderBy: { created_at: 'desc' } });
    res.json({ success: true, data: sops });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch SOPs' });
  }
});

router.post('/sop', async (req, res) => {
  try {
    const sop_number = req.body.sop_number || await (async () => {
      const last = await prisma.sOP.findFirst({ orderBy: { created_at: 'desc' } });
      let next = 1;
      if (last && last.sop_number) {
        const m = String(last.sop_number).match(/(\d+)$/);
        if (m) next = parseInt(m[1], 10) + 1;
      }
      return `SOP-${String(next).padStart(5, '0')}`;
    })();
    const sop = await prisma.sOP.create({
      data: {
        sop_number,
        title: req.body.title,
        category: req.body.category || null,
        criticality: req.body.criticality || null,
        version: req.body.version || '1.0',
        status: req.body.status || 'DRAFT',
        content: req.body.content || null,
        purpose: req.body.purpose || null,
        scope: req.body.scope || null,
        responsibilities: req.body.responsibilities || null,
        safety_notes: req.body.safety_notes || null,
        training_required: !!req.body.training_required,
        estimated_time: req.body.estimated_time ? parseInt(req.body.estimated_time) : null,
        keywords: req.body.keywords || null,
        created_by: req.body.created_by || 'Admin User'
      }
    });
    res.json({ success: true, data: sop });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create SOP' });
  }
});

router.put('/sop/:id', async (req, res) => {
  try {
    const update = { ...req.body };
    if (update.estimated_time !== undefined) update.estimated_time = parseInt(update.estimated_time);
    const updated = await prisma.sOP.update({ where: { sop_id: req.params.id }, data: update });
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update SOP' });
  }
});

router.delete('/sop/:id', async (req, res) => {
  try {
    await prisma.sOP.delete({ where: { sop_id: req.params.id } });
    res.json({ success: true, message: 'SOP deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete SOP' });
  }
});

// --- Training Records ---
router.get('/training', async (req, res) => {
  try {
    const trainings = await prisma.trainingRecord.findMany({ orderBy: { created_at: 'desc' } });
    res.json({ success: true, data: trainings });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch training records' });
  }
});

router.post('/training', async (req, res) => {
  try {
    const training_number = req.body.training_number || await (async () => {
      const last = await prisma.trainingRecord.findFirst({ orderBy: { created_at: 'desc' } });
      let next = 1;
      if (last && last.training_number) {
        const m = String(last.training_number).match(/(\d+)$/);
        if (m) next = parseInt(m[1], 10) + 1;
      }
      return `TRN-${String(next).padStart(5, '0')}`;
    })();
    let scheduledDate = null;
    if (req.body.scheduled_date) {
      const d = new Date(req.body.scheduled_date);
      if (isNaN(d.getTime())) return res.status(400).json({ success: false, error: 'Invalid scheduled_date' });
      scheduledDate = d;
    }
    const training = await prisma.trainingRecord.create({
      data: {
        training_number,
        employee_id: req.body.employee_id || null,
        employee_name: req.body.employee_name,
        department: req.body.department || null,
        training_title: req.body.training_title,
        training_type: req.body.training_type || null,
        category: req.body.category || null,
        instructor: req.body.instructor || null,
        scheduled_date: scheduledDate,
        training_hours: req.body.training_hours ? parseInt(req.body.training_hours) : null,
        location: req.body.location || null,
        passing_score: req.body.passing_score ? parseInt(req.body.passing_score) : null,
        status: req.body.status || 'SCHEDULED',
        notes: req.body.notes || null,
        created_by: req.body.created_by || 'Admin User'
      }
    });
    res.json({ success: true, data: training });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create training record' });
  }
});

router.put('/training/:id', async (req, res) => {
  try {
    const update = { ...req.body };
    if (update.scheduled_date) {
      const d = new Date(update.scheduled_date);
      if (isNaN(d.getTime())) return res.status(400).json({ success: false, error: 'Invalid scheduled_date' });
      update.scheduled_date = d;
    }
    if (update.training_hours !== undefined) update.training_hours = parseInt(update.training_hours);
    if (update.passing_score !== undefined) update.passing_score = parseInt(update.passing_score);
    const updated = await prisma.trainingRecord.update({ where: { training_id: req.params.id }, data: update });
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update training record' });
  }
});

router.delete('/training/:id', async (req, res) => {
  try {
    await prisma.trainingRecord.delete({ where: { training_id: req.params.id } });
    res.json({ success: true, message: 'Training record deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete training record' });
  }
});

// --- Batch Release ---
router.get('/batch-release', async (req, res) => {
  try {
    const batches = await prisma.batchRelease.findMany({ orderBy: { created_at: 'desc' } });
    res.json({ success: true, data: batches });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch batch releases' });
  }
});

router.post('/batch-release', async (req, res) => {
  try {
    const batch_number = req.body.batch_number || await (async () => {
      const last = await prisma.batchRelease.findFirst({ orderBy: { created_at: 'desc' } });
      let next = 1;
      if (last && last.batch_number) {
        const m = String(last.batch_number).match(/(\d+)$/);
        if (m) next = parseInt(m[1], 10) + 1;
      }
      return `BATCH-${String(next).padStart(5, '0')}`;
    })();
    let mfg = null, exp = null;
    if (req.body.manufacturing_date) {
      const d = new Date(req.body.manufacturing_date);
      if (isNaN(d.getTime())) return res.status(400).json({ success: false, error: 'Invalid manufacturing_date' });
      mfg = d;
    }
    if (req.body.expiry_date) {
      const d = new Date(req.body.expiry_date);
      if (isNaN(d.getTime())) return res.status(400).json({ success: false, error: 'Invalid expiry_date' });
      exp = d;
    }
    const batch = await prisma.batchRelease.create({
      data: {
        batch_number,
        product_name: req.body.product_name,
        job_id: req.body.job_id || null,
        qa_reviewer: req.body.qa_reviewer || null,
        manufacturing_date: mfg,
        expiry_date: exp,
        priority: req.body.priority || null,
        batch_size: req.body.batch_size ? parseInt(req.body.batch_size) : null,
        uom: req.body.uom || null,
        quarantine_location: req.body.quarantine_location || null,
        comments: req.body.comments || null,
        status: req.body.status || 'UNDER_REVIEW',
        created_by: req.body.created_by || 'Admin User'
      }
    });
    res.json({ success: true, data: batch });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create batch release' });
  }
});

router.put('/batch-release/:id', async (req, res) => {
  try {
    const update = { ...req.body };
    if (update.manufacturing_date) {
      const d = new Date(update.manufacturing_date);
      if (isNaN(d.getTime())) return res.status(400).json({ success: false, error: 'Invalid manufacturing_date' });
      update.manufacturing_date = d;
    }
    if (update.expiry_date) {
      const d = new Date(update.expiry_date);
      if (isNaN(d.getTime())) return res.status(400).json({ success: false, error: 'Invalid expiry_date' });
      update.expiry_date = d;
    }
    if (update.batch_size !== undefined) update.batch_size = parseInt(update.batch_size);
    const updated = await prisma.batchRelease.update({ where: { batch_id: req.params.id }, data: update });
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update batch release' });
  }
});

router.delete('/batch-release/:id', async (req, res) => {
  try {
    await prisma.batchRelease.delete({ where: { batch_id: req.params.id } });
    res.json({ success: true, message: 'Batch release deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete batch release' });
  }
});

export default router;

