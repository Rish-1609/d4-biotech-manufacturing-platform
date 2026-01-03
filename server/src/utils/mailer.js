import nodemailer from 'nodemailer';
import pkg from '@prisma/client';

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

export const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: Number(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  // Add these for better compatibility
  tls: {
    rejectUnauthorized: false
  }
});

export const sendStockAlert = async ({ to, subject, text, html, notificationType = 'warning' }) => {
  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to,
    subject,
    text,
    html,
  });
  // Also create a notification in the database
  await prisma.notification.create({
    data: {
      type: notificationType,
      message: subject, // or a custom message
      userEmail: to,
    }
  });
};

