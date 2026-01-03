import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import financeService from '../../services/financeService';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';

interface CostForm {
  batch_id: string;
  order_id: string;
  cost_type: string;
  amount: string;
  currency: string;
  quantity: string;
  unit: string;
  description: string;
  document_reference: string;
  notes: string;
}

const CostTrackingPage: React.FC = () => {
  const [costs, setCosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [batchCostSummary, setBatchCostSummary] = useState<any>(null);
  const [filters, setFilters] = useState({ batch_id: '', cost_type: '' });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [form, setForm] = useState<CostForm>({
    batch_id: '',
    order_id: '',
    cost_type: 'material',
    amount: '',
    currency: 'INR',
    quantity: '',
    unit: 'kg',
    description: '',
    document_reference: '',
    notes: ''
  });

  const costTypes = ['material', 'labor', 'overhead', 'utilities', 'equipment', 'qa_testing'];
  const units = ['kg', 'g', 'L', 'mL', 'tablets', 'capsules', 'vials', 'bottles', 'units'];

  useEffect(() => {
    loadCosts();
  }, [page, filters]);

  const loadCosts = async () => {
    setLoading(true);
    try {
      const result = await financeService.getCostTracking({ ...filters, page, limit: 10 });
      setCosts(result.data);
      setTotalPages(result.pagination?.pages || 1);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = { 
        ...form, 
        amount: parseFloat(form.amount),
        quantity: form.quantity ? parseFloat(form.quantity) : undefined
      };
      await financeService.createCostRecord(data);
      toast.success('Cost record created');
      setShowModal(false);
      setForm({
        batch_id: '',
        order_id: '',
        cost_type: 'material',
        amount: '',
        currency: 'INR',
        quantity: '',
        unit: 'kg',
        description: '',
        document_reference: '',
        notes: ''
      });
      loadCosts();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleViewBatchCost = async (batchId: string) => {
    try {
      const result = await financeService.getBatchCostSummary(batchId);
      setBatchCostSummary(result.data);
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Cost Tracking</h1>
        <Button onClick={() => setShowModal(true)}>+ Add Cost Record</Button>
      </div>

      {/* Summary Cards */}
      {batchCostSummary && (
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <h3 className="text-lg font-semibold mb-4">Batch Cost Summary</h3>
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-blue-50 p-4 rounded">
              <p className="text-sm text-gray-600">Total Cost</p>
              <p className="text-2xl font-bold text-blue-600">₹{batchCostSummary.total_cost.toFixed(2)}</p>
            </div>
            {Object.entries(batchCostSummary.by_type).map(([type, amount]: any) => (
              <div key={type} className="bg-green-50 p-4 rounded">
                <p className="text-sm text-gray-600 capitalize">{type}</p>
                <p className="text-xl font-bold text-green-600">₹{amount.toFixed(2)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="grid grid-cols-3 gap-4">
          <Input
            type="text"
            placeholder="Batch ID..."
            value={filters.batch_id}
            onChange={(e) => { setFilters({ ...filters, batch_id: e.target.value }); setPage(1); }}
          />
          <Select
            value={filters.cost_type}
            onChange={(e) => { setFilters({ ...filters, cost_type: e.target.value }); setPage(1); }}
          >
            <option value="">All Types</option>
            {costTypes.map(ct => <option key={ct} value={ct}>{ct.replace('_', ' ')}</option>)}
          </Select>
          <Button onClick={() => { setFilters({ batch_id: '', cost_type: '' }); setPage(1); }}>Reset</Button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold">Batch ID</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Cost Type</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Amount</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Quantity</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Unit Cost</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Description</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="px-6 py-4 text-center">Loading...</td></tr>
            ) : costs.length === 0 ? (
              <tr><td colSpan={7} className="px-6 py-4 text-center text-gray-500">No cost records found</td></tr>
            ) : costs.map(cost => (
              <tr key={cost.cost_id} className="border-b hover:bg-gray-50">
                <td className="px-6 py-3 font-semibold">{cost.batch_id || 'N/A'}</td>
                <td className="px-6 py-3"><Badge variant="neutral">{cost.cost_type}</Badge></td>
                <td className="px-6 py-3 font-semibold">₹{cost.amount.toFixed(2)}</td>
                <td className="px-6 py-3">{cost.quantity} {cost.unit}</td>
                <td className="px-6 py-3">₹{cost.unit_cost?.toFixed(2) || '-'}</td>
                <td className="px-6 py-3">{cost.description || '-'}</td>
                <td className="px-6 py-3">
                  {cost.batch_id && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleViewBatchCost(cost.batch_id)}
                    >View Batch</Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex justify-center gap-2 mt-4">
        {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
          <Button
            key={p}
            variant={page === p ? 'primary' : 'outline'}
            onClick={() => setPage(p)}
          >{p}</Button>
        ))}
      </div>

      {/* Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add Cost Record">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Batch ID"
              value={form.batch_id}
              onChange={(e) => setForm({ ...form, batch_id: e.target.value })}
              placeholder="Batch ID"
            />
            <Input
              label="Order ID"
              value={form.order_id}
              onChange={(e) => setForm({ ...form, order_id: e.target.value })}
              placeholder="Order ID"
            />
          </div>

          <Select
            label="Cost Type"
            value={form.cost_type}
            onChange={(e) => setForm({ ...form, cost_type: e.target.value })}
          >
            {costTypes.map(ct => <option key={ct} value={ct}>{ct.replace('_', ' ')}</option>)}
          </Select>

          <div className="grid grid-cols-3 gap-4">
            <Input
              label="Amount"
              type="number"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              required
            />
            <Input
              label="Quantity"
              type="number"
              step="0.01"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            />
            <Select
              label="Unit"
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
            >
              {units.map(u => <option key={u} value={u}>{u}</option>)}
            </Select>
          </div>

          <Input
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Cost description"
          />

          <Input
            label="Document Reference"
            value={form.document_reference}
            onChange={(e) => setForm({ ...form, document_reference: e.target.value })}
            placeholder="PO number, expense ID, etc."
          />

          <div>
            <label className="block text-sm font-medium mb-2">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit">Save Record</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default CostTrackingPage;
