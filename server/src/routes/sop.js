import express from 'express';
import pkg from '@prisma/client';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = 'uploads/sop-attachments/';
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|xls|xlsx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

// Generate SOP number
async function generateSOPNumber() {
  const lastSOP = await prisma.sOP.findFirst({
    orderBy: { sop_number: 'desc' }
  });
  
  if (!lastSOP) {
    return 'SOP-001';
  }
  
  const lastNumber = parseInt(lastSOP.sop_number.split('-')[1]);
  return `SOP-${String(lastNumber + 1).padStart(3, '0')}`;
}

// Get all SOPs with filtering and search
router.get('/', async (req, res) => {
  try {
    const { category, status, search, page = 1, limit = 10 } = req.query;
    
    const where = {};
    
    if (category && category !== 'All Categories') {
      where.category = category;
    }
    
    if (status && status !== 'All Status') {
      where.status = status;
    }
    
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { sop_number: { contains: search } },
        { keywords: { contains: search } }
      ];
    }
    
    const [sops, totalCount] = await Promise.all([
      prisma.sOP.findMany({
        where,
        include: {
          versions: {
            orderBy: { created_at: 'desc' },
            take: 1
          },
          attachments: true,
          _count: {
            select: { comments: true }
          }
        },
        orderBy: { updated_at: 'desc' },
        skip: (parseInt(page) - 1) * parseInt(limit),
        take: parseInt(limit)
      }),
      prisma.sOP.count({ where })
    ]);

    // Get summary counts
    const summary = await prisma.sOP.groupBy({
      by: ['status'],
      _count: { status: true }
    });

    const summaryData = {
      total: totalCount,
      approved: summary.find(s => s.status === 'APPROVED')?._count?.status || 0,
      underReview: summary.find(s => s.status === 'UNDER_REVIEW')?._count?.status || 0,
      draft: summary.find(s => s.status === 'DRAFT')?._count?.status || 0
    };

    res.json({
      success: true,
      data: sops,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / parseInt(limit))
      },
      summary: summaryData
    });
  } catch (error) {
    console.error('Error fetching SOPs:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch SOPs' });
  }
});

// Get single SOP by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const sop = await prisma.sOP.findUnique({
      where: { sop_id: id },
      include: {
        versions: {
          orderBy: { created_at: 'desc' }
        },
        attachments: true,
        comments: {
          orderBy: { created_at: 'desc' }
        },
        approvals: {
          orderBy: { created_at: 'desc' }
        }
      }
    });

    if (!sop) {
      return res.status(404).json({ success: false, error: 'SOP not found' });
    }

    res.json({ success: true, data: sop });
  } catch (error) {
    console.error('Error fetching SOP:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch SOP' });
  }
});

// Create new SOP
router.post('/', upload.array('attachments'), async (req, res) => {
  try {
    const {
      title,
      category,
      criticality,
      content,
      purpose,
      scope,
      responsibilities,
      safety_notes,
      keywords,
      training_required,
      estimated_time,
      created_by
    } = req.body;

    const sop_number = await generateSOPNumber();

    const newSOP = await prisma.sOP.create({
      data: {
        sop_number,
        title,
        category,
        criticality,
        content,
        purpose,
        scope,
        responsibilities,
        safety_notes,
        keywords,
        training_required: training_required === 'true',
        estimated_time: estimated_time ? parseInt(estimated_time) : null,
        created_by
      }
    });

    // Handle file attachments
    if (req.files && req.files.length > 0) {
      const attachments = req.files.map(file => ({
        sop_id: newSOP.sop_id,
        file_name: file.originalname,
        file_path: file.path,
        file_size: file.size,
        mime_type: file.mimetype,
        uploaded_by: created_by
      }));

      await prisma.sOPAttachment.createMany({
        data: attachments
      });
    }

    res.status(201).json({ success: true, data: newSOP });
  } catch (error) {
    console.error('Error creating SOP:', error);
    res.status(500).json({ success: false, error: 'Failed to create SOP' });
  }
});

