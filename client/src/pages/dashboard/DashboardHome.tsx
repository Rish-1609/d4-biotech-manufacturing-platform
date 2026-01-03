import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Package, 
  Users, 
  BarChart3, 
  Clock, 
  TestTube,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  FileText,
  Building,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  Calendar,
  DollarSign,
  Award
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Area,
  AreaChart
} from 'recharts';
import api from '../../services/api';

interface DashboardMetrics {
  suppliers: { count: number; change: string; changeType: 'positive' | 'negative' };
  orders: { count: number; change: string; changeType: 'positive' | 'negative' };
  qualityScore: { score: number; change: string; changeType: 'positive' | 'negative' };
  stockItems: { count: number; change: string; changeType: 'positive' | 'negative' };
  sops: { count: number; change: string; changeType: 'positive' | 'negative' };
}

interface QualityOverview {
  approved: { count: number; percentage: number };
  pending: { count: number; percentage: number };
  failed: { count: number; percentage: number };
  underTesting: { count: number; percentage: number };
  qualityScore: { score: number; rating: string };
}

interface DailyMetrics {
  productionBatches: number;
  averageCycleTime: string;
  materialsTestedToday: number;
  stockMovementsToday: number;
}

interface StatusItem {
  id: string;
  description: string;
  status: string;
  statusColor: string;
}

// New interfaces for enhanced dashboard
interface HRMetrics {
  overview: {
    totalEmployees: number;
    activeEmployees: number;
    totalAttendanceRecords: number;
    totalPayrollRecords: number;
    totalPayrollAmount: number;
    averageRating: number;
  };
  attendance: {
    byDepartment: any;
    byStatus: any;
    dailyTrends: Array<{
      date: string;
      present: number;
      absent: number;
      late: number;
    }>;
  };
  payroll: {
    byGrade: any;
    monthlyTrends: Array<{
      month: string;
      amount: number;
      employees: number;
    }>;
  };
}

interface TrainingMetrics {
  overview: {
    totalPrograms: number;
    activePrograms: number;
    totalSessions: number;
    totalEnrollments: number;
    completedEnrollments: number;
    certificatesIssued: number;
    averageCompletionRate: number;
  };
  charts: {
    programsByCategory: any;
    sessionsByStatus: any;
    enrollmentsByStatus: any;
    sessionTrends: Array<{
      month: string;
      scheduled: number;
      completed: number;
      inProgress: number;
    }>;
    completionByProgram: any;
    certificatesByProgram: any;
  };
  topPerformers: Array<{
    name: string;
    department: string;
    totalEnrollments: number;
    completedTrainings: number;
    certificates: number;
    averageScore: number;
  }>;
}

interface QualityMetrics {
  overview: {
    totalTestConfigs: number;
    totalAssignments: number;
    completedTests: number;
    passedTests: number;
    failedTests: number;
    overallPassRate: number;
  };
  charts: {
    testsByCategory: any;
    testsByPriority: any;
    assignmentsByStatus: any;
    assignmentsByMaterial: any;
    qcStatusDistribution: any;
    passFailByCategory: any;
    testTrends: Array<{
      date: string;
      pass: number;
      fail: number;
      total: number;
    }>;
  };
  insights: string[];
}

