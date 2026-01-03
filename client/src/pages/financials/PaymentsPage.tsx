import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import financeService from '../../services/financeService';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';

interface PaymentForm {
  invoice_id: string;
  method: string;
  provider: string;
  amount: string;
  currency: string;
  reference: string;
}

const PaymentsPage: React.FC = () => {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [filters, setFilters] = useState({ status: '', method: '' });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [form, setForm] = useState<PaymentForm>({
    invoice_id: '',
    method: 'bank_transfer',
    provider: '',
    amount: '',
    currency: 'INR',
    reference: ''
  });

  const methods = ['bank_transfer', 'check', 'cash', 'credit_card', 'upi'];
  const statuses = ['CREATED', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED'];

  useEffect(() => {
    loadPayments();
  }, [page, filters]);

  const loadPayments = async () => {
    setLoading(true);
    try {
      const result = await financeService.getPayments({ ...filters, page, limit: 10 });
      setPayments(result.data);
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
      await financeService.createPayment(data);
      toast.success('Payment recorded');
      setShowModal(false);
      setForm({
        invoice_id: '',
        method: 'bank_transfer',
        provider: '',
        amount: '',
        currency: 'INR',
        reference: ''
      });
      loadPayments();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleStatusUpdate = async (paymentId: string, newStatus: string) => {
    try {
      await financeService.updatePaymentStatus(paymentId, newStatus);
      toast.success('Payment status updated');
      loadPayments();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: any = {
      CREATED: 'info',
      PROCESSING: 'warning',
      COMPLETED: 'success',
      FAILED: 'error',
      CANCELLED: 'neutral'
    };
    return <Badge variant={variants[status] || 'neutral'}>{status}</Badge>;
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Payments</h1>
        <Button onClick={() => setShowModal(true)}>+ Record Payment</Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="grid grid-cols-3 gap-4">
          <Select
            value={filters.method}
            onChange={(e) => { setFilters({ ...filters, method: e.target.value }); setPage(1); }}
          >
            <option value="">All Methods</option>
            {methods.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
          </Select>
          <Select
            value={filters.status}
            onChange={(e) => { setFilters({ ...filters, status: e.target.value }); setPage(1); }}
          >
            <option value="">All Status</option>
            {statuses.map(st => <option key={st} value={st}>{st}</option>)}
          </Select>
          <Button onClick={() => { setFilters({ status: '', method: '' }); setPage(1); }}>Reset</Button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold">Payment ID</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Invoice ID</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Method</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Amount</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Status</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Date</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="px-6 py-4 text-center">Loading...</td></tr>
            ) : payments.length === 0 ? (
              <tr><td colSpan={7} className="px-6 py-4 text-center text-gray-500">No payments found</td></tr>
            ) : payments.map(pmt => (
              <tr key={pmt.payment_id} className="border-b hover:bg-gray-50">
                <td className="px-6 py-3 font-semibold">{pmt.payment_id}</td>
                <td className="px-6 py-3">{pmt.invoice_id}</td>
                <td className="px-6 py-3"><Badge variant="neutral">{pmt.method}</Badge></td>
                <td className="px-6 py-3 font-semibold">₹{pmt.amount.toFixed(2)}</td>
                <td className="px-6 py-3">{getStatusBadge(pmt.status)}</td>
                <td className="px-6 py-3">{new Date(pmt.created_at).toLocaleDateString()}</td>
                <td className="px-6 py-3">
                  <Select
                    value={pmt.status}
                    onChange={(e) => handleStatusUpdate(pmt.payment_id, e.target.value)}
                    className="text-sm"
                  >
                    {statuses.map(st => <option key={st} value={st}>{st}</option>)}
                  </Select>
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
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Record Payment">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Invoice ID"
            value={form.invoice_id}
            onChange={(e) => setForm({ ...form, invoice_id: e.target.value })}
            placeholder="Enter invoice ID"
            required
          />

          <Select
            label="Payment Method"
            value={form.method}
            onChange={(e) => setForm({ ...form, method: e.target.value })}
          >
            {methods.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
          </Select>

          <Input
            label="Provider (optional)"
            value={form.provider}
            onChange={(e) => setForm({ ...form, provider: e.target.value })}
            placeholder="Bank name, etc."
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

          <Input
            label="Reference Number"
            value={form.reference}
            onChange={(e) => setForm({ ...form, reference: e.target.value })}
            placeholder="Check/transaction reference"
          />

          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit">Record Payment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default PaymentsPage;
