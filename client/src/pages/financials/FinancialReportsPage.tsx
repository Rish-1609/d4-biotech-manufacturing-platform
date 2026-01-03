import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import financeService from '../../services/financeService';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

const FinancialReportsPage: React.FC = () => {
  const [expensesSummary, setExpensesSummary] = useState<any>(null);
  const [salesSummary, setSalesSummary] = useState<any>(null);
  const [cashFlow, setCashFlow] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState({ fromDate: '', toDate: '' });

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    setLoading(true);
    try {
      const [expRes, salesRes, cashRes] = await Promise.all([
        financeService.getExpensesSummary(dateRange),
        financeService.getSalesSummary(dateRange),
        financeService.getCashFlow(dateRange)
      ]);
      setExpensesSummary(expRes.data);
      setSalesSummary(salesRes.data);
      setCashFlow(cashRes.data);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    loadReports();
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Financial Reports</h1>
        <Button onClick={handleRefresh}>Refresh</Button>
      </div>

      {/* Date Range Filter */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="grid grid-cols-4 gap-4 items-end">
          <Input
            label="From Date"
            type="date"
            value={dateRange.fromDate}
            onChange={(e) => setDateRange({ ...dateRange, fromDate: e.target.value })}
          />
          <Input
            label="To Date"
            type="date"
            value={dateRange.toDate}
            onChange={(e) => setDateRange({ ...dateRange, toDate: e.target.value })}
          />
          <Button onClick={handleRefresh}>Apply Filter</Button>
          <Button
            variant="outline"
            onClick={() => {
              setDateRange({ fromDate: '', toDate: '' });
            }}
          >Clear Filter</Button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">Loading reports...</div>
      ) : (
        <>
          {/* Expenses Summary */}
          {expensesSummary && (
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-2xl font-bold mb-4">Expenses Summary</h2>
              <div className="grid grid-cols-4 gap-4 mb-6">
                <div className="bg-red-50 p-4 rounded">
                  <p className="text-sm text-gray-600">Total Expenses</p>
                  <p className="text-3xl font-bold text-red-600">₹{expensesSummary.total_expenses?.toFixed(2) || '0.00'}</p>
                </div>
                <div className="bg-yellow-50 p-4 rounded">
                  <p className="text-sm text-gray-600">Approved</p>
                  <p className="text-3xl font-bold text-yellow-600">₹{expensesSummary.total_approved?.toFixed(2) || '0.00'}</p>
                </div>
                <div className="bg-orange-50 p-4 rounded">
                  <p className="text-sm text-gray-600">Pending</p>
                  <p className="text-3xl font-bold text-orange-600">₹{expensesSummary.total_pending?.toFixed(2) || '0.00'}</p>
                </div>
                <div className="bg-blue-50 p-4 rounded">
                  <p className="text-sm text-gray-600">Categories</p>
                  <p className="text-3xl font-bold text-blue-600">{Object.keys(expensesSummary.by_category || {}).length}</p>
                </div>
              </div>

              {/* Breakdown by Category */}
              <div className="border-t pt-4">
                <h3 className="font-semibold mb-3">Breakdown by Category</h3>
                <div className="grid grid-cols-2 gap-4">
                  {Object.entries(expensesSummary.by_category || {}).map(([category, amount]: any) => (
                    <div key={category} className="flex justify-between p-3 bg-gray-50 rounded">
                      <span className="font-medium capitalize">{category.replace('_', ' ')}</span>
                      <span className="font-bold text-red-600">₹{amount.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Sales Summary */}
          {salesSummary && (
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-2xl font-bold mb-4">Sales Summary</h2>
              <div className="grid grid-cols-4 gap-4 mb-6">
                <div className="bg-green-50 p-4 rounded">
                  <p className="text-sm text-gray-600">Total Sales</p>
                  <p className="text-3xl font-bold text-green-600">₹{salesSummary.total_sales?.toFixed(2) || '0.00'}</p>
                </div>
                <div className="bg-emerald-50 p-4 rounded">
                  <p className="text-sm text-gray-600">Paid</p>
                  <p className="text-3xl font-bold text-emerald-600">₹{salesSummary.total_paid?.toFixed(2) || '0.00'}</p>
                </div>
                <div className="bg-lime-50 p-4 rounded">
                  <p className="text-sm text-gray-600">Pending</p>
                  <p className="text-3xl font-bold text-lime-600">₹{salesSummary.total_pending?.toFixed(2) || '0.00'}</p>
                </div>
                <div className="bg-teal-50 p-4 rounded">
                  <p className="text-sm text-gray-600">Invoices</p>
                  <p className="text-3xl font-bold text-teal-600">{salesSummary.invoice_count || 0}</p>
                </div>
              </div>
            </div>
          )}

          {/* Cash Flow Summary */}
          {cashFlow && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-2xl font-bold mb-4">Cash Flow Summary</h2>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-green-50 p-4 rounded">
                  <p className="text-sm text-gray-600">Inflow (Paid Invoices)</p>
                  <p className="text-3xl font-bold text-green-600">₹{cashFlow.inflow?.toFixed(2) || '0.00'}</p>
                  <p className="text-xs text-gray-500 mt-2">{cashFlow.inflow_count || 0} transactions</p>
                </div>
                <div className="bg-red-50 p-4 rounded">
                  <p className="text-sm text-gray-600">Outflow (Approved Expenses)</p>
                  <p className="text-3xl font-bold text-red-600">₹{cashFlow.outflow?.toFixed(2) || '0.00'}</p>
                  <p className="text-xs text-gray-500 mt-2">{cashFlow.outflow_count || 0} transactions</p>
                </div>
                <div className={`p-4 rounded ${cashFlow.net_flow >= 0 ? 'bg-blue-50' : 'bg-purple-50'}`}>
                  <p className="text-sm text-gray-600">Net Flow</p>
                  <p className={`text-3xl font-bold ${cashFlow.net_flow >= 0 ? 'text-blue-600' : 'text-purple-600'}`}>
                    ₹{cashFlow.net_flow?.toFixed(2) || '0.00'}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">{cashFlow.net_flow >= 0 ? 'Positive' : 'Negative'}</p>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Export Options */}
      <div className="bg-white rounded-lg shadow p-6 mt-6">
        <h3 className="text-lg font-bold mb-4">Export Reports</h3>
        <div className="flex gap-4">
          <Button variant="outline">📊 Export to Excel</Button>
          <Button variant="outline">📄 Export to PDF</Button>
          <Button variant="outline">💾 Download Summary</Button>
        </div>
      </div>
    </div>
  );
};

export default FinancialReportsPage;