const DashboardHome: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [timespan, setTimespan] = useState('7d');
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [qualityOverview, setQualityOverview] = useState<QualityOverview | null>(null);
  const [dailyMetrics, setDailyMetrics] = useState<DailyMetrics | null>(null);
  const [orderStatus, setOrderStatus] = useState<StatusItem[]>([]);
  const [batchStatus, setBatchStatus] = useState<StatusItem[]>([]);
  
  // New state for enhanced dashboard data
  const [hrMetrics, setHrMetrics] = useState<HRMetrics | null>(null);
  const [trainingMetrics, setTrainingMetrics] = useState<TrainingMetrics | null>(null);
  const [qualityMetrics, setQualityMetrics] = useState<QualityMetrics | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  
  // Filter states
  const [dateRange, setDateRange] = useState('30');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [autoRefresh, setAutoRefresh] = useState(false);

  const timespanOptions = [
    { value: '7d', label: '7 Days' },
    { value: '30d', label: '30 Days' },
    { value: '90d', label: '90 Days' }
  ];

  useEffect(() => {
    loadDashboardData();
  }, [timespan, dateRange, selectedDepartment]);

  // Auto-refresh functionality
  useEffect(() => {
    let interval: number;
    
    if (autoRefresh) {
      interval = setInterval(() => {
        loadDashboardData();
      }, 30000); // Refresh every 30 seconds
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [autoRefresh, timespan, dateRange, selectedDepartment]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // Build query parameters based on filters
      const params = new URLSearchParams({
        timespan,
        period: dateRange,
        ...(selectedDepartment !== 'all' && { department: selectedDepartment })
      });

      // Load multiple data sources in parallel with new endpoints
      const [
        metricsRes, 
        qualityRes,
        hrRes,
        trainingRes,
        qualityDetailsRes
      ] = await Promise.all([
        api.get(`/analytics/dashboard-metrics?${params.toString()}`),
        api.get('/quality-metrics/overview'),
        api.get(`/analytics/hr-overview?${params.toString()}`),
        api.get('/analytics/training-overview'),
        api.get('/analytics/quality-overview')
      ]);

      if (metricsRes.data.success) {
        setMetrics(metricsRes.data.data.metrics);
        setDailyMetrics(metricsRes.data.data.dailyMetrics);
        setOrderStatus(metricsRes.data.data.orderStatus || []);
        setBatchStatus(metricsRes.data.data.batchStatus || []);
      }

      if (qualityRes.data.success) {
        setQualityOverview(qualityRes.data.data.overview);
      }

      if (hrRes.data.success) {
        setHrMetrics(hrRes.data.data);
      }

      if (trainingRes.data.success) {
        setTrainingMetrics(trainingRes.data.data);
      }

      if (qualityDetailsRes.data.success) {
        setQualityMetrics(qualityDetailsRes.data.data);
      }

    } catch (error) {
      console.error('Error loading dashboard data:', error);
      // Set fallback data
      setMetrics({
        suppliers: { count: 24, change: '+12%', changeType: 'positive' },
        orders: { count: 156, change: '+8%', changeType: 'positive' },
        qualityScore: { score: 94.2, change: '+2.1%', changeType: 'positive' },
        stockItems: { count: 3803, change: '+5%', changeType: 'positive' },
        sops: { count: 6, change: 'stable', changeType: 'positive' }
      });
      setQualityOverview({
        approved: { count: 142, percentage: 78 },
        pending: { count: 28, percentage: 15 },
        failed: { count: 8, percentage: 4 },
        underTesting: { count: 5, percentage: 3 },
        qualityScore: { score: 94.2, rating: 'Excellent' }
      });
    } finally {
      setLoading(false);
    }
  };

  const getDashboardStats = () => {
    if (!metrics || !qualityOverview) return [];
    
    const baseStats = [
      {
        id: 1,
        name: 'Total Suppliers',
        value: metrics.suppliers.count.toString(),
        change: metrics.suppliers.change,
        changeType: metrics.suppliers.changeType,
        icon: Users,
        color: 'text-blue-600',
        bgColor: 'bg-blue-100',
      },
      {
        id: 2,
        name: 'Active Orders',
        value: metrics.orders.count.toString(),
        change: metrics.orders.change,
        changeType: metrics.orders.changeType,
        icon: Package,
        color: 'text-green-600',
        bgColor: 'bg-green-100',
      },
      {
        id: 3,
        name: 'Quality Score',
        value: `${qualityOverview.qualityScore.score}%`,
        change: metrics.qualityScore.change,
        changeType: metrics.qualityScore.changeType,
        icon: BarChart3,
        color: 'text-purple-600',
        bgColor: 'bg-purple-100',
      },
      {
        id: 4,
        name: 'Stock Items',
        value: metrics.stockItems.count.toLocaleString(),
        change: metrics.stockItems.change,
        changeType: metrics.stockItems.changeType,
        icon: Building,
        color: 'text-orange-600',
        bgColor: 'bg-orange-100',
      },
      {
        id: 5,
        name: 'Active SOPs',
        value: metrics.sops.count.toString(),
        change: metrics.sops.change,
        changeType: metrics.sops.changeType,
        icon: FileText,
        color: 'text-indigo-600',
        bgColor: 'bg-indigo-100',
      }
    ];

    // Add HR metrics if available
    if (hrMetrics) {
      baseStats.push(
        {
          id: 6,
          name: 'Total Employees',
          value: hrMetrics.overview.totalEmployees.toString(),
          change: '+2.1%',
          changeType: 'positive' as const,
          icon: Users,
          color: 'text-cyan-600',
          bgColor: 'bg-cyan-100',
        },
        {
          id: 7,
          name: 'Payroll Amount',
          value: `$${(hrMetrics.overview.totalPayrollAmount / 1000).toFixed(0)}K`,
          change: '+5.2%',
          changeType: 'positive' as const,
          icon: DollarSign,
          color: 'text-emerald-600',
          bgColor: 'bg-emerald-100',
        }
      );
    }

    // Add training metrics if available
    if (trainingMetrics) {
      baseStats.push(
        {
          id: 8,
          name: 'Training Programs',
          value: trainingMetrics.overview.totalPrograms.toString(),
          change: `${trainingMetrics.overview.averageCompletionRate}% completion`,
          changeType: 'positive' as const,
          icon: Award,
          color: 'text-violet-600',
          bgColor: 'bg-violet-100',
        }
      );
    }

    // Add quality testing metrics if available
    if (qualityMetrics) {
      baseStats.push(
        {
          id: 9,
          name: 'Test Configurations',
          value: qualityMetrics.overview.totalTestConfigs.toString(),
          change: `${qualityMetrics.overview.overallPassRate}% pass rate`,
          changeType: 'positive' as const,
          icon: TestTube,
          color: 'text-rose-600',
          bgColor: 'bg-rose-100',
        }
      );
    }

    return baseStats;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        <span className="ml-2 text-gray-600">Loading dashboard...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Time Span Selector */}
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
            <label className="block text-sm font-medium text-white mb-2">Time Period</label>
            <select
              value={timespan}
              onChange={(e) => setTimespan(e.target.value)}
              className="bg-white/90 text-gray-900 rounded px-3 py-2 text-sm font-medium min-w-[120px]"
            >
              {timespanOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        {user?.role === 'guest' && (
          <div className="mt-4 bg-white/20 backdrop-blur-sm rounded-lg p-3">
            <p className="text-sm">
              🎯 You're in <strong>Guest Mode</strong>. Some features may be limited.
            </p>
          </div>
        )}
      </div>

      {/* Enhanced Filter Controls */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-1">
            <BarChart3 className="h-5 w-5 text-gray-500" />
            <span className="text-sm font-medium text-gray-700">Dashboard Filters</span>
          </div>
          
          <div className="flex flex-wrap items-center gap-4">
            {/* Auto Refresh Toggle */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  autoRefresh ? 'bg-blue-600' : 'bg-gray-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    autoRefresh ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
              <span className="text-sm text-gray-700">Auto Refresh</span>
            </div>

            {/* Date Range Filter */}
            <div className="flex items-center space-x-2">
              <label className="text-sm text-gray-700">Period:</label>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="7">7 Days</option>
                <option value="14">14 Days</option>
                <option value="30">30 Days</option>
                <option value="90">90 Days</option>
              </select>
            </div>

            {/* Department Filter */}
            <div className="flex items-center space-x-2">
              <label className="text-sm text-gray-700">Department:</label>
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Departments</option>
                <option value="Production">Production</option>
                <option value="Quality Control">Quality Control</option>
                <option value="Quality Assurance">Quality Assurance</option>
                <option value="Research & Development">Research & Development</option>
                <option value="Packaging">Packaging</option>
                <option value="Warehouse">Warehouse</option>
                <option value="Human Resources">Human Resources</option>
                <option value="IT">IT</option>
              </select>
            </div>

            {/* Refresh Button */}
            <button
              onClick={loadDashboardData}
              disabled={loading}
              className="flex items-center space-x-1 px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 text-sm"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                <Activity className="h-4 w-4" />
              )}
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {getDashboardStats().map((stat) => (
          <div
            key={stat.id}
            className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-full ${stat.bgColor}`}>
                <stat.icon className={`h-6 w-6 ${stat.color}`} />
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">{stat.name}</p>
              <div className="flex items-center justify-between">
                <span className={`text-sm font-medium flex items-center ${
                  stat.changeType === 'positive' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {stat.changeType === 'positive' ? (
                    <ArrowUpRight className="h-3 w-3 mr-1" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3 mr-1" />
                  )}
                  {stat.change}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Daily Metrics */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Daily Metrics</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-blue-700">
                  {new Date().toLocaleDateString()}
                </div>
                <div className="text-sm text-blue-700 font-medium">Today's Production</div>
                <div className="text-xs text-blue-600">{dailyMetrics?.productionBatches || 12} batches in progress</div>
              </div>
              <Activity className="h-8 w-8 text-blue-500" />
            </div>
          </div>

          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-green-700">
                  {dailyMetrics?.averageCycleTime || '8.2h'}
                </div>
                <div className="text-sm text-green-700 font-medium">Avg Cycle Time</div>
                <div className="text-xs text-green-600">-0.5h from yesterday</div>
              </div>
              <Clock className="h-8 w-8 text-green-500" />
            </div>
          </div>

          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-purple-700">
                  {dailyMetrics?.materialsTestedToday || 247}
                </div>
                <div className="text-sm text-purple-700 font-medium">Materials Tested</div>
                <div className="text-xs text-purple-600">Today's tests</div>
              </div>
              <TestTube className="h-8 w-8 text-purple-500" />
            </div>
          </div>

          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-orange-700">
                  {dailyMetrics?.stockMovementsToday || 18}
                </div>
                <div className="text-sm text-orange-700 font-medium">Stock Movements</div>
                <div className="text-xs text-orange-600">Today's transactions</div>
              </div>
              <Package className="h-8 w-8 text-orange-500" />
            </div>
          </div>
        </div>
      </div>

      {/* Orders and Batch Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Order Status */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Order Status</h2>
          <div className="space-y-3">
            {orderStatus.length > 0 ? orderStatus.map((order) => (
              <div key={order.id} className={`flex items-center justify-between p-3 bg-${order.statusColor}-50 rounded-lg`}>
                <div>
                  <p className={`font-medium text-${order.statusColor}-800`}>{order.id}</p>
                  <p className={`text-sm text-${order.statusColor}-600`}>{order.description}</p>
                </div>
                <span className={`px-3 py-1 bg-${order.statusColor}-100 text-${order.statusColor}-800 text-xs font-medium rounded-full`}>
                  {order.status}
                </span>
              </div>
            )) : (
              <>
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                  <div>
                    <p className="font-medium text-green-800">PO-2025-156</p>
                    <p className="text-sm text-green-600">API Raw Materials</p>
                  </div>
                  <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">
                    Delivered
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                  <div>
                    <p className="font-medium text-blue-800">PO-2025-157</p>
                    <p className="text-sm text-blue-600">Packaging Materials</p>
                  </div>
                  <span className="px-3 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
                    In Transit
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                  <div>
                    <p className="font-medium text-yellow-800">PO-2025-158</p>
                    <p className="text-sm text-yellow-600">Laboratory Reagents</p>
                  </div>
                  <span className="px-3 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full">
                    Processing
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-800">PO-2025-159</p>
                    <p className="text-sm text-gray-600">Maintenance Supplies</p>
                  </div>
                  <span className="px-3 py-1 bg-gray-100 text-gray-800 text-xs font-medium rounded-full">
                    Pending
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Batch Status */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Batch Status</h2>
          <div className="space-y-3">
            {batchStatus.length > 0 ? batchStatus.map((batch) => (
              <div key={batch.id} className={`flex items-center justify-between p-3 bg-${batch.statusColor}-50 rounded-lg`}>
                <div>
                  <p className={`font-medium text-${batch.statusColor}-800`}>{batch.id}</p>
                  <p className={`text-sm text-${batch.statusColor}-600`}>{batch.description}</p>
                </div>
                <span className={`px-3 py-1 bg-${batch.statusColor}-100 text-${batch.statusColor}-800 text-xs font-medium rounded-full`}>
                  {batch.status}
                </span>
              </div>
            )) : (
              <>
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                  <div>
                    <p className="font-medium text-green-800">BATCH-2025-094</p>
                    <p className="text-sm text-green-600">Pharmaceutical Tablet</p>
                  </div>
                  <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">
                    Released
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                  <div>
                    <p className="font-medium text-purple-800">BATCH-2025-095</p>
                    <p className="text-sm text-purple-600">API Intermediate</p>
                  </div>
                  <span className="px-3 py-1 bg-purple-100 text-purple-800 text-xs font-medium rounded-full">
                    Testing
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                  <div>
                    <p className="font-medium text-blue-800">BATCH-2025-096</p>
                    <p className="text-sm text-blue-600">Capsule Formulation</p>
                  </div>
                  <span className="px-3 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
                    Production
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                  <div>
                    <p className="font-medium text-yellow-800">BATCH-2025-097</p>
                    <p className="text-sm text-yellow-600">Raw Material Blend</p>
                  </div>
                  <span className="px-3 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full">
                    QC Review
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Quality Control and Quality Assurance Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quality Control Metrics */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Quality Control Metrics</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <div className="text-lg font-bold text-green-700">
                  {qualityOverview?.approved.count || 0}
                </div>
                <div className="text-sm text-green-700 font-medium">Tests Passed</div>
                <div className="text-xs text-green-600">{qualityOverview?.approved.percentage || 0}% pass rate</div>
              </div>
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <div className="text-lg font-bold text-red-700">
                  {qualityOverview?.failed.count || 0}
                </div>
                <div className="text-sm text-red-700 font-medium">Tests Failed</div>
                <div className="text-xs text-red-600">{qualityOverview?.failed.percentage || 0}% failure rate</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <div className="text-lg font-bold text-yellow-700">
                  {qualityOverview?.pending.count || 0}
                </div>
                <div className="text-sm text-yellow-700 font-medium">Pending Tests</div>
                <div className="text-xs text-yellow-600">Awaiting results</div>
              </div>
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                <div className="text-lg font-bold text-purple-700">
                  {qualityOverview?.underTesting.count || 0}
                </div>
                <div className="text-sm text-purple-700 font-medium">In Progress</div>
                <div className="text-xs text-purple-600">Currently testing</div>
              </div>
            </div>
          </div>
        </div>

        {/* Quality Assurance Metrics */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Quality Assurance Metrics</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <div className="text-lg font-bold text-blue-700">
                  {metrics?.sops.count || 6}
                </div>
                <div className="text-sm text-blue-700 font-medium">Active SOPs</div>
                <div className="text-xs text-blue-600">Standard procedures</div>
              </div>
              <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3">
                <div className="text-lg font-bold text-indigo-700">
                  3
                </div>
                <div className="text-sm text-indigo-700 font-medium">Audits Scheduled</div>
                <div className="text-xs text-indigo-600">This month</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                <div className="text-lg font-bold text-emerald-700">
                  98.5%
                </div>
                <div className="text-sm text-emerald-700 font-medium">Compliance Rate</div>
                <div className="text-xs text-emerald-600">Last 30 days</div>
              </div>
              <div className="bg-teal-50 border border-teal-200 rounded-lg p-3">
                <div className="text-lg font-bold text-teal-700">
                  2
                </div>
                <div className="text-sm text-teal-700 font-medium">CAPA Open</div>
                <div className="text-xs text-teal-600">Corrective actions</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Analytics Tabs */}
      <div className="mt-8">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'overview', name: 'Overview', icon: BarChart3 },
              { id: 'hr', name: 'HR Analytics', icon: Users },
              { id: 'training', name: 'Training', icon: Award },
              { id: 'quality', name: 'Quality Analytics', icon: TestTube }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                } whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2`}
              >
                <tab.icon className="h-4 w-4" />
                <span>{tab.name}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="mt-6">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Inventory Trends */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Inventory Trends</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={[
                      { month: 'Jan', inventory: 3200, stockOuts: 5 },
                      { month: 'Feb', inventory: 3450, stockOuts: 3 },
                      { month: 'Mar', inventory: 3180, stockOuts: 7 },
                      { month: 'Apr', inventory: 3600, stockOuts: 2 },
                      { month: 'May', inventory: 3803, stockOuts: 1 }
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="inventory" stroke="#3B82F6" strokeWidth={2} />
                      <Line type="monotone" dataKey="stockOuts" stroke="#EF4444" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Order Status Distribution */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Status Distribution</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Delivered', value: 45, fill: '#10B981' },
                          { name: 'In Transit', value: 30, fill: '#3B82F6' },
                          { name: 'Processing', value: 20, fill: '#F59E0B' },
                          { name: 'Pending', value: 5, fill: '#EF4444' }
                        ]}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        dataKey="value"
                        label
                      />
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'hr' && hrMetrics && (
            <div className="space-y-6">
              {/* HR Overview Stats */}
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
                    <DollarSign className="h-8 w-8 text-green-500" />
                    <div className="ml-3">
                      <p className="text-sm text-gray-500">Payroll Amount</p>
                      <p className="text-2xl font-bold text-gray-900">${(hrMetrics.overview.totalPayrollAmount / 1000).toFixed(0)}K</p>
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <div className="flex items-center">
                    <Calendar className="h-8 w-8 text-purple-500" />
                    <div className="ml-3">
                      <p className="text-sm text-gray-500">Attendance Records</p>
                      <p className="text-2xl font-bold text-gray-900">{hrMetrics.overview.totalAttendanceRecords}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <div className="flex items-center">
                    <Award className="h-8 w-8 text-orange-500" />
                    <div className="ml-3">
                      <p className="text-sm text-gray-500">Avg Rating</p>
                      <p className="text-2xl font-bold text-gray-900">{hrMetrics.overview.averageRating.toFixed(1)}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Attendance Trends Chart */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Attendance Trends</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={hrMetrics.attendance.dailyTrends.slice(-14)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Area type="monotone" dataKey="present" stackId="1" stroke="#10B981" fill="#10B981" />
                      <Area type="monotone" dataKey="late" stackId="1" stroke="#F59E0B" fill="#F59E0B" />
                      <Area type="monotone" dataKey="absent" stackId="1" stroke="#EF4444" fill="#EF4444" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'training' && trainingMetrics && (
            <div className="space-y-6">
              {/* Training Overview Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <div className="flex items-center">
                    <Award className="h-8 w-8 text-blue-500" />
                    <div className="ml-3">
                      <p className="text-sm text-gray-500">Total Programs</p>
                      <p className="text-2xl font-bold text-gray-900">{trainingMetrics.overview.totalPrograms}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <div className="flex items-center">
                    <Users className="h-8 w-8 text-green-500" />
                    <div className="ml-3">
                      <p className="text-sm text-gray-500">Enrollments</p>
                      <p className="text-2xl font-bold text-gray-900">{trainingMetrics.overview.totalEnrollments}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <div className="flex items-center">
                    <CheckCircle className="h-8 w-8 text-purple-500" />
                    <div className="ml-3">
                      <p className="text-sm text-gray-500">Completed</p>
                      <p className="text-2xl font-bold text-gray-900">{trainingMetrics.overview.completedEnrollments}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <div className="flex items-center">
                    <FileText className="h-8 w-8 text-orange-500" />
                    <div className="ml-3">
                      <p className="text-sm text-gray-500">Certificates</p>
                      <p className="text-2xl font-bold text-gray-900">{trainingMetrics.overview.certificatesIssued}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Training Session Trends */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Training Session Trends</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={trainingMetrics.charts.sessionTrends}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="scheduled" fill="#3B82F6" />
                      <Bar dataKey="completed" fill="#10B981" />
                      <Bar dataKey="inProgress" fill="#F59E0B" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'quality' && qualityMetrics && (
            <div className="space-y-6">
              {/* Quality Overview Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <div className="flex items-center">
                    <TestTube className="h-8 w-8 text-blue-500" />
                    <div className="ml-3">
                      <p className="text-sm text-gray-500">Test Configs</p>
                      <p className="text-2xl font-bold text-gray-900">{qualityMetrics.overview.totalTestConfigs}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <div className="flex items-center">
                    <CheckCircle className="h-8 w-8 text-green-500" />
                    <div className="ml-3">
                      <p className="text-sm text-gray-500">Tests Passed</p>
                      <p className="text-2xl font-bold text-gray-900">{qualityMetrics.overview.passedTests}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <div className="flex items-center">
                    <AlertCircle className="h-8 w-8 text-red-500" />
                    <div className="ml-3">
                      <p className="text-sm text-gray-500">Tests Failed</p>
                      <p className="text-2xl font-bold text-gray-900">{qualityMetrics.overview.failedTests}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <div className="flex items-center">
                    <TrendingUp className="h-8 w-8 text-purple-500" />
                    <div className="ml-3">
                      <p className="text-sm text-gray-500">Pass Rate</p>
                      <p className="text-2xl font-bold text-gray-900">{qualityMetrics.overview.overallPassRate}%</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quality Test Trends */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Quality Test Trends</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={qualityMetrics.charts.testTrends.slice(-14)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="pass" stroke="#10B981" strokeWidth={2} />
                      <Line type="monotone" dataKey="fail" stroke="#EF4444" strokeWidth={2} />
                      <Line type="monotone" dataKey="total" stroke="#3B82F6" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardHome;