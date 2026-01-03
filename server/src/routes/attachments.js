import express from 'express';
import pkg from '@prisma/client';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), 'uploads');

// Ensure upload directory exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  // Allowed file types
  const allowedMimes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg',
    'image/png',
    'image/gif',
    'text/plain',
  ];

  const allowedExts = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.jpg', '.jpeg', '.png', '.gif', '.txt'];
  const ext = path.extname(file.originalname).toLowerCase();

  if (allowedMimes.includes(file.mimetype) || allowedExts.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, DOC, DOCX, XLS, XLSX, JPG, PNG, GIF, and TXT files are allowed.'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

// ========== UPLOAD ATTACHMENT ==========

/**
 * POST /attachments/upload
 * Upload a file and create attachment record
 */
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    const { document_type, document_id, uploaded_by } = req.body;

    if (!document_type || !document_id || !req.file) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: document_type, document_id, or file',
      });
    }

    // Create attachment record
    const attachment = await prisma.DocumentAttachment.create({
      data: {
        attachment_id: uuidv4(),
        document_type,
        document_id,
        file_name: req.file.originalname,
        file_size: req.file.size,
        file_type: req.file.mimetype,
        file_path: `/uploads/${req.file.filename}`,
        uploaded_by,
      },
    });

    res.json({
      success: true,
      message: 'File uploaded successfully',
      data: attachment,
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to upload file',
    });
  }
});

// ========== GET ATTACHMENTS FOR A DOCUMENT ==========

/**
 * GET /attachments/:documentType/:documentId
 * Get all attachments for a specific document
 */
router.get('/:documentType/:documentId', async (req, res) => {
  try {
    const { documentType, documentId } = req.params;

    const attachments = await prisma.DocumentAttachment.findMany({
      where: {
        document_type: documentType,
        document_id: documentId,
      },
      orderBy: { uploaded_at: 'desc' },
    });

    res.json({
      success: true,
      data: attachments,
    });
  } catch (error) {
    console.error('Error fetching attachments:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch attachments',
    });
  }
});

// ========== DELETE ATTACHMENT ==========

/**
 * DELETE /attachments/:attachmentId
 * Delete an attachment and remove file from storage
 */
router.delete('/:attachmentId', async (req, res) => {
  try {
    const { attachmentId } = req.params;

    // Get attachment record
    const attachment = await prisma.DocumentAttachment.findUnique({
      where: { attachment_id: attachmentId },
    });

    if (!attachment) {
      return res.status(404).json({
        success: false,
        message: 'Attachment not found',
      });
    }

    // Delete physical file
    const filePath = path.join(process.cwd(), attachment.file_path);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Delete database record
    await prisma.DocumentAttachment.delete({
      where: { attachment_id: attachmentId },
    });

    res.json({
      success: true,
      message: 'Attachment deleted successfully',
    });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete attachment',
    });
  }
});

// ========== DOWNLOAD ATTACHMENT ==========

/**
 * GET /attachments/download/:attachmentId
 * Download an attachment file
 */
router.get('/download/:attachmentId', async (req, res) => {
  try {
    const { attachmentId } = req.params;

    const attachment = await prisma.DocumentAttachment.findUnique({
      where: { attachment_id: attachmentId },
    });

    if (!attachment) {
      return res.status(404).json({
        success: false,
        message: 'Attachment not found',
      });
    }

    const filePath = path.join(process.cwd(), attachment.file_path);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'File not found on server',
      });
    }

    // Set response headers for download
    res.setHeader('Content-Type', attachment.file_type);
    res.setHeader('Content-Disposition', `attachment; filename="${attachment.file_name}"`);
    res.setHeader('Content-Length', attachment.file_size);

    // Stream file to response
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to download attachment',
    });
  }
});

export default router;

