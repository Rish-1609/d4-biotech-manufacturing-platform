import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import AuthPage from './pages/auth/AuthPage';
import DashboardLayout from './components/layout/DashboardLayout';
import DashboardHome from './pages/dashboard/WorkingDashboard';
import SupplierTable from './components/suppliers/SupplierTable';
import CustomerManagement from './pages/customers/CustomerManagement';
import StockOverview from './components/stock/StockOverview';
import StockMovements from './components/stock/StockMovements';
import ItemMaster from './components/stock/ItemMaster';
import StockDashboard from './components/stock/StockDashboard';
import ProtectedRoute from './components/auth/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import SolutionsPage from './pages/SolutionsPage';
import SolutionDetailPage from './pages/SolutionDetailPage';
import RFQTable from './components/rfq/RFQTable';
import SupplierRFQResponsePage from './pages/SupplierRFQResponsePage';
import ProcurementTracker from './components/procurement/ProcurementTracker';
import BOMManagement from './pages/production/BOMManagement';
import ProductionOrdersEnhanced from './pages/production/ProductionOrdersEnhanced';
import JobScheduling from './pages/production/JobScheduling';
import EnhancedJobScheduling from './pages/production/EnhancedJobScheduling';
import EquipmentManagement from './pages/production/EquipmentManagement';
import ProductionWorkspace from './pages/production/ProductionWorkspace';
import BatchDetailPage from './pages/production/BatchDetailPage';
import ProductionReleaseAnalytics from './pages/production/ProductionReleaseAnalytics';
import ManageDataPage from './pages/dashboard/ExportDataPage'; 
import ProcurementAnalytics from './pages/analytics/ProcurementAnalytics';
import FinanceMaster from './pages/financials/FinanceMaster';
import TransactionsDashboard from './pages/financials/TransactionsDashboard';
import ManufacturingFinance from './pages/financials/ManufacturingFinance';
import GLReporting from './pages/financials/GLReporting';
import QualityControlPage from './pages/qc/QualityControlPage';
import LogisticsPage from './pages/logistics/LogisticsPage';
import SupplierAnalytics from './pages/analytics/SupplierAnalytics';
import QCMaterialManagement from './pages/dashboard/qc/QCMaterialManagement';
import LeadsOpportunitiesPage from './pages/crm/LeadsOpportunitiesPage';
import SOPManagement from './pages/dashboard/quality-management/SOPManagement';
import SOPManagementNew from './pages/dashboard/quality-management/SOPManagementNew';
import CAPARecordsPage from './pages/qa/CAPARecordsPage';
import RiskManagementPage from './pages/qa/RiskManagementPage';
import QAActivitiesPage from './pages/qa/QAActivitiesPage';
import QASOPManagementPage from './pages/qa/QASOPManagementPage';
import QABatchReleasePage from './pages/qa/QABatchReleasePage';
import QATrainingRecordsPage from './pages/qa/QATrainingRecordsPage';
import EmployeeManagement from './pages/hr/EmployeeManagement';
import AttendanceManagement from './pages/hr/AttendanceManagement';
import PerformanceManagement from './pages/hr/PerformanceManagement';
import PayrollManagement from './pages/hr/PayrollManagement';
import TrainingDevelopment from './pages/hr/TrainingDevelopment';
import SocialMediaMarketingPage from './pages/crm/SocialMediaMarketingPage';
import CAPAManagementPage from './pages/qa/CAPAManagementPage';
import QAAssignmentTrackerPage from './pages/qa/QAAssignmentTrackerPage';
import MaterialsAndQCManagement from './pages/dashboard/qc/MaterialsAndQCManagement';
import QCSetupInstructions from './pages/dashboard/qc/QCSetupInstructions';
import AITracker from './pages/ai/AITracker';


