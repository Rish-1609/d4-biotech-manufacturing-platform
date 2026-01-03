import React, { useState, useEffect } from 'react';
import { transactionService, itemMasterService } from '../../services/inventoryService';
import { ArrowDown, ArrowUp, ArrowRight, Search, Download } from 'lucide-react';

interface Transaction {
  transaction_id: string;
  transaction_type: 'IN' | 'OUT' | 'TRANSFER' | 'ADJUST';
  item: { item_name: string };
  quantity: number;
  unit_cost: number;
  reference_number: string;
  reference_type: string;
  notes: string;
  transaction_date: string;
  created_by: string;
}

export default function StockLedger() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [filters, setFilters] = useState({
    item_id: '',
    transaction_type: '',
    from_date: '',
    to_date: '',
  });
  
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [take] = useState(20);

  useEffect(() => {
    loadTransactions();
    loadItems();
  }, [filters, page]);

  const loadTransactions = async () => {
    try {
      setLoading(true);
      const data = await transactionService.getTransactions(
        filters.item_id || undefined,
        filters.transaction_type || undefined,
        filters.from_date || undefined,
        filters.to_date || undefined,
        page * take,
        take
      );
      setTransactions(data.transactions);
      setTotal(data.total);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadItems = async () => {
    try {
      const data = await itemMasterService.getItems(undefined, 'active', undefined, 0, 100);
      setItems(data.items);
    } catch (err: any) {
      console.error('Failed to load items:', err);
    }
  };

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
    setPage(0);
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'IN':
        return <ArrowDown className="h-4 w-4 text-green-600" />;
      case 'OUT':
        return <ArrowUp className="h-4 w-4 text-red-600" />;
      case 'TRANSFER':
        return <ArrowRight className="h-4 w-4 text-blue-600" />;
      default:
        return <div className="h-4 w-4" />;
    }
  };

  const getTransactionBadge = (type: string) => {
    const colors = {
      IN: 'bg-green-100 text-green-800',
      OUT: 'bg-red-100 text-red-800',
      TRANSFER: 'bg-blue-100 text-blue-800',
      ADJUST: 'bg-amber-100 text-amber-800',
    };
    return colors[type as keyof typeof colors] || colors.IN;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Stock Ledger</h1>
        <p className="text-gray-600">Track all inventory movements and transactions</p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Filters</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <select
            name="item_id"
            value={filters.item_id}
            onChange={handleFilterChange}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
          >
            <option value="">All Items</option>
            {items.map(item => (
              <option key={item.item_id} value={item.item_id}>
                {item.item_code} - {item.item_name}
              </option>
            ))}
          </select>

          <select
            name="transaction_type"
            value={filters.transaction_type}
            onChange={handleFilterChange}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
          >
            <option value="">All Types</option>
            <option value="IN">Inbound</option>
            <option value="OUT">Outbound</option>
            <option value="TRANSFER">Transfer</option>
            <option value="ADJUST">Adjustment</option>
          </select>

          <input
            type="date"
            name="from_date"
            value={filters.from_date}
            onChange={handleFilterChange}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
            placeholder="From Date"
          />

          <input
            type="date"
            name="to_date"
            value={filters.to_date}
            onChange={handleFilterChange}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
            placeholder="To Date"
          />
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <p className="text-gray-600 mb-4">No transactions found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Type</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Item</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Quantity</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Unit Cost</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Total Value</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Reference</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Date</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Notes</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx, idx) => (
                  <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm">
                      <div className="flex items-center gap-2">
                        {getTransactionIcon(tx.transaction_type)}
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${getTransactionBadge(tx.transaction_type)}`}>
                          {tx.transaction_type}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{tx.item?.item_name || 'N/A'}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-gray-900">{tx.quantity}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">₹{tx.unit_cost?.toFixed(2) || '0.00'}</td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      ₹{((tx.quantity || 0) * (tx.unit_cost || 0)).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{tx.reference_number || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(tx.transaction_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate" title={tx.notes}>
                      {tx.notes || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {total > take && (
          <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
            <span className="text-sm text-gray-600">
              Page {page + 1} of {Math.ceil(total / take)} ({total} total)
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(Math.max(0, page - 1))}
                disabled={page === 0}
                className="px-3 py-1 border border-gray-300 rounded disabled:opacity-50 hover:bg-gray-50"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(Math.min(Math.ceil(total / take) - 1, page + 1))}
                disabled={page >= Math.ceil(total / take) - 1}
                className="px-3 py-1 border border-gray-300 rounded disabled:opacity-50 hover:bg-gray-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
