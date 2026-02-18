import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import pkg from '@prisma/client';
import { findAvailablePort } from './utils/portUtils.js';
import authRoutes from './routes/auth.js';
import supplierRoutes from './routes/suppliers.js';
import stockRoutes from './routes/stock.js';
import notificationsRouter from './routes/notifications.js';
import rfqRoutes from './routes/rfq.js';
import financeRoutes from './routes/finance.js';
import accountsReceivableRoutes from './routes/accountsReceivable.js';
import accountsPayableRoutes from './routes/accountsPayable.js';
import procurementRoutes from './routes/procurement.js'; 
import bomRoutes from './routes/bom.js';
import productionRoutes from './routes/production.js';
import productionWorkspaceRoutes from './routes/production-workspace.js';
import productionReleaseRoutes from './routes/production-release.js';
import aiInsightsRoutes from './routes/ai-insights.js';
import warehousesRoutes from './routes/warehouses.js';
import equipmentRoutes from './routes/equipment.js';
import exportRoutes from './routes/export.js';
import importRoutes from './routes/import.js'; 
import analyticsRoutes from './routes/analytics.js'; 
import payablesRoutes from './routes/payables.js';
import qcRoutes from './routes/qc.js'; 
import logisticsRouter from './routes/logistics.js';
import profileRoutes from './routes/profile.js';
import customerRoutes from './routes/customers.js';
import qcMaterialsRoutes from './routes/qc-materials.js';
import leadsRoutes from './routes/leads.js';
import opportunitiesRoutes from './routes/opportunities.js';
import productsRoutes from './routes/products.js';
import emailRoutes from './routes/email.js';
import qaManagementRoutes from './routes/qaManagement.js';
import employeeRoutes from './routes/employees.js';
import socialMediaRoutes from './routes/social-media.js';
import qaBatchReleaseRoutes from './routes/qa-batch-release.js';
import capaManagementRoutes from './routes/capa-management.js';
import riskRoutes from './routes/risk.js';
import path from 'path';
import qaAssignmentRoutes from './routes/qa-assignment.js';
import materialsandqcRoutes from './routes/materialsandqc.js';
import methodOfAnalysisRoutes from './routes/method-of-analysis.js';
import qcSetupRoutes from './routes/qc-setup.js';
import sopManagementRoutes from './routes/sopManagement.js';
import qualityMetricsRoutes from './routes/quality-metrics.js';
import manufacturingFinanceRoutes from './routes/manufacturingFinance.js';
import inventoryRoutes from './routes/inventory.js';
import d4DataRoutes from './routes/d4-data.js';

dotenv.config();


const { PrismaClient } = pkg;
const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));

// Rate limiting - make it more lenient for production endpoints
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Increased from 500 to 1000 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});

// Special rate limiter for production endpoints (more lenient)
const productionLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 200, // Increased from 100 to 200 requests per minute for production endpoints
  message: 'Too many requests from this IP, please try again later.'
});

app.use('/api/', limiter);
app.use('/api/production/', productionLimiter); // Special limiter for production routes

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files (make uploaded files accessible via backend URL)
// This must be before other routes to ensure static files are served correctly
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads'), {
  setHeaders: (res, path) => {
    // Set appropriate headers for file downloads
    if (path.endsWith('.pdf')) {
      res.setHeader('Content-Type', 'application/pdf');
    } else if (path.endsWith('.xlsx') || path.endsWith('.xls')) {
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    } else if (path.endsWith('.csv')) {
      res.setHeader('Content-Type', 'text/csv');
    }
    // Allow files to be opened in browser
    res.setHeader('Content-Disposition', 'inline');
  }
}));

