import express from 'express';
import nodemailer from 'nodemailer';

const router = express.Router();

// Use createTransport, not createTransporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: Number(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  tls: {
    rejectUnauthorized: false
  }
});

// POST /api/email/send
router.post('/send', async (req, res) => {
  try {
    const { to, subject, body } = req.body;

    if (!to || !subject || !body) {
      return res.status(400).json({
        success: false,
        error: 'To, subject, and body are required'
      });
    }

    // Create email content WITHOUT the blue box
    const mailOptions = {
      from: `"D4 Workspace" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">${subject}</h2>
          <div style="background-color: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            ${body.replace(/\n/g, '<br>')}
          </div>
          <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
          <p style="color: #666; font-size: 12px;">
            This email was sent from D4 Workspace CRM System
          </p>
        </div>
      `
    };

    // Send email
    const info = await transporter.sendMail(mailOptions);

    res.json({
      success: true,
      message: 'Email sent successfully',
      messageId: info.messageId
    });

  } catch (error) {
    console.error('Email send error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send email',
      message: error.message
    });
  }
});

// POST /api/email/send-smtp (alternative SMTP configuration)
router.post('/send-smtp', async (req, res) => {
  try {
    const { to, subject, body, leadInfo } = req.body;

    if (!to || !subject || !body) {
      return res.status(400).json({
        success: false,
        error: 'To, subject, and body are required'
      });
    }

    // Create custom SMTP transporter
    const customTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER || process.env.EMAIL_USER,
        pass: process.env.SMTP_PASS || process.env.EMAIL_PASSWORD
      }
    });

    const mailOptions = {
      from: process.env.SMTP_FROM || process.env.EMAIL_USER,
      to: to,
      subject: subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">${subject}</h2>
          <div style="background-color: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            ${body.replace(/\n/g, '<br>')}
          </div>
          ${leadInfo ? `
          <div style="background-color: #e3f2fd; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #1976d2; margin-top: 0;">Lead Information</h3>
            <p><strong>Company:</strong> ${leadInfo.company}</p>
            <p><strong>Contact:</strong> ${leadInfo.contact}</p>
            <p><strong>Email:</strong> ${leadInfo.email}</p>
            ${leadInfo.phone ? `<p><strong>Phone:</strong> ${leadInfo.phone}</p>` : ''}
          </div>
          ` : ''}
          <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
          <p style="color: #666; font-size: 12px;">
            This email was sent from D4 Workspace CRM System
          </p>
        </div>
      `
    };

    const info = await customTransporter.sendMail(mailOptions);

    res.json({
      success: true,
      message: 'Email sent successfully via SMTP',
      messageId: info.messageId
    });

  } catch (error) {
    console.error('SMTP email send error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send email via SMTP',
      message: error.message
    });
  }
});

export default router;

