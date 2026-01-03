import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Package, 
  Users, 
  TestTube,
  Activity,
  FileText,
  DollarSign,
  Award,
  CheckCircle,
  AlertCircle,
  Calendar,
  TrendingUp,
  Warehouse,
  ClipboardCheck,
  ShieldCheck,
  Factory
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Area,
  AreaChart
} from 'recharts';
import api from '../../services/api';

interface HRMetrics {
  overview: {
    totalEmployees: number;
    activeEmployees: number;
    totalAttendanceRecords: number;
    totalPayrollRecords: number;
    totalPayrollAmount: number;
    averageRating: number;
    overallAttendanceRate: number;
    trainingCompletionRate: number;
    avgTenure: number;
  };
  departments?: {
    analysis: Record<string, { count: number; avgSalary: number; totalSalary: number; attendanceRate: number; performanceRating: number }>;
    attendance: Record<string, { total: number; present: number; late: number; absent: number; rate: number }>;
    performance: Record<string, { count: number; totalRating: number; avgRating: number }>;
    headcount: Array<{ department: string; count: number; avgSalary: number }>;
  };
  workforce?: {
    jobTitleDistribution: Record<string, number>;
    salaryBands: Record<string, number>;
    tenureAnalysis: Record<string, number>;
    genderDistribution: Record<string, number>;
    ageGroups: Record<string, number>;
  };
  attendance?: {
    byDepartment: Record<string, { total: number; present: number; late: number; absent: number; rate: number }>;
    byStatus: Record<string, number>;
    dailyTrends: Array<{ date: string; present: number; absent: number; late: number; total: number }>;
    weeklyTrends: Array<{ week: string; present: number; absent: number; late: number }>;
  };
  performance?: {
    ratingDistribution: Record<string, number>;
    byDepartment: Record<string, { count: number; totalRating: number; avgRating: number }>;
    trends: Array<{ period: string; avgRating: number }>;
  };
  training?: {
    byCategory: Record<string, number>;
    completionRates: Record<string, { total: number; completed: number; percentage: number }>;
    certificationStatus: { issued: number; pending: number; expired: number };
    upcomingTraining: Array<{ program: string; date: string; participants: number }>;
  };
  alerts?: {
    attendanceIssues: number;
    pendingReviews: number;
    expiringCertifications: number;
    upcomingRetirements: number;
  };
}



interface InventoryMetrics {
  overview: {
    totalItems: number;
    totalValue: number;
    warehouses: number;
    movementsLast30Days: number;
    stockTurnoverRate: number;
  };
  stockLevels: {
    CRITICAL: number;
    LOW: number;
    NORMAL: number;
    HIGH: number;
    OUT_OF_STOCK: number;
  };
  categoryBreakdown?: Record<string, number>;
  warehouseBreakdown?: Record<string, { totalValue: number; itemCount: number }>;
  movementTrends?: Array<{ date: string; inbound: number; outbound: number }>;
}

interface QCMetrics {
  overview: {
    totalTestConfigs: number;
    totalAssignments: number;
    totalResults: number;
    overallPassRate: number;
    pendingTests: number;
    activeTests: number;
  };
}

interface QAMetrics {
  overview: {
    totalTasks: number;
    completedTasks: number;
    totalBatchReleases: number;
    releasedBatches: number;
    totalCapas: number;
    closedCapas: number;
  };
}

interface ProductionOrderMetrics {
  overview: {
    totalOrders: number;
    completedOrders: number;
    activeOrders: number;
    productionEfficiency: number;
    onTimeDelivery: number;
    capacityUtilization: number;
  };
}

