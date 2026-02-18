import jwt from 'jsonwebtoken';
import pkg from '@prisma/client';

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

export const authenticateToken = async (req, res, next) => {
  // Check for system token first (for internal tool communication)
  const systemToken = req.headers['x-system-token'];
  if (systemToken === process.env.SYSTEM_TOKEN) {
    req.user = {
      id: 'system',
      email: 'system@internal',
      name: 'System',
      role: 'admin'
    };
    return next();
  }

  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, name: true, role: true }
    });

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Token verification error:', error);
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

export const optionalAuth = async (req, res, next) => {
  // Check for system token first
  const systemToken = req.headers['x-system-token'];
  if (systemToken === process.env.SYSTEM_TOKEN) {
    req.user = {
      id: 'system',
      email: 'system@internal',
      name: 'System',
      role: 'admin'
    };
    return next();
  }

  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, name: true, role: true }
    });

    req.user = user;
    next();
  } catch (error) {
    req.user = null;
    next();
  }
};