// Update SOP
router.put('/:id', upload.array('attachments'), async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      category,
      criticality,
      content,
      purpose,
      scope,
      responsibilities,
      safety_notes,
      keywords,
      training_required,
      estimated_time,
      updated_by
    } = req.body;

    // Get current SOP to create version if content changed
    const currentSOP = await prisma.sOP.findUnique({
      where: { sop_id: id }
    });

    if (!currentSOP) {
      return res.status(404).json({ success: false, error: 'SOP not found' });
    }

    // Create new version if content changed
    if (currentSOP.content !== content) {
      await prisma.sOPVersion.create({
        data: {
          sop_id: id,
          version_number: currentSOP.version,
          content: currentSOP.content,
          purpose: currentSOP.purpose,
          scope: currentSOP.scope,
          responsibilities: currentSOP.responsibilities,
          safety_notes: currentSOP.safety_notes,
          created_by: updated_by
        }
      });

      // Increment version number
      const versionParts = currentSOP.version.split('.');
      const newVersion = `${versionParts[0]}.${parseInt(versionParts[1]) + 1}`;
      
      await prisma.sOP.update({
        where: { sop_id: id },
        data: { version: newVersion }
      });
    }

    // Update SOP
    const updatedSOP = await prisma.sOP.update({
      where: { sop_id: id },
      data: {
        title,
        category,
        criticality,
        content,
        purpose,
        scope,
        responsibilities,
        safety_notes,
        keywords,
        training_required: training_required === 'true',
        estimated_time: estimated_time ? parseInt(estimated_time) : null
      }
    });

    // Handle new file attachments
    if (req.files && req.files.length > 0) {
      const attachments = req.files.map(file => ({
        sop_id: id,
        file_name: file.originalname,
        file_path: file.path,
        file_size: file.size,
        mime_type: file.mimetype,
        uploaded_by: updated_by
      }));

      await prisma.sOPAttachment.createMany({
        data: attachments
      });
    }

    res.json({ success: true, data: updatedSOP });
  } catch (error) {
    console.error('Error updating SOP:', error);
    res.status(500).json({ success: false, error: 'Failed to update SOP' });
  }
});

// Delete SOP
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.sOP.delete({
      where: { sop_id: id }
    });

    res.json({ success: true, message: 'SOP deleted successfully' });
  } catch (error) {
    console.error('Error deleting SOP:', error);
    res.status(500).json({ success: false, error: 'Failed to delete SOP' });
  }
});

// Add comment to SOP
router.post('/:id/comments', async (req, res) => {
  try {
    const { id } = req.params;
    const { user_name, comment, section } = req.body;

    const newComment = await prisma.sOPComment.create({
      data: {
        sop_id: id,
        user_name,
        comment,
        section
      }
    });

    res.status(201).json({ success: true, data: newComment });
  } catch (error) {
    console.error('Error adding comment:', error);
    res.status(500).json({ success: false, error: 'Failed to add comment' });
  }
});

// Submit SOP for approval
router.post('/:id/submit-approval', async (req, res) => {
  try {
    const { id } = req.params;
    const { approvers } = req.body;

    // Update SOP status
    await prisma.sOP.update({
      where: { sop_id: id },
      data: { status: 'UNDER_REVIEW' }
    });

    // Create approval records
    const approvalRecords = approvers.map(approver => ({
      sop_id: id,
      approver_name: approver.name,
      approver_role: approver.role,
      status: 'PENDING'
    }));

    await prisma.sOPApproval.createMany({
      data: approvalRecords
    });

    res.json({ success: true, message: 'SOP submitted for approval' });
  } catch (error) {
    console.error('Error submitting for approval:', error);
    res.status(500).json({ success: false, error: 'Failed to submit for approval' });
  }
});

// Approve/Reject SOP
router.post('/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    const { approver_name, status, comments } = req.body;

    // Update approval record
    await prisma.sOPApproval.updateMany({
      where: {
        sop_id: id,
        approver_name: approver_name
      },
      data: {
        status,
        comments,
        approved_at: new Date()
      }
    });

    // Check if all approvals are complete
    const approvals = await prisma.sOPApproval.findMany({
      where: { sop_id: id }
    });

    const allApproved = approvals.every(approval => approval.status === 'APPROVED');
    const anyRejected = approvals.some(approval => approval.status === 'REJECTED');

    let sopStatus = 'UNDER_REVIEW';
    if (anyRejected) {
      sopStatus = 'DRAFT';
    } else if (allApproved) {
      sopStatus = 'APPROVED';
    }

    // Update SOP status
    await prisma.sOP.update({
      where: { sop_id: id },
      data: { 
        status: sopStatus,
        approved_by: allApproved ? approver_name : null,
        effective_date: allApproved ? new Date() : null
      }
    });

    res.json({ success: true, message: 'Approval status updated' });
  } catch (error) {
    console.error('Error updating approval:', error);
    res.status(500).json({ success: false, error: 'Failed to update approval' });
  }
});

export default router;

