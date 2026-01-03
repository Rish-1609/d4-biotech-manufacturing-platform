import express from 'express';
import pkg from '@prisma/client';
import bcrypt from 'bcryptjs';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Get current user's full profile
router.get('/', authenticateToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        display_name: true,
        first_name: true,
        last_name: true,
        phone: true,
        alt_phone: true,
        dob: true,
        gender: true,
        avatar_url: true,
        job_title: true,
        department: true,
        employee_id: true,
        manager_name: true,
        office_location: true,
        work_type: true,
        start_date: true,
        address: true,
        city: true,
        state: true,
        postal_code: true,
        country: true,
        emergency_contact_name: true,
        emergency_contact_phone: true,
        language: true,
        timezone: true,
        theme: true,
        date_format: true,
        time_format: true,
        notif_email: true,
        notif_sms: true,
        notif_push: true,
        notif_marketing: true,
        work_start: true,
        work_end: true,
        work_days: true,
        two_factor_enabled: true,
        account_status: true,
      }
    });

    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch profile', message: error.message });
  }
});

// Update personal info
router.put('/personal', authenticateToken, async (req, res) => {
  try {
    const data = (({ display_name, first_name, last_name, phone, alt_phone, dob, gender, avatar_url }) => ({ display_name, first_name, last_name, phone, alt_phone, dob: dob ? new Date(dob) : null, gender, avatar_url }))(req.body);
    const user = await prisma.user.update({ where: { id: req.user.id }, data });
    res.json({ success: true, message: 'Personal info updated', user: { id: user.id } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update personal info', message: error.message });
  }
});

// Update professional info
router.put('/professional', authenticateToken, async (req, res) => {
  try {
    const data = (({ job_title, department, employee_id, manager_name, office_location, work_type, start_date }) => ({ job_title, department, employee_id, manager_name, office_location, work_type, start_date: start_date ? new Date(start_date) : null }))(req.body);
    const user = await prisma.user.update({ where: { id: req.user.id }, data });
    res.json({ success: true, message: 'Professional info updated', user: { id: user.id } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update professional info', message: error.message });
  }
});

// Update contact info
router.put('/contact', authenticateToken, async (req, res) => {
  try {
    const data = (({ address, city, state, postal_code, country, emergency_contact_name, emergency_contact_phone }) => ({ address, city, state, postal_code, country, emergency_contact_name, emergency_contact_phone }))(req.body);
    const user = await prisma.user.update({ where: { id: req.user.id }, data });
    res.json({ success: true, message: 'Contact info updated', user: { id: user.id } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update contact info', message: error.message });
  }
});

// Update preferences
router.put('/preferences', authenticateToken, async (req, res) => {
  try {
    const data = (({ language, timezone, theme, date_format, time_format, notif_email, notif_sms, notif_push, notif_marketing, work_start, work_end, work_days }) => ({ language, timezone, theme, date_format, time_format, notif_email, notif_sms, notif_push, notif_marketing, work_start, work_end, work_days }))(req.body);
    const user = await prisma.user.update({ where: { id: req.user.id }, data });
    res.json({ success: true, message: 'Preferences updated', user: { id: user.id } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update preferences', message: error.message });
  }
});

// Update security: change password and toggle 2FA
router.put('/security', authenticateToken, async (req, res) => {
  try {
    const { current_password, new_password, two_factor_enabled } = req.body;

    const updates = {};
    if (typeof two_factor_enabled === 'boolean') {
      updates.two_factor_enabled = two_factor_enabled;
    }

    if (new_password) {
      // Verify current password
      const existing = await prisma.user.findUnique({ where: { id: req.user.id } });
      const valid = await bcrypt.compare(current_password || '', existing?.password || '');
      if (!valid) {
        return res.status(400).json({ success: false, error: 'Invalid current password' });
      }
      updates.password = await bcrypt.hash(new_password, 12);
    }

    await prisma.user.update({ where: { id: req.user.id }, data: updates });
    res.json({ success: true, message: 'Security settings updated' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update security settings', message: error.message });
  }
});

export default router;



