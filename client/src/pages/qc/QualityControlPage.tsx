import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { FileText, List, Package, CheckCircle, Plus } from 'lucide-react';
import api from '../../services/api';
import InstructionsPage from './InstructionsPage';
import ChecklistsPage from './ChecklistsPage';
import BatchesPage from './BatchesPage';

const QualityControlPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [dashboardData, setDashboardData] = useState({
    totalBatches: 0,
    passedBatches: 0,
    failedBatches: 0,
    pendingBatches: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const res = await api.get('/qc/dashboard');
      if (res.data.success) {
        setDashboardData(res.data.data);
      }
    } catch (error) {
      console.error('Error loading QC dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'batches', label: 'Batches', icon: Package, path: '/dashboard/production/quality-control' },
    { id: 'instructions', label: 'Instructions & Checklists', icon: FileText, path: '/dashboard/production/quality-control/instructions' }
  ];

  const isTabActive = (path: string) => {
    if (path === '/dashboard/production/quality-control') {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="space-y-6 w-full max-w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Quality Control</h1>
          <p className="text-gray-600 text-base sm:text-sm">Manage QC instructions, checklists, and batch tracking</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 w-full">
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-blue-600">{dashboardData.totalBatches}</div>
          <div className="text-sm text-gray-600">Total Batches</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-green-600">{dashboardData.passedBatches}</div>
          <div className="text-sm text-gray-600">Completed</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-orange-600">{dashboardData.pendingBatches}</div>
          <div className="text-sm text-gray-600">In Progress</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-red-600">{dashboardData.failedBatches}</div>
          <div className="text-sm text-gray-600">Failed</div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white shadow-sm rounded-lg">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => navigate(tab.path)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors ${
                  isTabActive(tab.path)
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="h-5 w-5" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          <Routes>
            <Route path="/" element={<BatchesPage />} />
            <Route path="/instructions" element={<InstructionsPage />} />
            <Route path="/checklists" element={<ChecklistsPage />} />
          </Routes>
        </div>
      </div>
    </div>
  );
};

export default QualityControlPage;