// --- NEW: also expose uploads under /api/uploads so frontend links like /api/uploads/... work ---
app.use('/api/uploads', express.static(path.join(process.cwd(), 'uploads'), {
  setHeaders: (res, path) => {
    if (path.endsWith('.pdf')) {
      res.setHeader('Content-Type', 'application/pdf');
    } else if (path.endsWith('.xlsx') || path.endsWith('.xls')) {
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    } else if (path.endsWith('.csv')) {
      res.setHeader('Content-Type', 'text/csv');
    }
    res.setHeader('Content-Disposition', 'inline');
  }
}));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/notifications', notificationsRouter);
app.use('/api/rfq', rfqRoutes);
app.use('/api/procurement', procurementRoutes);
app.use('/api/production/bom', bomRoutes);
app.use('/api/production', productionRoutes);
app.use('/api/production-workspace', productionWorkspaceRoutes);
app.use('/api/production-release', productionReleaseRoutes);
app.use('/api/ai-insights', aiInsightsRoutes);
app.use('/api/warehouses', warehousesRoutes);
app.use('/api/equipment', equipmentRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/import', importRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/payables', payablesRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/finance', manufacturingFinanceRoutes);
app.use('/api/ar', accountsReceivableRoutes);
app.use('/api/ap', accountsPayableRoutes);
app.use('/api/qc', qcRoutes);
app.use('/api/logistics', logisticsRouter);
app.use('/api/profile', profileRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/qc-materials', qcMaterialsRoutes);
app.use('/api/leads', leadsRoutes);
app.use('/api/opportunities', opportunitiesRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/email', emailRoutes);
app.use('/api/qa-management', qaManagementRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/social-media', socialMediaRoutes);
app.use('/api/qa-batch-release', qaBatchReleaseRoutes);
app.use('/api/risk', riskRoutes);
app.use('/api/qa-assignment', qaAssignmentRoutes);
app.use('/api/materialsandqc', materialsandqcRoutes);
app.use('/api/method-of-analysis', methodOfAnalysisRoutes);
app.use('/api/qc-setup', qcSetupRoutes);
app.use('/api/sop-management', sopManagementRoutes);
app.use('/api/quality-metrics', qualityMetricsRoutes);

// Mount CAPA management routes at dedicated endpoint
app.use('/api/capa-management', capaManagementRoutes);

// D4 Agent generic data table access (system token auth)
app.use('/api/d4-data', d4DataRoutes);

// Expose QA routes also at top-level /api so UI can call endpoints like /api/sop, /api/training, /api/batch-release, /api/activities
app.use('/api', qaManagementRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    message: 'D4 Supplier Management API is running!',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server with automatic port detection and robust error handling
async function startServer() {
  console.log(`🔍 Looking for available port starting from ${PORT}...`);
  
  try {
    // First, find an available port
    const availablePort = await findAvailablePort(PORT);
    console.log(`✅ Found available port: ${availablePort}`);
    
    // Create server with enhanced error handling
    const server = app.listen(availablePort, () => {
      console.log(`🚀 Server successfully started on port ${availablePort}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔗 API Base URL: http://localhost:${availablePort}/api`);
      console.log(`🏥 Health Check: http://localhost:${availablePort}/api/health`);
      
      if (availablePort !== parseInt(PORT)) {
        console.log(`⚠️ Note: Original port ${PORT} was busy, using port ${availablePort} instead`);
        console.log(`💡 Tip: You may need to update your frontend configuration to use port ${availablePort}`);
      }
    });

    // Enhanced error handling for server
    server.on('error', async (err) => {
      console.error('❌ Server startup error:', err);
      
      if (err.code === 'EADDRINUSE') {
        console.log(`🔄 Port ${availablePort} became busy after detection, trying to find another port...`);
        
        // Try to find another port
        try {
          const newPort = await findAvailablePort(availablePort + 1);
          console.log(`� Retrying with port ${newPort}...`);
          
          // Restart server on new port
          const retryServer = app.listen(newPort, () => {
            console.log(`🚀 Server successfully started on backup port ${newPort}`);
            console.log(`🔗 API Base URL: http://localhost:${newPort}/api`);
          });
          
          // Add error handling for retry server too
          retryServer.on('error', (retryErr) => {
            console.error('❌ Retry server error:', retryErr);
            if (retryErr.code === 'EADDRINUSE') {
              console.log('❌ Multiple port conflicts detected. Please manually stop conflicting processes.');
              console.log('💡 Run: taskkill /F /IM node.exe');
              console.log('💡 Then retry: npm run dev');
            }
            process.exit(1);
          });
          
          return retryServer;
        } catch (retryError) {
          console.error('❌ Failed to find alternative port:', retryError);
          process.exit(1);
        }
      } else {
        console.error('❌ Unexpected server error:', err);
        process.exit(1);
      }
    });

    return server;
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    
    // Additional debugging information
    if (error.message.includes('EADDRINUSE')) {
      console.log('💡 Port conflict detected. To resolve:');
      console.log(`   1. Kill existing processes: taskkill /F /IM node.exe`);
      console.log(`   2. Check port usage: netstat -ano | findstr :${PORT}`);
      console.log(`   3. Use a different port by setting PORT environment variable`);
    }
    
    process.exit(1);
  }
}

// Start the server
startServer();

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🔄 Shutting down server...');
  await prisma.$disconnect();
  process.exit(0);
});

export default app;
