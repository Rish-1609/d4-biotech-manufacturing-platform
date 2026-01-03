import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import financeService from '../../services/financeService';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';

interface ExpenseForm {
  category: string;
  description: string;
  amount: string;
  currency: string;
  expense_date: string;
  payment_method: string;
  vendor_name: string;
  vendor_id: string;
  receipt_number: string;
  attachment_url: string;
  notes: string;
}

const ExpensesPage: React.FC = () => {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filters, setFilters] = useState({ category: '', status: '', search: '' });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [form, setForm] = useState<ExpenseForm>({
    category: 'utilities',
    description: '',
    amount: '',
    currency: 'INR',
    expense_date: new Date().toISOString().split('T')[0],
    payment_method: 'bank_transfer',
    vendor_name: '',
    vendor_id: '',
    receipt_number: '',
    attachment_url: '',
    notes: ''
  });

  const categories = ['utilities', 'maintenance', 'labor', 'raw_materials', 'transport', 'administrative', 'other'];
  const paymentMethods = ['cash', 'check', 'bank_transfer', 'credit_card'];
  const statuses = ['PENDING', 'APPROVED', 'PAID', 'REJECTED'];

  useEffect(() => {
    loadExpenses();
  }, [page, filters]);

  const loadExpenses = async () => {
    setLoading(true);
    try {
      const result = await financeService.getExpenses({ ...filters, page, limit: 10 });
      setExpenses(result.data);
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
      const data = { ...form, amount: parseFloat(form.amount) };
      if (editingId) {
        await financeService.updateExpense(editingId, data);
        toast.success('Expense updated');
      } else {
        await financeService.createExpense(data);
        toast.success('Expense created');
      }
      setShowModal(false);
      setEditingId(null);
      setForm({
        category: 'utilities',
        description: '',
        amount: '',
        currency: 'INR',
        expense_date: new Date().toISOString().split('T')[0],
        payment_method: 'bank_transfer',
        vendor_name: '',
        vendor_id: '',
        receipt_number: '',
        attachment_url: '',
        notes: ''
      });
      loadExpenses();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await financeService.approveExpense(id);
      toast.success('Expense approved');
      loadExpenses();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleReject = async (id: string) => {
    try {
      await financeService.rejectExpense(id);
      toast.success('Expense rejected');
      loadExpenses();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this expense?')) return;
    try {
      await financeService.deleteExpense(id);
      toast.success('Expense deleted');
      loadExpenses();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: any = {
      PENDING: 'warning',
      APPROVED: 'success',
      PAID: 'success',
      REJECTED: 'error'
    };
    return <Badge variant={variants[status] || 'neutral'}>{status}</Badge>;
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Expenses</h1>
        <Button onClick={() => {
          setEditingId(null);
          setForm({
            category: 'utilities',
            description: '',
            amount: '',
            currency: 'INR',
            expense_date: new Date().toISOString().split('T')[0],
            payment_method: 'bank_transfer',
            vendor_name: '',
            vendor_id: '',
            receipt_number: '',
            attachment_url: '',
            notes: ''
          });
          setShowModal(true);
        }}>+ Add Expense</Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="grid grid-cols-4 gap-4">
          <Input
            type="text"
            placeholder="Search..."
            value={filters.search}
            onChange={(e) => { setFilters({ ...filters, search: e.target.value }); setPage(1); }}
          />
          <Select
            value={filters.category}
            onChange={(e) => { setFilters({ ...filters, category: e.target.value }); setPage(1); }}
          >
            <option value="">All Categories</option>
            {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </Select>
          <Select
            value={filters.status}
            onChange={(e) => { setFilters({ ...filters, status: e.target.value }); setPage(1); }}
          >
            <option value="">All Status</option>
            {statuses.map(st => <option key={st} value={st}>{st}</option>)}
          </Select>
          <Button onClick={() => { setFilters({ category: '', status: '', search: '' }); setPage(1); }}>Reset</Button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold">Expense #</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Category</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Description</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Amount</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Status</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Date</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="px-6 py-4 text-center">Loading...</td></tr>
            ) : expenses.length === 0 ? (
              <tr><td colSpan={7} className="px-6 py-4 text-center text-gray-500">No expenses found</td></tr>
            ) : expenses.map(exp => (
              <tr key={exp.expense_id} className="border-b hover:bg-gray-50">
                <td className="px-6 py-3">{exp.expense_number}</td>
                <td className="px-6 py-3"><Badge variant="neutral">{exp.category}</Badge></td>
                <td className="px-6 py-3">{exp.description.substring(0, 30)}...</td>
                <td className="px-6 py-3 font-semibold">₹{exp.amount.toFixed(2)}</td>
                <td className="px-6 py-3">{getStatusBadge(exp.status)}</td>
                <td className="px-6 py-3">{new Date(exp.expense_date).toLocaleDateString()}</td>
                <td className="px-6 py-3 flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditingId(exp.expense_id);
                      setForm(exp);
                      setShowModal(true);
                    }}
                  >Edit</Button>
                  {exp.status === 'PENDING' && (
                    <>
                      <Button size="sm" variant="primary" onClick={() => handleApprove(exp.expense_id)}>Approve</Button>
                      <Button size="sm" variant="danger" onClick={() => handleReject(exp.expense_id)}>Reject</Button>
                    </>
                  )}
                  <Button size="sm" variant="danger" onClick={() => handleDelete(exp.expense_id)}>Delete</Button>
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
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingId ? 'Edit Expense' : 'Add Expense'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
          >
            {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </Select>

          <Input
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Amount"
              type="number"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              required
            />
            <Select
              label="Currency"
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
            >
              <option value="INR">INR</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Expense Date"
              type="date"
              value={form.expense_date}
              onChange={(e) => setForm({ ...form, expense_date: e.target.value })}
              required
            />
            <Select
              label="Payment Method"
              value={form.payment_method}
              onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
            >
              {paymentMethods.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Vendor Name"
              value={form.vendor_name}
              onChange={(e) => setForm({ ...form, vendor_name: e.target.value })}
            />
            <Input
              label="Receipt Number"
              value={form.receipt_number}
              onChange={(e) => setForm({ ...form, receipt_number: e.target.value })}
            />
          </div>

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
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ExpensesPage;
