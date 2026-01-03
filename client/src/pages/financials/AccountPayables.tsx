import React, { useEffect, useState } from 'react';
import apService, { APRow } from '../../services/apService';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import toast from 'react-hot-toast';
import procurementService from '../../services/procurementService';

const statusChip = (s: APRow['status']) => {
  switch (s) {
    case 'WAITING_ON_INVOICE_AND_STOCK':
      return <Badge variant="neutral">Waiting on invoice and stock</Badge>;
    case 'PARTIALLY_FILLED':
      return <Badge variant="warning">Partially Filled</Badge>;
    case 'COMPLETE':
      return <Badge variant="success">Complete</Badge>;
    case 'OVERDUE':
      return <Badge variant="error">Overdue</Badge>;
    default:
      return <Badge>Unknown</Badge>;
  }
};

const AccountPayables: React.FC = () => {
  const [summary, setSummary] = useState<any>(null);
  const [rows, setRows] = useState<APRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', supplier: '', material: '', search: '' });
  // Pagination state
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const loadAll = async () => {
    setLoading(true);
    try {
      const query = Object.fromEntries(Object.entries(filters).filter(([,v]) => v));
      const [sRes, rRes] = await Promise.all([
        apService.getSummary(),
        apService.getRows(query),
      ]);
      if (sRes.success) setSummary(sRes.data);
      if (rRes.success) setRows(rRes.data);
    } catch (e: any) {
      toast.error(e?.message || 'Failed to load payables');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); /* eslint-disable-next-line */ }, []);
  const applyFilters = async () => loadAll();

  // Reset to page 1 when filters or data change
  useEffect(() => { setPage(1); }, [JSON.stringify(filters), rows.length]);

  return (
    <div className="space-y-6 w-full max-w-full text-black">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Account Payables</h1>
          <p className="text-gray-600">Manage vendor invoices and payments</p>
        </div>
        <Button variant="outline" onClick={loadAll}>Refresh</Button>
      </div>

      {/* Metrics */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-lg">
            <div className="text-2xl font-bold text-emerald-600">₹{Math.round(summary.pendingAmount).toLocaleString()}</div>
            <div className="text-sm text-emerald-700">Pending Amount</div>
          </div>
          <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">₹{Math.round(summary.approvedAmount).toLocaleString()}</div>
            <div className="text-sm text-blue-700">Approved Invoices</div>
          </div>
          <div className="bg-red-50 border border-red-200 p-4 rounded-lg">
            <div className="text-2xl font-bold text-red-600">₹{Math.round(summary.overdueAmount).toLocaleString()}</div>
            <div className="text-sm text-red-700">Overdue</div>
          </div>
          <div className="bg-gray-50 border border-gray-200 p-4 rounded-lg">
            <div className="text-2xl font-bold text-gray-800">{summary.totalInvoices}</div>
            <div className="text-sm text-gray-600">Total Invoices</div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white shadow-sm rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <Input label="Search" value={filters.search} onChange={e => setFilters(f => ({...f, search: e.target.value}))} />
          <Select label="Status" value={filters.status} onChange={e => setFilters(f => ({...f, status: e.target.value}))} options={[
            { value: '', label: 'All Status' },
            { value: 'WAITING_ON_INVOICE_AND_STOCK', label: 'Waiting on invoice and stock' },
            { value: 'PARTIALLY_FILLED', label: 'Partially Filled' },
            { value: 'COMPLETE', label: 'Complete' },
            { value: 'OVERDUE', label: 'Overdue' },
          ]} />
          <Input label="Supplier ID" value={filters.supplier} onChange={e => setFilters(f => ({...f, supplier: e.target.value}))} />
          <Input label="Material" value={filters.material} onChange={e => setFilters(f => ({...f, material: e.target.value}))} />
          <Button className="mt-7" onClick={applyFilters}>Apply</Button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-3 text-left">PO Number</th>
                <th className="px-3 py-3 text-left">Invoice Number</th>
                <th className="px-3 py-3 text-left">Supplier</th>
                <th className="px-3 py-3 text-left">Material Type</th>
                <th className="px-3 py-3 text-right">PO Amount</th>
                <th className="px-3 py-3 text-right">Invoice Amount</th>
                <th className="px-3 py-3 text-left">Status</th>
                <th className="px-3 py-3 text-left">Due Date</th>
                <th className="px-3 py-3 text-left">Notes</th>
                <th className="px-3 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan={10} className="px-3 py-6 text-center">Loading...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={10} className="px-3 py-6 text-center text-gray-500">No records</td></tr>
              ) : rows.slice((page - 1) * pageSize, page * pageSize).map(r => (
                <tr key={r.po_id} className="hover:bg-gray-50">
                  <td className="px-3 py-3 font-medium">{r.po_number}</td>
                  <td className="px-3 py-3">{r.invoice_numbers?.length ? r.invoice_numbers.join(', ') : '-'}</td>
                  <td className="px-3 py-3">{r.supplier}</td>
                  <td className="px-3 py-3">{r.materials.join(', ') || '-'}</td>
                  <td className="px-3 py-3 text-right">₹{r.po_amount.toLocaleString()}</td>
                  <td className="px-3 py-3 text-right">₹{r.invoice_amount.toLocaleString()}</td>
                  <td className="px-3 py-3">{statusChip(r.status)}</td>
                  <td className="px-3 py-3">{r.due_date ? new Date(r.due_date).toLocaleDateString() : '-'}</td>
                  <td className="px-3 py-3">{r.notes || '-'}</td>
                  <td className="px-3 py-3 text-center">
                    {r.status === 'WAITING_ON_INVOICE_AND_STOCK' ? (
                      <div className="flex gap-2 justify-center">
                        <Button variant="outline" size="sm" onClick={async () => {
                          try {
                            // Use existing procurement reminder API (fetches supplier emails and sends)
                            await procurementService.sendReminder(r.po_id, { message: 'Gentle reminder to raise invoice and dispatch stock for the PO.' });
                            toast.success('Reminder sent to supplier');
                          } catch (e: any) {
                            toast.error(e?.message || 'Failed to send reminder');
                          }
                        }}>Send Reminder</Button>
                        <Button variant="ghost" size="sm" onClick={() => toast('Open Raise Invoice modal from procurement flow')}>
                          + Raise Invoice
                        </Button>
                      </div>
                    ) : (
                      <div className="flex gap-2 justify-center">
                        <Button variant="outline" size="sm" onClick={() => toast('Open edit invoice modal')}>Edit</Button>
                        <Button variant="outline" size="sm" onClick={() => toast('Open invoice viewer/download')}>
                          View Invoices
                        </Button>
                        <Button size="sm" onClick={() => toast('Open payment modal (gateway selection)')}>Pay Invoice</Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Pagination Controls */}
        {!loading && rows.length > 0 && (
          <div className="flex items-center justify-between py-4 px-4">
            <div>
              <span className="text-sm text-gray-700">
                Page{' '}
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, Math.ceil(rows.length / pageSize))}
                  value={page}
                  onChange={e => {
                    let val = parseInt(e.target.value, 10);
                    const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
                    if (isNaN(val) || val < 1) val = 1;
                    if (val > totalPages) val = totalPages;
                    setPage(val);
                  }}
                  className="w-12 px-2 py-1 border rounded text-center mx-1"
                />
                of {Math.max(1, Math.ceil(rows.length / pageSize))}
              </span>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= Math.max(1, Math.ceil(rows.length / pageSize))}
                onClick={() => setPage(p => Math.min(Math.max(1, Math.ceil(rows.length / pageSize)), p + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AccountPayables;
                 