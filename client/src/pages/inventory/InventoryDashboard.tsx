import React, { useState, useEffect } from 'react';
import { dashboardService, itemMasterService, transactionService, adjustmentService } from '../../services/inventoryService';
import { AlertCircle, Package, Warehouse, TrendingDown, Clock, CheckCircle } from 'lucide-react';

interface Alert {
  type: string;
  severity: 'warning' | 'info' | 'error';
  message: string;
}

interface Summary {
  totalItems: number;
  totalBatches: number;
  totalLocations: number;
  lowStockItems: number;
  pendingAdjustments: number;
  recentTransactions: any[];
}

export default function InventoryDashboard() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const [summaryData, alertsData] = await Promise.all([
        dashboardService.getSummary(),
        dashboardService.getAlerts(),
      ]);
      setSummary(summaryData);
      setAlerts(alertsData);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Inventory Management</h1>
        <p className="text-gray-600">Track stock levels, manage warehouses, and monitor inventory health</p>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
          <AlertCircle className="text-red-600 h-5 w-5" />
          <span className="text-red-700">{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Total Items */}
        <div className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Total Items</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{summary?.totalItems || 0}</p>
            </div>
            <Package className="h-12 w-12 text-blue-600 opacity-10" />
          </div>
        </div>

        {/* Total Batches */}
        <div className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Active Batches</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{summary?.totalBatches || 0}</p>
            </div>
            <Warehouse className="h-12 w-12 text-purple-600 opacity-10" />
          </div>
        </div>

        {/* Low Stock */}
        <div className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Low Stock Items</p>
              <p className="text-3xl font-bold text-amber-600 mt-2">{summary?.lowStockItems || 0}</p>
            </div>
            <TrendingDown className="h-12 w-12 text-amber-600 opacity-10" />
          </div>
        </div>

        {/* Pending Approvals */}
        <div className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Pending Adjustments</p>
              <p className="text-3xl font-bold text-orange-600 mt-2">{summary?.pendingAdjustments || 0}</p>
            </div>
            <Clock className="h-12 w-12 text-orange-600 opacity-10" />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Alerts Section */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">System Alerts</h2>
            
            {alerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <CheckCircle className="h-12 w-12 text-green-600 mb-3" />
                <p className="text-gray-600">No active alerts</p>
              </div>
            ) : (
              <div className="space-y-3">
                {alerts.map((alert, idx) => (
                  <div
                    key={idx}
                    className={`p-4 rounded-lg flex items-start gap-3 ${
                      alert.severity === 'warning'
                        ? 'bg-amber-50 border border-amber-200'
                        : alert.severity === 'error'
                        ? 'bg-red-50 border border-red-200'
                        : 'bg-blue-50 border border-blue-200'
                    }`}
                  >
                    <AlertCircle
                      className={`h-5 w-5 mt-0.5 flex-shrink-0 ${
                        alert.severity === 'warning'
                          ? 'text-amber-600'
                          : alert.severity === 'error'
                          ? 'text-red-600'
                          : 'text-blue-600'
                      }`}
                    />
                    <div>
                      <p
                        className={`font-medium ${
                          alert.severity === 'warning'
                            ? 'text-amber-900'
                            : alert.severity === 'error'
                            ? 'text-red-900'
                            : 'text-blue-900'
                        }`}
                      >
                        {alert.type.replace(/_/g, ' ')}
                      </p>
                      <p
                        className={`text-sm mt-1 ${
                          alert.severity === 'warning'
                            ? 'text-amber-700'
                            : alert.severity === 'error'
                            ? 'text-red-700'
                            : 'text-blue-700'
                        }`}
                      >
                        {alert.message}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Quick Stats */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Stats</h2>
          <div className="space-y-4">
            <div className="border-l-4 border-blue-600 pl-4">
              <p className="text-sm text-gray-600">Stock Locations</p>
              <p className="text-2xl font-bold text-gray-900">{summary?.totalLocations || 0}</p>
            </div>
            <div className="border-l-4 border-green-600 pl-4">
              <p className="text-sm text-gray-600">Recent Transactions</p>
              <p className="text-2xl font-bold text-gray-900">{summary?.recentTransactions?.length || 0}</p>
            </div>
            <div className="border-l-4 border-purple-600 pl-4">
              <p className="text-sm text-gray-600">Health Status</p>
              <div className="flex items-center mt-2">
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-600 h-2 rounded-full"
                    style={{ width: '85%' }}
                  ></div>
                </div>
                <span className="ml-2 text-sm font-semibold text-gray-900">85%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      {summary?.recentTransactions && summary.recentTransactions.length > 0 && (
        <div className="mt-8 bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Transactions</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Item</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Type</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Quantity</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
                </tr>
              </thead>
              <tbody>
                {summary.recentTransactions.slice(0, 5).map((tx, idx) => (
                  <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-900">{tx.item?.item_name || 'N/A'}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-1 rounded text-xs font-semibold ${
                          tx.transaction_type === 'IN'
                            ? 'bg-green-100 text-green-800'
                            : tx.transaction_type === 'OUT'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {tx.transaction_type}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-900">{tx.quantity}</td>
                    <td className="py-3 px-4 text-gray-600 text-sm">
                      {new Date(tx.transaction_date).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
