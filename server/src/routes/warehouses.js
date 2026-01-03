import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// GET /api/warehouses - Get all warehouses
router.get('/', authenticateToken, async (req, res) => {
  try {
    const warehouses = await prisma.warehouse.findMany({
      orderBy: { name: 'asc' }
    });
    res.json({ success: true, data: warehouses });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch warehouses', message: error.message });
  }
});

// POST /api/warehouses - Add a new warehouse
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { name, capacity, type, latitude, longitude } = req.body;
    if (!name || !capacity || !type) {
      return res.status(400).json({ error: 'Missing required fields', message: 'name, capacity, and type are required' });
    }
    const warehouse = await prisma.warehouse.create({
      data: {
        name: name.trim(),
        capacity: Number(capacity),
        type: type.trim(),
        latitude: latitude !== undefined ? Number(latitude) : null,
        longitude: longitude !== undefined ? Number(longitude) : null
      }
    });
    res.status(201).json({ success: true, data: warehouse });
  } catch (error) {
    res.status(500).json({ error: 'Failed to add warehouse', message: error.message });
  }
});

export default router;

