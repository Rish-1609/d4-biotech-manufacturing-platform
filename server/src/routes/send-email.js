import express from 'express';
import { transporter } from '../utils/mailer.js';

const router = express.Router();

router.post('/', async (req, res) => {
  const { to, name, subject, text } = req.body;
  
  if (!to || !subject || !text) {
    return res.status(400).json({ 
      success: false, 
      error: 'Missing required fields: to, subject, text' 
    });
  }

  try {
    await transporter.sendMail({
      from: `"D4 Workspace" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text: `Dear ${name || 'Customer'},\n\n${text}\n\nBest regards,\nD4 Workspace Team`,
      html: `
        <p>Dear ${name || 'Customer'},</p>
        <p>${text.replace(/\n/g, '<br>')}</p>
        <p>Best regards,<br>D4 Workspace Team</p>
      `
    });

    res.json({ 
      success: true, 
      message: 'Email sent successfully' 
    });
  } catch (err) {
    console.error('Email send error:', err);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to send email', 
      message: err.message 
    });
  }
});

export default router;