function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                style: {
                  background: '#22c55e',
                },
              },
              error: {
                style: {
                  background: '#ef4444',
                },
              },
            }}
          />
          
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/solutions" element={<SolutionsPage />} />
            <Route path="/solutions/:solutionId" element={<SolutionDetailPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }>
              <Route index element={<DashboardHome />} />
              {/* Supplier Management */}
              <Route path="inventory/suppliers" element={
                <ProtectedRoute>
                  <SupplierTable />
                </ProtectedRoute>
              } />
              {/* Customer Management */}
              <Route path="customers" element={
                <ProtectedRoute>
                  <CustomerManagement />
                </ProtectedRoute>
              } />
              <Route path="inventory/stock" element={
                <ProtectedRoute>
                  <StockOverview />
                </ProtectedRoute>
              } />
              <Route path="inventory/stock-movements" element={
                <ProtectedRoute>
                  <StockMovements />
                </ProtectedRoute>
              } />
              <Route path="inventory/item-master" element={
                <ProtectedRoute>
                  <ItemMaster />
                </ProtectedRoute>
              } />
              <Route path="inventory/dashboard" element={
                <ProtectedRoute>
                  <StockDashboard />
                </ProtectedRoute>
              } />
              <Route path="procurement/rfq" element={
                <ProtectedRoute>
                  <RFQTable />
                </ProtectedRoute>
              } />
              <Route path="procurement/tracking" element={
                <ProtectedRoute>
                  <ProcurementTracker />
                </ProtectedRoute>
              } />
              <Route path="production/bom" element={
                <ProtectedRoute>
                  <BOMManagement />
                </ProtectedRoute>
              } />
              <Route path="production-workspace" element={
                <ProtectedRoute>
                  <ProductionWorkspace />
                </ProtectedRoute>
              } />
              <Route path="production-workspace/:id" element={
                <ProtectedRoute>
                  <BatchDetailPage />
                </ProtectedRoute>
              } />
              <Route path="production/release-analytics" element={
                <ProtectedRoute>
                  <ProductionReleaseAnalytics />
                </ProtectedRoute>
              } />
              <Route path="qc/sop" element={
                <ProtectedRoute>
                  <SOPManagement />
                </ProtectedRoute>
              } />
              <Route path="production/orders" element={
                <ProtectedRoute>
                  <ProductionOrdersEnhanced />
                </ProtectedRoute>
              } />
              <Route path="production/scheduling" element={
                <ProtectedRoute>
                  <EnhancedJobScheduling />
                </ProtectedRoute>
              } />
              <Route path="production/equipment" element={
                <ProtectedRoute>
                  <EquipmentManagement />
                </ProtectedRoute>
              } />
              <Route path="production/quality-control/*" element={
                <ProtectedRoute>
                  <QualityControlPage />
                </ProtectedRoute>
              } />
              <Route path="production/logistics" element={
                <ProtectedRoute>
                  <LogisticsPage />
                </ProtectedRoute>
              } />
              <Route path="export-data" element={
                <ProtectedRoute>
                  <ManageDataPage />
                </ProtectedRoute>
              } />
              <Route path="cost" element={
                <ProtectedRoute>
                  <div>Cost Management - Coming Soon</div>
                </ProtectedRoute>
              } />
              <Route path="analytics/procurement" element={
                <ProtectedRoute>
                  <ProcurementAnalytics />
                </ProtectedRoute>
              } />
              <Route path="analytics/suppliers" element={
                <ProtectedRoute>
                  <SupplierAnalytics />
                </ProtectedRoute>
              } />
              <Route path="qc/materials" element={
                <ProtectedRoute>
                  <QCMaterialManagement />
                </ProtectedRoute>
              } />
              <Route path="crm/leads" element={
                <ProtectedRoute>
                  <LeadsOpportunitiesPage />
                </ProtectedRoute>
              } />
              <Route path="qa/capa-records" element={
                <ProtectedRoute>
                  <CAPARecordsPage />
                </ProtectedRoute>
              } />
              <Route path="qa/risk-management" element={
                <ProtectedRoute>
                  <RiskManagementPage />
                </ProtectedRoute>
              } />
              <Route path="qa/qa-activities" element={
                <ProtectedRoute>
                  <QAActivitiesPage />
                </ProtectedRoute>
              } />
              <Route path="qa/sop-management" element={
                <ProtectedRoute>
                  <QASOPManagementPage />
                </ProtectedRoute>
              } />
              <Route path="qa/training-records" element={
                <ProtectedRoute>
                  <QATrainingRecordsPage />
                </ProtectedRoute>
              } />
              <Route path="qa/batch-release" element={
                <ProtectedRoute>
                  <QABatchReleasePage />
                </ProtectedRoute>
              } />
              
              {/* HR Routes */}
              <Route path="hr/employees" element={
                <ProtectedRoute>
                  <EmployeeManagement />
                </ProtectedRoute>
              } />
              <Route path="hr/attendance" element={
                <ProtectedRoute>
                  <AttendanceManagement />
                </ProtectedRoute>
              } />
              <Route path="hr/performance" element={
                <ProtectedRoute>
                  <PerformanceManagement />
                </ProtectedRoute>
              } />
              <Route path="hr/payroll" element={
                <ProtectedRoute>
                  <PayrollManagement />
                </ProtectedRoute>
              } />
              <Route path="hr/training" element={
                <ProtectedRoute>
                  <TrainingDevelopment />
                </ProtectedRoute>
              } />
              <Route path="crm/social-media" element={
                <ProtectedRoute>
                  <SocialMediaMarketingPage />
                </ProtectedRoute>
              } />
              <Route path="qa/capa-management" element={
                <ProtectedRoute>
                  <CAPAManagementPage />
                </ProtectedRoute>
              } />
              <Route path="qa/assignment-tracker" element={<QAAssignmentTrackerPage />} />
              <Route path="qa/sop-management-new" element={
                <ProtectedRoute>
                  <SOPManagementNew />
                </ProtectedRoute>
              } />
              <Route path="qc/materials-management" element={
                <ProtectedRoute>
                  <MaterialsAndQCManagement />
                </ProtectedRoute>
              } />
              <Route path="qc/setup-instructions" element={
                <ProtectedRoute>
                  <QCSetupInstructions />
                </ProtectedRoute>
              } />
              
              {/* Finance Routes */}
              <Route path="financials/master" element={
                <ProtectedRoute>
                  <FinanceMaster />
                </ProtectedRoute>
              } />
              
              <Route path="financials/transactions" element={
                <ProtectedRoute>
                  <TransactionsDashboard />
                </ProtectedRoute>
              } />
              
              <Route path="financials/manufacturing" element={
                <ProtectedRoute>
                  <ManufacturingFinance />
                </ProtectedRoute>
              } />
              
              <Route path="financials/reporting" element={
                <ProtectedRoute>
                  <GLReporting />
                </ProtectedRoute>
              } />

              {/* AI Tracker */}
              <Route path="ai-tracker" element={
                <ProtectedRoute>
                  <AITracker />
                </ProtectedRoute>
              } />
              
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Route>
            <Route path="/supplier-rfq/:rfq_id" element={<SupplierRFQResponsePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}


export default App;
