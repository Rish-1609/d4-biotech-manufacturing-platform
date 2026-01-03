import { useState, useEffect } from 'react';
import { BarChart3, AlertTriangle, Package, TrendingDown, Activity } from 'lucide-react';
import api from '../../services/api';

interface DashboardMetrics {
  totalItems: number;
  totalValue: number;
  lowStockItems: number;
  outOfStockItems: number;
  recentTransactions: any[];
}

export default function StockDashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMetrics();
  }, []);

  const loadMetrics = async () => {
    try {
      setLoading(true);
      // Fetch metrics from stock overview API
      const res = await api.get('/stock/overview');
      const data = res.data.data || res.data;
      
      if (data && data.metrics) {
        setMetrics({
          totalItems: data.metrics.totalItems || 0,
          totalValue: data.metrics.totalValue || 0,
          lowStockItems: data.metrics.lowStockItems || 0,
          outOfStockItems: data.metrics.outOfStockItems || 0,
          recentTransactions: data.items || [],
        });
      } else {
        // Fallback if structure is different
        setMetrics({
          totalItems: 0,
          totalValue: 0,
          lowStockItems: 0,
          outOfStockItems: 0,
          recentTransactions: [],
        });
      }
    } catch (error: any) {
      console.error('Failed to load metrics:', error);
      // Set empty metrics instead of showing error
      setMetrics({
        totalItems: 0,
        totalValue: 0,
        lowStockItems: 0,
        outOfStockItems: 0,
        recentTransactions: [],
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
        <p className="text-yellow-800">No data available</p>
      </div>
    );
  }

  const KPICard = ({ icon: Icon, label, value, color }: any) => (
    <div className={`bg-white rounded-lg shadow p-6 border-l-4 border-${color}-500`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-600 text-sm font-medium">{label}</p>
          <p className={`text-2xl font-bold text-${color}-600`}>{value}</p>
        </div>
        <Icon className={`text-${color}-500`} size={32} />
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Inventory Dashboard</h1>
        <p className="text-gray-600 mt-1">Monitor stock levels and inventory health</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard
          icon={Package}
          label="Total Items"
          value={metrics.totalItems}
          color="blue"
        />
        <KPICard
          icon={BarChart3}
          label="Total Value"
          value={`₹${(metrics.totalValue / 100000).toFixed(1)}L`}
          color="green"
        />
        <KPICard
          icon={AlertTriangle}
          label="Low Stock"
          value={metrics.lowStockItems}
          color="orange"
        />
        <KPICard
          icon={TrendingDown}
          label="Out of Stock"
          value={metrics.outOfStockItems}
          color="red"
        />
      </div>

      {/* Recent Transactions */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Activity size={24} className="text-blue-600" />
            Recent Transactions
          </h2>
        </div>
        <div className="overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Date</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Item</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Type</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Quantity</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {metrics.recentTransactions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                    No recent transactions
                  </td>
                </tr>
              ) : (
                metrics.recentTransactions.map((tx, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(tx.date_of_movement).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {tx.raw_material?.name || 'Unknown'}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`inline-block px-2 py-1 rounded-full text-xs font-semibold ${
                        tx.punch_in_out === 'IN' ? 'bg-green-100 text-green-800' :
                        tx.punch_in_out === 'OUT' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {tx.punch_in_out}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{tx.quantity}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{tx.reference}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
