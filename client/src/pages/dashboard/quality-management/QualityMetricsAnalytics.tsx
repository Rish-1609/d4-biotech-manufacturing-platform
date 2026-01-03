import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  TestTube,
  FileText,
  Activity
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import api from '../../../services/api';

interface QualityOverview {
  approved: { count: number; percentage: number };
  readyForQC: { count: number; percentage: number };
  failed: { count: number; percentage: number };
  underTesting: { count: number; percentage: number };
  qualityScore: { score: number; rating: string };
}

interface TrendData {
  day: string;
  date: string;
  qualityScore: number;
  passRate: number;
}

interface TestPerformance {
  category: string;
  passRate: number;
  total: number;
  passed: number;
  failed: number;
}

interface MaterialDistribution {
  distribution: Array<{ status: string; count: number; percentage: number }>;
  summary: {
    passRate: number;
    failureRate: number;
    processingEfficiency: number;
    pendingWorkload: number;
  };
  legend: Array<{ status: string; count: number; color: string }>;
}

const QualityMetricsAnalytics: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<QualityOverview | null>(null);
  const [trends, setTrends] = useState<TrendData[]>([]);
  const [testPerformance, setTestPerformance] = useState<TestPerformance[]>([]);
  const [materialTypes, setMaterialTypes] = useState<any[]>([]);
  const [materialDistribution, setMaterialDistribution] = useState<MaterialDistribution | null>(null);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'test-performance', label: 'Test Performance', icon: TestTube },
    { id: 'material-types', label: 'Material Types', icon: FileText },
    { id: 'trends', label: 'Trends', icon: TrendingUp }
  ];

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'overview') {
        const [overviewRes, distributionRes] = await Promise.all([
          api.get('/quality-metrics/overview'),
          api.get('/quality-metrics/material-distribution')
        ]);
        
        if (overviewRes.data.success) {
          setOverview(overviewRes.data.data.overview);
          setTrends(overviewRes.data.data.trends);
        }
        
        if (distributionRes.data.success) {
          setMaterialDistribution(distributionRes.data.data);
        }
      } else if (activeTab === 'test-performance') {
        const res = await api.get('/quality-metrics/test-performance');
        if (res.data.success) {
          setTestPerformance(res.data.data);
        }
      } else if (activeTab === 'material-types') {
        const res = await api.get('/quality-metrics/material-types');
        if (res.data.success) {
          setMaterialTypes(res.data.data);
        }
      } else if (activeTab === 'trends') {
        // Fetch only the trends data (overview endpoint returns trends)
        try {
          const res = await api.get('/quality-metrics/overview');
          if (res.data.success) {
            setTrends(res.data.data.trends || []);
            // keep an optional small summary available
            setOverview(res.data.data.overview || null);
          }
        } catch (e) {
          console.error('Failed to load trends:', e);
        }
      }
    } catch (error) {
      console.error('Error loading quality metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-green-700">
                {overview?.approved.count || 0}
              </div>
              <div className="text-sm text-green-700 font-medium">Approved</div>
              <div className="text-xs text-green-600">{overview?.approved.percentage || 0}% of total</div>
            </div>
            <CheckCircle className="h-8 w-8 text-green-500" />
          </div>
          <div className="mt-2 bg-green-200 rounded-full h-2">
            <div 
              className="bg-green-600 h-2 rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${overview?.approved.percentage || 0}%` }}
            />
          </div>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-yellow-700">
                {overview?.readyForQC.count || 0}
              </div>
              <div className="text-sm text-yellow-700 font-medium">Ready for QC</div>
              <div className="text-xs text-yellow-600">{overview?.readyForQC.percentage || 0}% of total</div>
            </div>
            <Clock className="h-8 w-8 text-yellow-500" />
          </div>
          <div className="mt-2 bg-yellow-200 rounded-full h-2">
            <div 
              className="bg-yellow-600 h-2 rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${overview?.readyForQC.percentage || 0}%` }}
            />
          </div>
        </div>

        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-red-700">
                {overview?.failed.count || 0}
              </div>
              <div className="text-sm text-red-700 font-medium">Failed/Action Required</div>
              <div className="text-xs text-red-600">{overview?.failed.percentage || 0}% of total</div>
            </div>
            <AlertTriangle className="h-8 w-8 text-red-500" />
          </div>
          <div className="mt-2 bg-red-200 rounded-full h-2">
            <div 
              className="bg-red-600 h-2 rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${overview?.failed.percentage || 0}%` }}
            />
          </div>
        </div>

        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-purple-700">
                {overview?.underTesting.count || 0}
              </div>
              <div className="text-sm text-purple-700 font-medium">Under Testing</div>
              <div className="text-xs text-purple-600">{overview?.underTesting.percentage || 0}% of total</div>
            </div>
            <TestTube className="h-8 w-8 text-purple-500" />
          </div>
          <div className="mt-2 bg-purple-200 rounded-full h-2">
            <div 
              className="bg-purple-600 h-2 rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${overview?.underTesting.percentage || 0}%` }}
            />
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold text-blue-700">
                {overview?.qualityScore.score || 0}%
              </div>
              <div className="text-sm text-blue-700 font-medium">Quality Score</div>
              <div className="text-xs text-blue-600">↗ {overview?.qualityScore.rating || 'N/A'}</div>
            </div>
            <BarChart3 className="h-8 w-8 text-blue-500" />
          </div>
          <div className="mt-2 bg-blue-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${overview?.qualityScore.score || 0}%` }}
            />
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quality Trends Chart */}
        <div className="bg-white rounded-lg border p-6">
          <h3 className="text-lg font-semibold mb-4">Quality Trends</h3>
          <p className="text-sm text-gray-600 mb-4">Recent quality score and pass rate trends</p>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="day" stroke="#6b7280" fontSize={12} />
              <YAxis stroke="#6b7280" fontSize={12} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="qualityScore" 
                stroke="#3b82f6" 
                strokeWidth={3}
                name="Quality Score"
                dot={{ fill: '#3b82f6', r: 4 }}
                activeDot={{ r: 6, stroke: '#3b82f6', strokeWidth: 2 }}
              />
              <Line 
                type="monotone" 
                dataKey="passRate" 
                stroke="#10b981" 
                strokeWidth={3}
                name="Pass Rate"
                dot={{ fill: '#10b981', r: 4 }}
                activeDot={{ r: 6, stroke: '#10b981', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Material Status Distribution */}
        <div className="bg-white rounded-lg border p-6">
          <h3 className="text-lg font-semibold mb-4">Material Status Distribution</h3>
          <p className="text-sm text-gray-600 mb-4">Current distribution of materials by QC status</p>
          <div className="flex items-center">
            <div className="flex-1">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={materialDistribution?.distribution || []}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="count"
                  >
                    {materialDistribution?.legend.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 ml-4">
              <h4 className="font-medium mb-3">Quality Metrics Summary</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Pass Rate</span>
                  <span className="text-sm font-medium text-green-600">
                    {materialDistribution?.summary.passRate || 0}%
                    <span className="ml-1 px-1.5 py-0.5 bg-green-100 text-green-800 rounded text-xs">Review</span>
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Failure Rate</span>
                  <span className="text-sm font-medium text-red-600">
                    {materialDistribution?.summary.failureRate || 0}%
                    <span className="ml-1 px-1.5 py-0.5 bg-red-100 text-red-800 rounded text-xs">High</span>
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Processing Efficiency</span>
                  <span className="text-sm font-medium text-blue-600">
                    {materialDistribution?.summary.processingEfficiency || 0}%
                    <span className="ml-1 px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded text-xs">Completed</span>
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Pending Workload</span>
                  <span className="text-sm font-medium text-gray-900">
                    {materialDistribution?.summary.pendingWorkload || 0}
                    <span className="ml-1 px-1.5 py-0.5 bg-gray-100 text-gray-800 rounded text-xs">Materials</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
          
          {/* Legend */}
          <div className="mt-4 flex flex-wrap gap-2">
            {materialDistribution?.legend.map((item, index) => (
              <div key={index} className="flex items-center text-xs">
                <div 
                  className="w-3 h-3 rounded-full mr-1"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-gray-600">
                  {item.status.replace(/_/g, ' ')}: {item.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderTestPerformance = () => (
    <div className="bg-white rounded-lg border p-6">
      <h3 className="text-lg font-semibold mb-4">Test Performance by Category</h3>
      <p className="text-sm text-gray-600 mb-6">Pass rates for different test categories</p>
      <ResponsiveContainer width="100%" height={400}>
        <BarChart data={testPerformance} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis 
            dataKey="category" 
            stroke="#6b7280" 
            fontSize={12}
            angle={-45}
            textAnchor="end"
            height={80}
          />
          <YAxis stroke="#6b7280" fontSize={12} />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: 'white', 
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            }}
          />
          <Bar 
            dataKey="passRate" 
            fill="#10b981" 
            radius={[4, 4, 0, 0]}
            name="Pass Rate (%)"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );

  const renderMaterialTypes = () => (
    <div className="bg-white rounded-lg border p-6">
      <h3 className="text-lg font-semibold mb-4">Material Types Status Breakdown</h3>
      <p className="text-sm text-gray-600 mb-6">QC status distribution across different material types</p>
      <ResponsiveContainer width="100%" height={400}>
        <BarChart data={materialTypes} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis 
            dataKey="name" 
            stroke="#6b7280" 
            fontSize={12}
            angle={-45}
            textAnchor="end"
            height={80}
          />
          <YAxis stroke="#6b7280" fontSize={12} />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: 'white', 
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            }}
          />
          <Legend />
          <Bar dataKey="approved" stackId="a" fill="#10b981" name="Approved" />
          <Bar dataKey="pending" stackId="a" fill="#f59e0b" name="Pending QC" />
          <Bar dataKey="failed" stackId="a" fill="#ef4444" name="Failed" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );

  const renderTrends = () => (
    <div className="space-y-6">
      {/* Compact summary row (optional) */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
        <div className="flex-1 bg-white rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Quality Trends</h3>
              <p className="text-sm text-gray-600">Recent quality score and pass rate trends (last 10 days)</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-blue-700">{overview?.qualityScore?.score ?? '–'}%</div>
              <div className="text-sm text-gray-500">{overview?.qualityScore?.rating ?? ''}</div>
            </div>
          </div>
        </div>

        <div className="w-full md:w-auto flex gap-2">
          <button
            className="px-4 py-2 bg-white border rounded-lg text-sm text-gray-700 hover:bg-gray-50"
            onClick={() => {
              // quick zoom examples: you can wire real range selectors to re-fetch / re-filter trends
              setTrends(prev => prev.slice(-10));
            }}
          >
            Last 10 days
          </button>
          <button
            className="px-4 py-2 bg-white border rounded-lg text-sm text-gray-700 hover:bg-gray-50"
            onClick={() => {
              setTrends(prev => prev); // placeholder for other ranges
            }}
          >
            All
          </button>
        </div>
      </div>

      {/* Big trends chart full width */}
      <div className="bg-white rounded-lg border p-6">
        <ResponsiveContainer width="100%" height={520}>
          <LineChart data={trends}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
            <XAxis 
              dataKey="day" 
              stroke="#6b7280" 
              fontSize={12}
              tickLine={false}
              axisLine={false}
              tickFormatter={(val, idx) => {
                // prefer showing date if available
                const t = trends[idx];
                return t?.date ? new Date(t.date).toLocaleDateString() : val;
              }}
            />
            <YAxis 
              stroke="#6b7280" 
              fontSize={12} 
              domain={[0, 100]} 
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip 
              formatter={(value: any, name: string) => {
                if (name === 'qualityScore' || name === 'passRate') return [`${value}%`, name === 'qualityScore' ? 'Quality Score' : 'Pass Rate'];
                return value;
              }}
              contentStyle={{ backgroundColor: 'white', border: '1px solid #e5e7eb', borderRadius: 8 }}
            />
            <Legend verticalAlign="top" height={36} />
            <Line 
              type="monotone" 
              dataKey="qualityScore" 
              stroke="#3b82f6" 
              strokeWidth={3}
              name="Quality Score"
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
              isAnimationActive={true}
            />
            <Line 
              type="monotone" 
              dataKey="passRate" 
              stroke="#10b981" 
              strokeWidth={3}
              name="Pass Rate"
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
              isAnimationActive={true}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Optional small timeline / details below */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {trends.slice(-3).reverse().map((t, i) => (
          <div key={i} className="bg-white rounded-lg border p-4">
            <div className="text-sm text-gray-500">{t.date}</div>
            <div className="text-xl font-bold mt-1">{t.qualityScore}%</div>
            <div className="text-sm text-gray-600">Pass Rate: {t.passRate}%</div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderTabContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          <span className="ml-2 text-gray-600">Loading analytics...</span>
        </div>
      );
    }

    switch (activeTab) {
      case 'overview':
        return renderOverview();
      case 'test-performance':
        return renderTestPerformance();
      case 'material-types':
        return renderMaterialTypes();
      case 'trends':
        return renderTrends();
      default:
        return renderOverview();
    }
  };

  return (
    <div className="space-y-6 text-black">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 rounded-lg">
        <h1 className="text-2xl font-bold flex items-center">
          <Activity className="h-8 w-8 mr-3" />
          Quality Metrics & Analytics
        </h1>
        <p className="text-blue-100 mt-1">Real-time quality control analytics and performance metrics</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors whitespace-nowrap flex items-center space-x-2 ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="animate-fade-in">
        {renderTabContent()}
      </div>
    </div>
  );
};

export default QualityMetricsAnalytics;
