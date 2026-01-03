import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import financeService from '../../services/financeService';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';

const InvoicesPage: React.FC = () => {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [filters, setFilters] = useState({ status: '', search: '' });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [newStatus, setNewStatus] = useState('');

  const statuses = ['PENDING_EMAIL', 'SENT', 'PAID', 'OVERDUE', 'CANCELLED'];

  useEffect(() => {
    loadInvoices();
  }, [page, filters]);

  const loadInvoices = async () => {
    setLoading(true);
    try {
      const result = await financeService.getInvoices({ ...filters, page, limit: 10 });
      setInvoices(result.data);
      setTotalPages(result.pagination?.pages || 1);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!selectedInvoice || !newStatus) {
      toast.error('Please select a status');
      return;
    }

    try {
      await financeService.updateInvoiceStatus(selectedInvoice.sales_invoice_id, newStatus);
      toast.success('Invoice status updated');
      setShowDetailModal(false);
      loadInvoices();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: any = {
      PENDING_EMAIL: 'warning',
      SENT: 'info',
      PAID: 'success',
      OVERDUE: 'error',
      CANCELLED: 'neutral'
    };
    return <Badge variant={variants[status] || 'neutral'}>{status}</Badge>;
  };

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Sales Invoices</h1>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="grid grid-cols-3 gap-4">
          <Input
            type="text"
            placeholder="Search invoice or customer..."
            value={filters.search}
            onChange={(e) => { setFilters({ ...filters, search: e.target.value }); setPage(1); }}
          />
          <Select
            value={filters.status}
            onChange={(e) => { setFilters({ ...filters, status: e.target.value }); setPage(1); }}
          >
            <option value="">All Status</option>
            {statuses.map(st => <option key={st} value={st}>{st}</option>)}
          </Select>
          <Button onClick={() => { setFilters({ status: '', search: '' }); setPage(1); }}>Reset</Button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold">Invoice #</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Customer</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Product</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Amount</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Status</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Date</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="px-6 py-4 text-center">Loading...</td></tr>
            ) : invoices.length === 0 ? (
              <tr><td colSpan={7} className="px-6 py-4 text-center text-gray-500">No invoices found</td></tr>
            ) : invoices.map(inv => (
              <tr key={inv.sales_invoice_id} className="border-b hover:bg-gray-50">
                <td className="px-6 py-3 font-semibold">{inv.invoice_number}</td>
                <td className="px-6 py-3">{inv.customer_name}</td>
                <td className="px-6 py-3">{inv.product_name}</td>
                <td className="px-6 py-3 font-semibold">₹{inv.total_amount.toFixed(2)}</td>
                <td className="px-6 py-3">{getStatusBadge(inv.status)}</td>
                <td className="px-6 py-3">{new Date(inv.invoice_date).toLocaleDateString()}</td>
                <td className="px-6 py-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedInvoice(inv);
                      setNewStatus(inv.status);
                      setShowDetailModal(true);
                    }}
                  >View</Button>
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

      {/* Detail Modal */}
      <Modal
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title="Invoice Details"
      >
        {selectedInvoice && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Invoice Number</p>
                <p className="font-semibold">{selectedInvoice.invoice_number}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Customer</p>
                <p className="font-semibold">{selectedInvoice.customer_name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Product</p>
                <p className="font-semibold">{selectedInvoice.product_name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Quantity</p>
                <p className="font-semibold">{selectedInvoice.quantity}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Unit Price</p>
                <p className="font-semibold">₹{selectedInvoice.unit_price.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Amount</p>
                <p className="font-bold text-lg">₹{selectedInvoice.total_amount.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Invoice Date</p>
                <p className="font-semibold">{new Date(selectedInvoice.invoice_date).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Due Date</p>
                <p className="font-semibold">{selectedInvoice.due_date ? new Date(selectedInvoice.due_date).toLocaleDateString() : 'N/A'}</p>
              </div>
            </div>

            <div className="border-t pt-4">
              <label className="block text-sm font-semibold mb-2">Update Status</label>
              <Select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
              >
                {statuses.map(st => <option key={st} value={st}>{st}</option>)}
              </Select>
            </div>

            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowDetailModal(false)}>Cancel</Button>
              <Button onClick={handleStatusUpdate}>Update Status</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default InvoicesPage;
