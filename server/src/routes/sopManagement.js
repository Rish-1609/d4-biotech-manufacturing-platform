import express from 'express';
import pkg from '@prisma/client';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Configure multer for SOP document uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = 'uploads/sop-documents/';
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'SOP-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only PDF, DOC, and DOCX files are allowed'));
    }
  }
});

// Generate SOP number
async function generateSOPNumber(category) {
  const categoryPrefixes = {
    'Manufacturing': 'SOP-MAN',
    'Quality Control': 'SOP-QC',
    'Cleaning & Sanitization': 'SOP-CLN',
    'Equipment Operation': 'SOP-EQP',
    'Safety & Environmental': 'SOP-SAF',
    'Training': 'SOP-TRN'
  };
  
  const prefix = categoryPrefixes[category] || 'SOP-GEN';
  
  const lastSOP = await prisma.sOP.findFirst({
    where: { sop_number: { startsWith: prefix } },
    orderBy: { sop_number: 'desc' }
  });
  
  let nextNumber = 1;
  if (lastSOP) {
    const match = lastSOP.sop_number.match(/-(\d+)$/);
    if (match) {
      nextNumber = parseInt(match[1]) + 1;
    }
  }
  
  return `${prefix}-${String(nextNumber).padStart(3, '0')}`;
}

// Get all SOPs with filtering
router.get('/', async (req, res) => {
  try {
    const { category, status } = req.query;
    
    const where = {};
    if (category && category !== 'All SOPs') {
      where.category = category;
    }
    if (status) {
      where.status = status;
    }
    
    const sops = await prisma.sOP.findMany({
      where,
      include: {
        versions: {
          orderBy: { created_date: 'desc' },
          take: 1
        },
        change_requests: {
          where: { status: 'PENDING' },
          select: { change_request_id: true }
        }
      },
      orderBy: { updated_at: 'desc' }
    });
    
    res.json({ success: true, data: sops });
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
          orderBy: { created_date: 'desc' }
        },
        change_requests: {
          orderBy: { requested_date: 'desc' }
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
router.post('/', upload.single('document'), async (req, res) => {
  try {
    const {
      title,
      category,
      description,
      created_by
    } = req.body;
    
    const sop_number = await generateSOPNumber(category);
    
    const sopData = {
      sop_number,
      title,
      category,
      description,
      created_by,
      status: 'DRAFT'
    };
    
    if (req.file) {
      sopData.document_url = req.file.path;
      sopData.document_name = req.file.originalname;
      sopData.document_size = req.file.size;
    }
    
    const newSOP = await prisma.sOP.create({
      data: sopData
    });
    
    res.status(201).json({ success: true, data: newSOP });
  } catch (error) {
    console.error('Error creating SOP:', error);
    res.status(500).json({ success: false, error: 'Failed to create SOP' });
  }
});

// Update SOP
router.put('/:id', upload.single('document'), async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      category,
      description,
      status
    } = req.body;
    
    const updateData = {
      title,
      category,
      description,
      status,
      updated_at: new Date()
    };
    
    if (req.file) {
      updateData.document_url = req.file.path;
      updateData.document_name = req.file.originalname;
      updateData.document_size = req.file.size;
    }
    
    const updatedSOP = await prisma.sOP.update({
      where: { sop_id: id },
      data: updateData
    });
    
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
    
    const sop = await prisma.sOP.findUnique({
      where: { sop_id: id }
    });
    
    if (!sop) {
      return res.status(404).json({ success: false, error: 'SOP not found' });
    }
    
    // Delete file if exists
    if (sop.document_url && fs.existsSync(sop.document_url)) {
      fs.unlinkSync(sop.document_url);
    }
    
    await prisma.sOP.delete({
      where: { sop_id: id }
    });
    
    res.json({ success: true, message: 'SOP deleted successfully' });
  } catch (error) {
    console.error('Error deleting SOP:', error);
    res.status(500).json({ success: false, error: 'Failed to delete SOP' });
  }
});

// Get version history for SOP
router.get('/:id/versions', async (req, res) => {
  try {
    const { id } = req.params;
    
    const versions = await prisma.sOPVersion.findMany({
      where: { sop_id: id },
      orderBy: { created_date: 'desc' }
    });
    
    res.json({ success: true, data: versions });
  } catch (error) {
    console.error('Error fetching version history:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch version history' });
  }
});

// Create change request
router.post('/:id/change-requests', upload.single('new_document'), async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      business_justification,
      priority,
      request_type,
      requested_by
    } = req.body;
    
    const changeRequestData = {
      sop_id: id,
      title,
      description,
      business_justification,
      priority,
      request_type,
      requested_by
    };
    
    if (req.file) {
      changeRequestData.new_document_url = req.file.path;
      changeRequestData.new_document_name = req.file.originalname;
      changeRequestData.new_document_size = req.file.size;
    }
    
    const changeRequest = await prisma.sOPChangeRequest.create({
      data: changeRequestData
    });
    
    res.status(201).json({ success: true, data: changeRequest });
  } catch (error) {
    console.error('Error creating change request:', error);
    res.status(500).json({ success: false, error: 'Failed to create change request' });
  }
});

// Get change requests for SOP
router.get('/:id/change-requests', async (req, res) => {
  try {
    const { id } = req.params;
    
    const changeRequests = await prisma.sOPChangeRequest.findMany({
      where: { sop_id: id },
      orderBy: { requested_date: 'desc' }
    });
    
    res.json({ success: true, data: changeRequests });
  } catch (error) {
    console.error('Error fetching change requests:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch change requests' });
  }
});

// Approve/Reject change request
router.put('/change-requests/:requestId', async (req, res) => {
  try {
    const { requestId } = req.params;
    const {
      status,
      reviewed_by,
      review_comments
    } = req.body;
    
    const changeRequest = await prisma.sOPChangeRequest.update({
      where: { change_request_id: requestId },
      data: {
        status,
        reviewed_by,
        reviewed_date: new Date(),
        review_comments
      }
    });
    
    // If approved and has new document, create new version
    if (status === 'APPROVED' && changeRequest.new_document_url) {
      const sop = await prisma.sOP.findUnique({
        where: { sop_id: changeRequest.sop_id }
      });
      
      if (sop) {
        // Create version record of current SOP
        await prisma.sOPVersion.create({
          data: {
            sop_id: sop.sop_id,
            version_number: sop.version,
            title: sop.title,
            description: sop.description,
            document_url: sop.document_url,
            document_name: sop.document_name,
            created_by: sop.created_by,
            created_date: sop.updated_at
          }
        });
        
        // Update SOP with new version
        const versionParts = sop.version.split('.');
        const newVersion = `${versionParts[0]}.${parseInt(versionParts[1]) + 1}`;
        
        await prisma.sOP.update({
          where: { sop_id: sop.sop_id },
          data: {
            version: newVersion,
            document_url: changeRequest.new_document_url,
            document_name: changeRequest.new_document_name,
            updated_at: new Date()
          }
        });
      }
    }
    
    res.json({ success: true, data: changeRequest });
  } catch (error) {
    console.error('Error updating change request:', error);
    res.status(500).json({ success: false, error: 'Failed to update change request' });
  }
});

export default router;