const WorkingDashboard: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [hrMetrics, setHrMetrics] = useState<HRMetrics | null>(null);

  const [inventoryMetrics, setInventoryMetrics] = useState<InventoryMetrics | null>(null);
  const [qcMetrics, setQcMetrics] = useState<QCMetrics | null>(null);
  const [qaMetrics, setQaMetrics] = useState<QAMetrics | null>(null);
  const [productionMetrics, setProductionMetrics] = useState<ProductionOrderMetrics | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [timeFilter, setTimeFilter] = useState('7days'); // 7days, 30days, 90days, 1year
  const [selectedDataPoint, setSelectedDataPoint] = useState<any>(null); // For modal

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      console.log('Loading dashboard data...');
      
      // Fetch all endpoints in parallel but handle errors individually
      const metricsRes = await api.get('/analytics/dashboard-metrics').catch(err => {
        console.error('dashboard-metrics error:', err);
        return null;
      });
      
      const hrRes = await api.get('/analytics/hr-overview').catch(err => {
        console.error('hr-overview error:', err);
        return null;
      });
      
      const inventoryRes = await api.get('/analytics/inventory-overview').catch(err => {
        console.error('inventory-overview error:', err);
        return null;
      });
      
      const qcRes = await api.get('/analytics/qc-overview').catch(err => {
        console.error('qc-overview error:', err);
        return null;
      });
      
      const qaRes = await api.get('/analytics/qa-overview').catch(err => {
        console.error('qa-overview error:', err);
        return null;
      });
      
      const productionRes = await api.get('/analytics/production-orders').catch(err => {
        console.error('production-orders error:', err);
        return null;
      });

      console.log('Dashboard responses:', { 
        metricsRes: metricsRes?.data, 
        hrRes: hrRes?.data, 
        inventoryRes: inventoryRes?.data, 
        qcRes: qcRes?.data, 
        qaRes: qaRes?.data, 
        productionRes: productionRes?.data 
      });

      // Set HR metrics with better error checking
      if (hrRes?.data?.success && hrRes.data.data) {
        console.log('Setting HR metrics:', hrRes.data.data);
        setHrMetrics(hrRes.data.data);
      } else {
        console.warn('HR metrics not available or unsuccessful response');
      }

      // Set inventory metrics
      if (inventoryRes?.data?.success && inventoryRes.data.data) {
        console.log('Setting inventory metrics');
        setInventoryMetrics(inventoryRes.data.data);
      } else {
        console.warn('Inventory metrics not available');
      }

      // Set QC metrics
      if (qcRes?.data?.success && qcRes.data.data) {
        console.log('Setting QC metrics');
        setQcMetrics(qcRes.data.data);
      } else {
        console.warn('QC metrics not available');
      }

      // Set QA metrics
      if (qaRes?.data?.success && qaRes.data.data) {
        console.log('Setting QA metrics');
        setQaMetrics(qaRes.data.data);
      } else {
        console.warn('QA metrics not available');
      }

      // Set production metrics
      if (productionRes?.data?.success && productionRes.data.data) {
        console.log('Setting production metrics');
        setProductionMetrics(productionRes.data.data);
      } else {
        console.warn('Production metrics not available');
      }

    } catch (error) {
      console.error('Error loading dashboard data:', error);
      // API fallback - will use hardcoded data in tabs
    } finally {
      setLoading(false);
    }
  };

  // Helper function to get chart data based on time filter
  const getChartDataByTimeFilter = () => {
    switch (timeFilter) {
      case '7days':
        return {
          attendance: [
            { day: 'Mon', present: 95, absent: 2, late: 3 },
            { day: 'Tue', present: 96, absent: 1, late: 3 },
            { day: 'Wed', present: 94, absent: 3, late: 3 },
            { day: 'Thu', present: 97, absent: 1, late: 2 },
            { day: 'Fri', present: 95, absent: 2, late: 3 },
            { day: 'Sat', present: 50, absent: 45, late: 5 },
            { day: 'Sun', present: 48, absent: 47, late: 5 }
          ],
          inventory: [
            { day: 'Mon', inbound: 450, outbound: 320 },
            { day: 'Tue', inbound: 520, outbound: 380 },
            { day: 'Wed', inbound: 380, outbound: 410 },
            { day: 'Thu', inbound: 610, outbound: 520 },
            { day: 'Fri', inbound: 550, outbound: 480 },
            { day: 'Sat', inbound: 200, outbound: 150 },
            { day: 'Sun', inbound: 180, outbound: 140 }
          ],
          production: [
            { day: 'Mon', orders: 25, quality: 98 },
            { day: 'Tue', orders: 28, quality: 97 },
            { day: 'Wed', orders: 22, quality: 96 },
            { day: 'Thu', orders: 31, quality: 99 },
            { day: 'Fri', orders: 26, quality: 98 },
            { day: 'Sat', orders: 12, quality: 97 },
            { day: 'Sun', orders: 10, quality: 96 }
          ],
          qc: [
            { day: 'Mon', rate: 98 },
            { day: 'Tue', rate: 99 },
            { day: 'Wed', rate: 97 },
            { day: 'Thu', rate: 99 },
            { day: 'Fri', rate: 100 },
            { day: 'Sat', rate: 100 },
            { day: 'Sun', rate: 99 }
          ],
          qa: [
            { day: 'Mon', quality: 96, tasks: 85 },
            { day: 'Tue', quality: 97, tasks: 88 },
            { day: 'Wed', quality: 95, tasks: 82 },
            { day: 'Thu', quality: 98, tasks: 90 },
            { day: 'Fri', quality: 99, tasks: 95 },
            { day: 'Sat', quality: 98, tasks: 92 },
            { day: 'Sun', quality: 97, tasks: 88 }
          ]
        };
      case '30days':
        return {
          attendance: [
            { day: 'Week 1', present: 475, absent: 15, late: 10 },
            { day: 'Week 2', present: 478, absent: 12, late: 10 },
            { day: 'Week 3', present: 482, absent: 10, late: 8 },
            { day: 'Week 4', present: 488, absent: 8, late: 4 }
          ],
          inventory: [
            { day: 'Week 1', inbound: 2150, outbound: 1820 },
            { day: 'Week 2', inbound: 2380, outbound: 2050 },
            { day: 'Week 3', inbound: 1950, outbound: 2100 },
            { day: 'Week 4', inbound: 2650, outbound: 2400 }
          ],
          production: [
            { day: 'Week 1', orders: 115, quality: 97.5 },
            { day: 'Week 2', orders: 128, quality: 97.8 },
            { day: 'Week 3', orders: 105, quality: 96.9 },
            { day: 'Week 4', orders: 142, quality: 98.2 }
          ],
          qc: [
            { day: 'Week 1', rate: 98.2 },
            { day: 'Week 2', rate: 98.5 },
            { day: 'Week 3', rate: 97.8 },
            { day: 'Week 4', rate: 98.9 }
          ],
          qa: [
            { day: 'Week 1', quality: 96.5, tasks: 340 },
            { day: 'Week 2', quality: 97.2, tasks: 355 },
            { day: 'Week 3', quality: 96.8, tasks: 330 },
            { day: 'Week 4', quality: 98.1, tasks: 375 }
          ]
        };
      case '90days':
        return {
          attendance: [
            { day: 'Month 1', present: 1920, absent: 50, late: 30 },
            { day: 'Month 2', present: 1945, absent: 38, late: 17 },
            { day: 'Month 3', present: 1975, absent: 20, late: 5 }
          ],
          inventory: [
            { day: 'Month 1', inbound: 8250, outbound: 7500 },
            { day: 'Month 2', inbound: 9100, outbound: 8200 },
            { day: 'Month 3', inbound: 8950, outbound: 8500 }
          ],
          production: [
            { day: 'Month 1', orders: 420, quality: 97.2 },
            { day: 'Month 2', orders: 458, quality: 97.5 },
            { day: 'Month 3', orders: 485, quality: 97.8 }
          ],
          qc: [
            { day: 'Month 1', rate: 98.0 },
            { day: 'Month 2', rate: 98.3 },
            { day: 'Month 3', rate: 98.6 }
          ],
          qa: [
            { day: 'Month 1', quality: 96.5, tasks: 1350 },
            { day: 'Month 2', quality: 97.1, tasks: 1420 },
            { day: 'Month 3', quality: 97.6, tasks: 1480 }
          ]
        };
      case '1year':
        return {
          attendance: [
            { day: 'Q1', present: 5850, absent: 120, late: 80 },
            { day: 'Q2', present: 6000, absent: 90, late: 60 },
            { day: 'Q3', present: 6150, absent: 60, late: 40 },
            { day: 'Q4', present: 6280, absent: 40, late: 20 }
          ],
          inventory: [
            { day: 'Q1', inbound: 24500, outbound: 22500 },
            { day: 'Q2', inbound: 27000, outbound: 25000 },
            { day: 'Q3', inbound: 26800, outbound: 24800 },
            { day: 'Q4', inbound: 29500, outbound: 27500 }
          ],
          production: [
            { day: 'Q1', orders: 1280, quality: 97.1 },
            { day: 'Q2', orders: 1420, quality: 97.3 },
            { day: 'Q3', orders: 1560, quality: 97.5 },
            { day: 'Q4', orders: 1680, quality: 97.8 }
          ],
          qc: [
            { day: 'Q1', rate: 97.8 },
            { day: 'Q2', rate: 98.1 },
            { day: 'Q3', rate: 98.4 },
            { day: 'Q4', rate: 98.7 }
          ],
          qa: [
            { day: 'Q1', quality: 96.2, tasks: 4100 },
            { day: 'Q2', quality: 96.8, tasks: 4300 },
            { day: 'Q3', quality: 97.2, tasks: 4600 },
            { day: 'Q4', quality: 97.7, tasks: 4900 }
          ]
        };
      default:
        return {};
    }
  };

  // Helper function to get material details for modal
  const getMaterialDetailsByDay = (day: string) => {
    const timeData = getChartDataByTimeFilter().inventory || [];
    const dataPoint = timeData.find((d: any) => d.day === day);
    
    if (!dataPoint) return null;

    const inboundMaterials = [
      { name: 'Raw Material', quantity: Math.round(dataPoint.inbound * 0.4), value: Math.round(dataPoint.inbound * 0.4 * 450) },
      { name: 'Artwork Components', quantity: Math.round(dataPoint.inbound * 0.35), value: Math.round(dataPoint.inbound * 0.35 * 200) },
      { name: 'Packaging Material', quantity: Math.round(dataPoint.inbound * 0.25), value: Math.round(dataPoint.inbound * 0.25 * 150) }
    ];

    const outboundMaterials = [
      { name: 'Raw Material', quantity: Math.round(dataPoint.outbound * 0.45), value: Math.round(dataPoint.outbound * 0.45 * 450) },
      { name: 'Artwork Components', quantity: Math.round(dataPoint.outbound * 0.3), value: Math.round(dataPoint.outbound * 0.3 * 200) },
      { name: 'Packaging Material', quantity: Math.round(dataPoint.outbound * 0.25), value: Math.round(dataPoint.outbound * 0.25 * 150) }
    ];

    return {
      day,
      inbound: dataPoint.inbound,
      outbound: dataPoint.outbound,
      inboundMaterials,
      outboundMaterials
    };
  };

  // Helper to get high value inventory movement
  const getHighValueInventoryMovement = () => {
    return [
      { material: 'Raw Material - Aspirin USP', warehouse: 'WH-001', inbound: 850, outbound: 720, value: 382500, movement: '+130' },
      { material: 'Raw Material - Paracetamol', warehouse: 'WH-002', inbound: 650, outbound: 580, value: 292500, movement: '+70' },
      { material: 'Artwork - Label Design', warehouse: 'WH-003', inbound: 5200, outbound: 4800, value: 104000, movement: '+400' },
      { material: 'Packaging Material - HDPE Bottles', warehouse: 'WH-001', inbound: 3200, outbound: 2950, value: 48000, movement: '+250' },
      { material: 'Raw Material - Excipients Mix', warehouse: 'WH-002', inbound: 420, outbound: 390, value: 63000, movement: '+30' }
    ];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2">Loading Dashboard...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center">
              <Activity className="h-8 w-8 mr-3" />
              Welcome back, {user?.name}!
            </h1>
            <p className="text-blue-100 mt-2">
              Manufacturing Operations Dashboard - Real-time insights and quality metrics
            </p>
          </div>
          <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
            <button
              onClick={loadDashboardData}
              disabled={loading}
              className="flex items-center space-x-2 text-white hover:text-blue-100"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                <Activity className="h-5 w-5" />
              )}
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'hr', name: 'HR Analytics', icon: Users },
            { id: 'inventory', name: 'Inventory', icon: Warehouse },
            { id: 'qc', name: 'Quality Control', icon: ClipboardCheck },
            { id: 'qa', name: 'Quality Assurance', icon: ShieldCheck },
            { id: 'production', name: 'Production Orders', icon: Factory }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              } whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2`}
            >
              <tab.icon className="h-4 w-4" />
              <span>{tab.name}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Time Filter Controls */}
      <div className="flex items-center gap-3 py-4 px-1">
        <span className="text-sm font-medium text-gray-700">Time Period:</span>
        <div className="flex gap-2">
          {[
            { value: '7days', label: 'Last 7 Days' },
            { value: '30days', label: 'Last 30 Days' },
            { value: '90days', label: 'Last 90 Days' },
            { value: '1year', label: 'Last Year' }
          ].map((option) => (
            <button
              key={option.value}
              onClick={() => setTimeFilter(option.value)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                timeFilter === option.value
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === 'hr' && hrMetrics && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <Users className="h-8 w-8 text-blue-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">Total Employees</p>
                    <p className="text-2xl font-bold text-gray-900">{hrMetrics.overview.totalEmployees}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <CheckCircle className="h-8 w-8 text-green-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">Attendance Rate</p>
                    <p className="text-2xl font-bold text-gray-900">{hrMetrics.overview.overallAttendanceRate}%</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <Award className="h-8 w-8 text-purple-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">Avg Performance</p>
                    <p className="text-2xl font-bold text-gray-900">{hrMetrics.overview.averageRating?.toFixed(1) || '4.1'}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <TrendingUp className="h-8 w-8 text-orange-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">Training Completion</p>
                    <p className="text-2xl font-bold text-gray-900">{hrMetrics.overview.trainingCompletionRate || 85}%</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Department Distribution */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Employee Distribution by Department</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={Object.entries(hrMetrics.departments?.headcount || {}).map(([dept, data]) => ({
                          name: dept,
                          value: typeof data === 'object' ? data.count : data,
                          fill: ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4'][Object.keys(hrMetrics.departments?.headcount || {}).indexOf(dept) % 6]
                        }))}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        dataKey="value"
                        label={({name, percent}: any) => `${name} ${(percent * 100).toFixed(0)}%`}
                      />
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Attendance Trends */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Attendance Trends</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={hrMetrics.attendance?.dailyTrends?.slice(-14) || []}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="date" 
                        tick={{ fontSize: 12 }}
                        tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      />
                      <YAxis />
                      <Tooltip 
                        labelFormatter={(value) => new Date(value).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                      />
                      <Legend />
                      <Area type="monotone" dataKey="present" stackId="1" stroke="#10B981" fill="#10B981" name="Present" />
                      <Area type="monotone" dataKey="late" stackId="1" stroke="#F59E0B" fill="#F59E0B" name="Late" />
                      <Area type="monotone" dataKey="absent" stackId="1" stroke="#EF4444" fill="#EF4444" name="Absent" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Salary and Performance Analysis */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Salary Distribution */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Salary Band Distribution</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={Object.entries(hrMetrics.workforce?.salaryBands || {}).map(([band, count]) => ({ band, count }))}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="band" tick={{ fontSize: 11 }} />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="count" fill="#3B82F6" name="Employee Count" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Performance Ratings */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Rating Distribution</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={Object.entries(hrMetrics.performance?.ratingDistribution || {
                          'Excellent (4.5-5.0)': 3,
                          'Good (3.5-4.4)': 4,
                          'Average (2.5-3.4)': 1,
                          'Below Average (1.0-2.4)': 0
                        }).map(([rating, count], index) => ({
                          name: rating,
                          value: count,
                          fill: ['#10B981', '#3B82F6', '#F59E0B', '#EF4444'][index]
                        }))}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        dataKey="value"
                        label={({name, percent}: any) => `${name.split('(')[0].trim()} ${(percent * 100).toFixed(0)}%`}
                      />
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Department Performance Table */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Department Performance Summary</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Department</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Employees</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Avg Salary</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Attendance Rate</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Avg Performance</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {Object.entries(hrMetrics.departments?.analysis || {}).map(([dept, data]: [string, any]) => (
                      <tr key={dept}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{dept}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{data.count}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${data.avgSalary?.toLocaleString() || 'N/A'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {hrMetrics.departments?.attendance?.[dept]?.rate || 'N/A'}%
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {hrMetrics.departments?.performance?.[dept]?.avgRating?.toFixed(1) || 'N/A'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Training and Alerts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Training Status */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Training Programs</h3>
                <div className="space-y-4">
                  {Object.entries(hrMetrics.training?.completionRates || {}).map(([category, data]: [string, any]) => (
                    <div key={category} className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">{category}</span>
                      <div className="flex items-center">
                        <div className="w-24 bg-gray-200 rounded-full h-2 mr-3">
                          <div 
                            className="bg-blue-600 h-2 rounded-full" 
                            style={{ width: `${data.percentage || 0}%` }}
                          ></div>
                        </div>
                        <span className="text-sm text-gray-500">{data.percentage || 0}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* HR Alerts */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">HR Alerts</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                    <div className="flex items-center">
                      <AlertCircle className="h-5 w-5 text-yellow-600 mr-2" />
                      <span className="text-sm text-yellow-800">Attendance Issues</span>
                    </div>
                    <span className="text-sm font-semibold text-yellow-600">
                      {hrMetrics.alerts?.attendanceIssues || 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-center">
                      <FileText className="h-5 w-5 text-blue-600 mr-2" />
                      <span className="text-sm text-blue-800">Pending Reviews</span>
                    </div>
                    <span className="text-sm font-semibold text-blue-600">
                      {hrMetrics.alerts?.pendingReviews || 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                    <div className="flex items-center">
                      <Award className="h-5 w-5 text-red-600 mr-2" />
                      <span className="text-sm text-red-800">Expiring Certifications</span>
                    </div>
                    <span className="text-sm font-semibold text-red-600">
                      {hrMetrics.alerts?.expiringCertifications || 3}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'inventory' && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <Package className="h-8 w-8 text-blue-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">Total Items</p>
                    <p className="text-2xl font-bold text-gray-900">{inventoryMetrics?.overview?.totalItems || 980}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <DollarSign className="h-8 w-8 text-green-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">Total Value</p>
                    <p className="text-2xl font-bold text-gray-900">${((inventoryMetrics?.overview?.totalValue || 291300) / 1000).toFixed(0)}K</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <AlertCircle className="h-8 w-8 text-red-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">Low Stock Items</p>
                    <p className="text-2xl font-bold text-gray-900">{inventoryMetrics?.stockLevels?.LOW || 28}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <TrendingUp className="h-8 w-8 text-purple-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">Stock Turnover</p>
                    <p className="text-2xl font-bold text-gray-900">{inventoryMetrics?.overview?.stockTurnoverRate?.toFixed(1) || '4.2'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Stock Level Distribution Chart */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Inventory Status Distribution</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Optimal', value: 320, fill: '#10B981' },
                        { name: 'Low Stock', value: 180, fill: '#F59E0B' },
                        { name: 'Critical', value: 85, fill: '#EF4444' },
                        { name: 'Overstock', value: 280, fill: '#3B82F6' },
                        { name: 'Inactive', value: 115, fill: '#6B7280' }
                      ]}
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      dataKey="value"
                      label={({name, percent}: any) => `${name} ${(percent * 100).toFixed(0)}%`}
                    />
                    <Tooltip formatter={(value: any) => `${value} units`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category and Warehouse Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Material Categories */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Materials by Category</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[
                      { category: 'Raw Material', items: 420, value: 189000 },
                      { category: 'Artwork', items: 185, value: 37000 },
                      { category: 'Packaging Material', items: 375, value: 56250 }
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="category" />
                      <YAxis />
                      <Tooltip formatter={(value: any) => `${value} items`} />
                      <Bar dataKey="items" fill="#8B5CF6" name="Item Count" />
                      <Legend />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* High Value Inventory Movement */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">High Value Inventory Movement</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={getHighValueInventoryMovement()} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="material" type="category" width={150} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(value: any) => `$${value?.toLocaleString()}`} />
                      <Bar dataKey="value" fill="#EC4899" name="Material Value" />
                      <Legend />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Inbound/Outbound Trends */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Stock Movement Trends</h3>
              <p className="text-sm text-gray-500 mb-4">Hover over data points to see detailed inbound/outbound material breakdown</p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={getChartDataByTimeFilter().inventory || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="day" />
                    <YAxis />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #ccc', borderRadius: '4px' }}
                      formatter={(value: any) => `${value} units`}
                      labelFormatter={(label: any) => {
                        const detail = getMaterialDetailsByDay(label);
                        return detail ? `${label} - Inbound: ${detail.inbound} units, Outbound: ${detail.outbound} units` : label;
                      }}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="inbound" stroke="#10B981" strokeWidth={3} name="Inbound" dot={{ r: 5 }} activeDot={{ r: 7 }} />
                    <Line type="monotone" dataKey="outbound" stroke="#EF4444" strokeWidth={3} name="Outbound" dot={{ r: 5 }} activeDot={{ r: 7 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              
              {/* Material Details Modal/Accordion */}
              {selectedDataPoint && (
                <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-semibold text-gray-900 mb-3">{selectedDataPoint.day} - Material Breakdown</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-700 mb-2">Inbound Materials:</p>
                      {selectedDataPoint.inboundMaterials.map((mat: any, idx: number) => (
                        <div key={idx} className="text-xs text-gray-600 mb-1">
                          <span className="font-medium">{mat.name}:</span> {mat.quantity} units (${mat.value.toLocaleString()})
                        </div>
                      ))}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-700 mb-2">Outbound Materials:</p>
                      {selectedDataPoint.outboundMaterials.map((mat: any, idx: number) => (
                        <div key={idx} className="text-xs text-gray-600 mb-1">
                          <span className="font-medium">{mat.name}:</span> {mat.quantity} units (${mat.value.toLocaleString()})
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedDataPoint(null)}
                    className="mt-3 text-sm text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Hide Details
                  </button>
                </div>
              )}
            </div>

            {/* Recent Material Movements Table */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Material Movements</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Material</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Warehouse</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {[
                      { material: 'Aspirin USP', type: 'API', quantity: 500, warehouse: 'WH-001', status: 'Received', date: '2025-10-30' },
                      { material: 'Lactose Monohydrate', type: 'Excipient', quantity: 1200, warehouse: 'WH-002', status: 'In Transit', date: '2025-10-29' },
                      { material: 'HDPE Bottles 60ml', type: 'Packaging', quantity: 5000, warehouse: 'WH-001', status: 'Dispatched', date: '2025-10-28' },
                      { material: 'IPA 99%', type: 'Solvent', quantity: 200, warehouse: 'WH-003', status: 'Received', date: '2025-10-28' },
                      { material: 'pH Buffer Strips', type: 'Reagent', quantity: 50, warehouse: 'WH-002', status: 'Low Stock Alert', date: '2025-10-27' }
                    ].map((item: any, idx: number) => (
                      <tr key={idx}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.material}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.type}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.quantity} units</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.warehouse}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            item.status === 'Received' ? 'bg-green-100 text-green-800' :
                            item.status === 'In Transit' ? 'bg-blue-100 text-blue-800' :
                            item.status === 'Dispatched' ? 'bg-purple-100 text-purple-800' :
                            item.status === 'Low Stock Alert' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'qc' && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <TestTube className="h-8 w-8 text-blue-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">Test Configs</p>
                    <p className="text-2xl font-bold text-gray-900">{qcMetrics?.overview?.totalTestConfigs || 13}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <ClipboardCheck className="h-8 w-8 text-green-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">Total Tests</p>
                    <p className="text-2xl font-bold text-gray-900">{qcMetrics?.overview?.totalAssignments || 39}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <CheckCircle className="h-8 w-8 text-emerald-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">Pass Rate</p>
                    <p className="text-2xl font-bold text-gray-900">{qcMetrics?.overview?.overallPassRate || 100}%</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <Activity className="h-8 w-8 text-orange-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">Active Tests</p>
                    <p className="text-2xl font-bold text-gray-900">{qcMetrics?.overview?.activeTests || 9}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Test Results Distribution */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Test Results Distribution</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Passed', value: 32, fill: '#10B981' },
                          { name: 'Failed', value: 5, fill: '#EF4444' },
                          { name: 'Pending', value: 2, fill: '#F59E0B' }
                        ]}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        dataKey="value"
                        label={({name, percent}: any) => `${name} ${(percent * 100).toFixed(0)}%`}
                      />
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Pass Rate Trends */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Pass Rate Trends</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={getChartDataByTimeFilter().qc || []}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="day" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="rate" stroke="#10B981" strokeWidth={2} dot={{ fill: '#10B981' }} name="Pass Rate %" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Test Parameters Performance */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Test Parameters Performance</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[
                      { parameter: 'Parameter A', performance: 95 },
                      { parameter: 'Parameter B', performance: 88 },
                      { parameter: 'Parameter C', performance: 92 },
                      { parameter: 'Parameter D', performance: 85 }
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="parameter" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="performance" fill="#3B82F6" name="Performance %" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Test Timeline */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Days to Test Completion</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[
                      { testType: 'Dissolution', days: 2.5 },
                      { testType: 'Assay', days: 1.8 },
                      { testType: 'Impurity', days: 3.2 },
                      { testType: 'Microbial', days: 4.1 }
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="testType" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="days" fill="#8B5CF6" name="Days to Complete" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'qa' && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <ShieldCheck className="h-8 w-8 text-blue-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">QA Tasks</p>
                    <p className="text-2xl font-bold text-gray-900">{qaMetrics?.overview?.totalTasks || 10}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <CheckCircle className="h-8 w-8 text-green-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">Batch Releases</p>
                    <p className="text-2xl font-bold text-gray-900">{qaMetrics?.overview?.releasedBatches || 2}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <AlertCircle className="h-8 w-8 text-purple-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">CAPAs</p>
                    <p className="text-2xl font-bold text-gray-900">{qaMetrics?.overview?.totalCapas || 5}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <TrendingUp className="h-8 w-8 text-orange-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">Compliance Score</p>
                    <p className="text-2xl font-bold text-gray-900">98%</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* QA Task Status */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">QA Task Status</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Completed', value: 6, fill: '#10B981' },
                          { name: 'In Progress', value: 2.5, fill: '#3B82F6' },
                          { name: 'Pending', value: 1.5, fill: '#F59E0B' }
                        ]}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        dataKey="value"
                        label={({name, percent}: any) => `${name} ${(percent * 100).toFixed(0)}%`}
                      />
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Batch Release Status */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Batch Release Status</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[
                      { status: 'Released', count: 9, fill: '#10B981' },
                      { status: 'Under Review', count: 6, fill: '#3B82F6' },
                      { status: 'On Hold', count: 5, fill: '#EF4444' }
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="status" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="count" fill="#3B82F6" name="Batch Count" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* CAPA Status */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">CAPA Status Overview</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={[
                        { status: 'Open', count: 15 },
                        { status: 'In Progress', count: 8 },
                        { status: 'Closed', count: 5 }
                      ]}
                      layout="vertical"
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="status" type="category" />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="count" fill="#8B5CF6" name="Count" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* QA Metrics Trends */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">QA Metrics Trends</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={getChartDataByTimeFilter().qa || []}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="day" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="quality" stroke="#10B981" strokeWidth={2} dot={{ fill: '#10B981' }} name="Quality Score" />
                      <Line type="monotone" dataKey="tasks" stroke="#3B82F6" strokeWidth={2} dot={{ fill: '#3B82F6' }} name="Task Completion %" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'production' && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <Factory className="h-8 w-8 text-blue-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">Total Orders</p>
                    <p className="text-2xl font-bold text-gray-900">{productionMetrics?.overview?.totalOrders || 3}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <CheckCircle className="h-8 w-8 text-green-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">Completed</p>
                    <p className="text-2xl font-bold text-gray-900">{productionMetrics?.overview?.completedOrders || 1}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <TrendingUp className="h-8 w-8 text-purple-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">Efficiency</p>
                    <p className="text-2xl font-bold text-gray-900">{productionMetrics?.overview?.productionEfficiency || 99}%</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                <div className="flex items-center">
                  <Calendar className="h-8 w-8 text-orange-500" />
                  <div className="ml-3">
                    <p className="text-sm text-gray-500">On-Time Delivery</p>
                    <p className="text-2xl font-bold text-gray-900">{productionMetrics?.overview?.onTimeDelivery || 0}%</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Monthly Progress Chart */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Progress</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={getChartDataByTimeFilter().production || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="day" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="orders" stroke="#3B82F6" strokeWidth={2} dot={{ fill: '#3B82F6' }} name="Orders" />
                    <Line type="monotone" dataKey="quality" stroke="#10B981" strokeWidth={2} dot={{ fill: '#10B981' }} name="Quality Score" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Production Process Flow */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Production Process Flow</h3>
              <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
                {(productionMetrics as any).processFlow?.map((stage: any, index: number) => (
                  <div key={stage.stage} className="text-center">
                    <div className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center mb-2 ${
                      index === 0 ? 'bg-blue-100 text-blue-600' :
                      index === 1 ? 'bg-green-100 text-green-600' :
                      index === 2 ? 'bg-purple-100 text-purple-600' :
                      index === 3 ? 'bg-orange-100 text-orange-600' :
                      index === 4 ? 'bg-pink-100 text-pink-600' :
                      index === 5 ? 'bg-indigo-100 text-indigo-600' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      <span className="text-sm font-bold">{index + 1}</span>
                    </div>
                    <h4 className="text-sm font-medium text-gray-900">{stage.stage}</h4>
                    <p className="text-xs text-gray-500 mt-1">{stage.avgDuration}</p>
                    <div className="mt-2">
                      <div className={`w-full h-2 rounded-full ${
                        (productionMetrics as any).stageCompletionRates?.[stage.stage.toLowerCase().replace(' ', '')] > 80 ? 'bg-green-200' :
                        (productionMetrics as any).stageCompletionRates?.[stage.stage.toLowerCase().replace(' ', '')] > 50 ? 'bg-yellow-200' :
                        'bg-red-200'
                      }`}>
                        <div 
                          className={`h-2 rounded-full ${
                            (productionMetrics as any).stageCompletionRates?.[stage.stage.toLowerCase().replace(' ', '')] > 80 ? 'bg-green-500' :
                            (productionMetrics as any).stageCompletionRates?.[stage.stage.toLowerCase().replace(' ', '')] > 50 ? 'bg-yellow-500' :
                            'bg-red-500'
                          }`}
                          style={{ width: `${(productionMetrics as any).stageCompletionRates?.[stage.stage.toLowerCase().replace(' ', '')] || 0}%` }}
                        ></div>
                      </div>
                      <span className="text-xs text-gray-500">
                        {(productionMetrics as any).stageCompletionRates?.[stage.stage.toLowerCase().replace(' ', '')] || 0}%
                      </span>
                    </div>
                  </div>
                )) || [
                  { stage: 'Raw Material Test', avgDuration: '2-3 days' },
                  { stage: 'QA Checks', avgDuration: '1-2 days' },
                  { stage: 'QC Checks', avgDuration: '2-4 days' },
                  { stage: 'Artwork', avgDuration: '1-2 days' },
                  { stage: 'COA Generation', avgDuration: '1 day' },
                  { stage: 'Terminal Test', avgDuration: '1-2 days' },
                  { stage: 'Delivery', avgDuration: '1 day' }
                ].map((stage, index) => (
                  <div key={stage.stage} className="text-center">
                    <div className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center mb-2 ${
                      index === 0 ? 'bg-blue-100 text-blue-600' :
                      index === 1 ? 'bg-green-100 text-green-600' :
                      index === 2 ? 'bg-purple-100 text-purple-600' :
                      index === 3 ? 'bg-orange-100 text-orange-600' :
                      index === 4 ? 'bg-pink-100 text-pink-600' :
                      index === 5 ? 'bg-indigo-100 text-indigo-600' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      <span className="text-sm font-bold">{index + 1}</span>
                    </div>
                    <h4 className="text-sm font-medium text-gray-900">{stage.stage}</h4>
                    <p className="text-xs text-gray-500 mt-1">{stage.avgDuration}</p>
                    <div className="mt-2">
                      <div className="w-full h-2 rounded-full bg-green-200">
                        <div 
                          className="h-2 rounded-full bg-green-500"
                          style={{ width: `${75 + index * 5}%` }}
                        ></div>
                      </div>
                      <span className="text-xs text-gray-500">{75 + index * 5}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Production Orders Tracking */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Active Production Orders</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order #</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Current Stage</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Progress</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {((productionMetrics as any).orders || [
                      {
                        order_number: 'PO-2025-001',
                        product_name: 'Cefixime & Ofloxacin Tablets',
                        customer_name: 'Metro Hospital',
                        currentStage: 'Completed',
                        overallProgress: 100,
                        daysToCompletion: -1,
                        priority: 'HIGH'
                      },
                      {
                        order_number: 'PO-2025-002',
                        product_name: 'Levocad-M Tablets',
                        customer_name: 'City Pharmacy Chain',
                        currentStage: 'QC Checks',
                        overallProgress: 43,
                        daysToCompletion: 5,
                        priority: 'MEDIUM'
                      },
                      {
                        order_number: 'PO-2025-003',
                        product_name: 'Antibiotic Capsules',
                        customer_name: 'Regional Medical Center',
                        currentStage: 'Raw Material Test',
                        overallProgress: 14,
                        daysToCompletion: 10,
                        priority: 'LOW'
                      }
                    ]).map((order: any) => (
                      <tr key={order.order_number}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {order.order_number}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {order.product_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {order.customer_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            order.currentStage === 'Completed' ? 'bg-green-100 text-green-800' :
                            order.currentStage === 'Delivery' ? 'bg-blue-100 text-blue-800' :
                            order.currentStage === 'Terminal Test' ? 'bg-purple-100 text-purple-800' :
                            order.currentStage === 'COA Generation' ? 'bg-pink-100 text-pink-800' :
                            order.currentStage === 'Artwork' ? 'bg-orange-100 text-orange-800' :
                            order.currentStage === 'QC Checks' ? 'bg-indigo-100 text-indigo-800' :
                            order.currentStage === 'QA Checks' ? 'bg-cyan-100 text-cyan-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {order.currentStage}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-16 bg-gray-200 rounded-full h-2 mr-3">
                              <div 
                                className="bg-blue-600 h-2 rounded-full" 
                                style={{ width: `${order.overallProgress}%` }}
                              ></div>
                            </div>
                            <span className="text-sm text-gray-500">{order.overallProgress}%</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {order.daysToCompletion > 0 ? `${order.daysToCompletion} days` : 
                           order.daysToCompletion === 0 ? 'Today' : 
                           `${Math.abs(order.daysToCompletion)} days overdue`}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            order.priority === 'HIGH' ? 'bg-red-100 text-red-800' :
                            order.priority === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {order.priority}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>


          </div>
        )}


      </div>
    </div>
  );
};

export default WorkingDashboard;