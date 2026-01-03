import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import Badge from '../../components/ui/Badge';
import api from '../../services/api';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import InvoiceModal from '../../components/financials/InvoiceModal';
import BillModal from '../../components/financials/BillModal';
import { arInvoicesService } from '../../services/arService';
import { apBillsService } from '../../services/apService';

type TabType = 'ar-summary' | 'invoices' | 'ar-payments' | 'ar-aging' | 'ap-summary' | 'bills' | 'ap-payments' | 'ap-aging';

const tabs: { id: TabType; label: string; section: string }[] = [
  { id: 'ar-summary', label: 'AR Summary', section: 'AR' },
  { id: 'invoices', label: 'Sales Invoices', section: 'AR' },
  { id: 'ar-payments', label: 'AR Payments', section: 'AR' },
  { id: 'ar-aging', label: 'AR Aging', section: 'AR' },
  { id: 'ap-summary', label: 'AP Summary', section: 'AP' },
  { id: 'bills', label: 'Purchase Bills', section: 'AP' },
  { id: 'ap-payments', label: 'AP Payments', section: 'AP' },
  { id: 'ap-aging', label: 'AP Aging', section: 'AP' },
];

// Helper function to get status color
const getStatusColor = (status: string) => {
  const colors: any = {
    'DRAFT': 'secondary',
    'SENT': 'info',
    'VIEWED': 'info',
    'RECEIVED': 'info',
    'APPROVED': 'success',
    'PAID': 'success',
    'UNPAID': 'warning',
    'PARTIALLY_PAID': 'warning',
    'OVERDUE': 'error',
    'COMPLETED': 'success',
    'PENDING': 'warning',
  };
  return colors[status] || 'default';
};

export default function TransactionsDashboard() {
  const [activeTab, setActiveTab] = useState<TabType>('ar-summary');
  const [loading, setLoading] = useState(false);
  
  // Modal states
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<any>(null);
  const [editingBill, setEditingBill] = useState<any>(null);
  
  // Data state
  const [arSummary, setArSummary] = useState<any>(null);
  const [apSummary, setApSummary] = useState<any>(null);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [bills, setBills] = useState<any[]>([]);
  const [arPayments, setArPayments] = useState<any[]>([]);
  const [apPayments, setApPayments] = useState<any[]>([]);
  const [arAging, setArAging] = useState<any[]>([]);
  const [apAging, setApAging] = useState<any[]>([]);

  // Load summary data
  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    try {
      console.log('Loading AR summary...');
      try {
        const arRes = await api.get('/ar/summary');
        console.log('AR Summary response:', arRes.data);
        if (arRes.data?.data) {
          setArSummary(arRes.data.data);
        }
      } catch (e) {
        console.error('Error loading AR summary:', e);
      }

      console.log('Loading AP summary...');
      try {
        const apRes = await api.get('/ap/summary');
        console.log('AP Summary response:', apRes.data);
        if (apRes.data?.data) {
          setApSummary(apRes.data.data);
        }
      } catch (e) {
        console.error('Error loading AP summary:', e);
      }

      console.log('Loading invoices...');
      try {
        const invRes = await api.get('/ar/invoices?limit=100');
        console.log('Invoices response:', invRes.data);
        if (invRes.data?.data) {
          setInvoices(invRes.data.data);
        }
      } catch (e) {
        console.error('Error loading invoices:', e);
      }

      console.log('Loading bills...');
      try {
        const billRes = await api.get('/ap/bills?limit=100');
        console.log('Bills response:', billRes.data);
        if (billRes.data?.data) {
          setBills(billRes.data.data);
        }
      } catch (e) {
        console.error('Error loading bills:', e);
      }

      console.log('Loading AR payments...');
      try {
        const arPayRes = await api.get('/ar/payments?limit=100');
        console.log('AR Payments response:', arPayRes.data);
        if (arPayRes.data?.data) {
          setArPayments(arPayRes.data.data);
        }
      } catch (e) {
        console.error('Error loading AR payments:', e);
      }

      console.log('Loading AP payments...');
      try {
        const apPayRes = await api.get('/ap/payments?limit=100');
        console.log('AP Payments response:', apPayRes.data);
        if (apPayRes.data?.data) {
          setApPayments(apPayRes.data.data);
        }
      } catch (e) {
        console.error('Error loading AP payments:', e);
      }

      console.log('Loading AR aging...');
      try {
        const arAgingRes = await api.get('/ar/aging-report');
        console.log('AR Aging response:', arAgingRes.data);
        if (arAgingRes.data?.data) {
          setArAging(arAgingRes.data.data);
        }
      } catch (e) {
        console.error('Error loading AR aging:', e);
      }

      console.log('Loading AP aging...');
      try {
        const apAgingRes = await api.get('/ap/aging-report');
        console.log('AP Aging response:', apAgingRes.data);
        if (apAgingRes.data?.data) {
          setApAging(apAgingRes.data.data);
        }
      } catch (e) {
        console.error('Error loading AP aging:', e);
      }

      console.log('All data loaded successfully');
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  // ============ INVOICE HANDLERS ============

  const handleOpenInvoiceModal = (invoice?: any) => {
    if (invoice) {
      setEditingInvoice(invoice);
    } else {
      setEditingInvoice(null);
    }
    setInvoiceModalOpen(true);
  };

  const handleCloseInvoiceModal = () => {
    setEditingInvoice(null);
    setInvoiceModalOpen(false);
  };

  const handleInvoiceSaved = () => {
    setEditingInvoice(null);
    setInvoiceModalOpen(false);
    loadAllData();
  };

  const handleDeleteInvoice = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this invoice?')) return;
    try {
      await arInvoicesService.delete(id);
      toast.success('Invoice deleted successfully');
      loadAllData();
    } catch (error: any) {
      console.error('Delete error:', error);
      toast.error(error.response?.data?.message || 'Failed to delete invoice');
    }
  };

  // ============ BILL HANDLERS ============

  const handleOpenBillModal = (bill?: any) => {
    if (bill) {
      setEditingBill(bill);
    } else {
      setEditingBill(null);
    }
    setBillModalOpen(true);
  };

  const handleCloseBillModal = () => {
    setEditingBill(null);
    setBillModalOpen(false);
  };

  const handleBillSaved = () => {
    setEditingBill(null);
    setBillModalOpen(false);
    loadAllData();
  };

  const handleDeleteBill = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this bill?')) return;
    try {
      await apBillsService.delete(id);
      toast.success('Bill deleted successfully');
      loadAllData();
    } catch (error: any) {
      console.error('Delete error:', error);
      toast.error(error.response?.data?.message || 'Failed to delete bill');
    }
  };

  return (
    <div className="w-full h-full p-6 bg-white">
      <div className="bg-white rounded-lg shadow">
        <h1 className="text-3xl font-bold mb-6 text-gray-900">Financial Transactions</h1>

        {/* Tab Navigation */}
        <div className="mb-6 overflow-x-auto border-b border-gray-300">
          <div className="flex gap-0 bg-gray-50">
            {/* AR Tabs */}
            <div className="flex border-r border-gray-300">
              {tabs.filter(t => t.section === 'AR').map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors border-b-2 ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-700 bg-white'
                      : 'border-transparent text-gray-700 hover:text-gray-900 hover:border-gray-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* AP Tabs */}
            <div className="flex border-l border-gray-300">
              {tabs.filter(t => t.section === 'AP').map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors border-b-2 ${
                    activeTab === tab.id
                      ? 'border-orange-600 text-orange-700 bg-white'
                      : 'border-transparent text-gray-700 hover:text-gray-900 hover:border-gray-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="text-gray-500 mt-2">Loading data...</p>
          </div>
        ) : activeTab === 'ar-summary' ? (
          <ARSummary summary={arSummary} invoices={invoices} onLoadData={loadAllData} />
        ) : activeTab === 'invoices' ? (
          <InvoicesTable 
            invoices={invoices} 
            onLoadData={loadAllData}
            onEdit={handleOpenInvoiceModal}
            onDelete={handleDeleteInvoice}
          />
        ) : activeTab === 'ar-payments' ? (
          <ARPaymentsTable payments={arPayments} onLoadData={loadAllData} />
        ) : activeTab === 'ar-aging' ? (
          <ARAgingTable aging={arAging} />
        ) : activeTab === 'ap-summary' ? (
          <APSummary summary={apSummary} bills={bills} onLoadData={loadAllData} />
        ) : activeTab === 'bills' ? (
          <BillsTable 
            bills={bills}
            onLoadData={loadAllData}
            onEdit={handleOpenBillModal}
            onDelete={handleDeleteBill}
          />
        ) : activeTab === 'ap-payments' ? (
          <APPaymentsTable payments={apPayments} onLoadData={loadAllData} />
        ) : activeTab === 'ap-aging' ? (
          <APAgingTable aging={apAging} />
        ) : null}
      </div>

      {/* Modals */}
      <InvoiceModal
        isOpen={invoiceModalOpen}
        isEditing={editingInvoice !== null}
        invoice={editingInvoice}
        onClose={handleCloseInvoiceModal}
        onSave={handleInvoiceSaved}
      />

      <BillModal
        isOpen={billModalOpen}
        isEditing={editingBill !== null}
        bill={editingBill}
        onClose={handleCloseBillModal}
        onSave={handleBillSaved}
      />
    </div>
  );
}

// ========== AR SUMMARY COMPONENT ==========
function ARSummary({ summary, invoices }: any) {
  if (!summary) return <div className="text-center py-8 text-gray-500">No data available</div>;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
          <p className="text-sm text-gray-600 mb-1">Total Invoices</p>
          <p className="text-2xl font-bold text-blue-600">{summary.totalInvoices}</p>
        </div>
        <div className="bg-green-50 rounded-lg p-4 border border-green-200">
          <p className="text-sm text-gray-600 mb-1">Amount Paid</p>
          <p className="text-2xl font-bold text-green-600">₹{(summary.paidAmount || 0).toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
          <p className="text-sm text-gray-600 mb-1">Outstanding</p>
          <p className="text-2xl font-bold text-orange-600">₹{(summary.outstandingAmount || 0).toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-red-50 rounded-lg p-4 border border-red-200">
          <p className="text-sm text-gray-600 mb-1">Overdue</p>
          <p className="text-2xl font-bold text-red-600">₹{(summary.overdueAmount || 0).toLocaleString('en-IN')}</p>
        </div>
      </div>

      {/* Status Distribution */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Invoice Status Distribution</h3>
        <div className="grid grid-cols-3 gap-4">
          {['PAID', 'PARTIALLY_PAID', 'UNPAID', 'OVERDUE'].map(status => {
            const count = invoices.filter((inv: any) => inv.payment_status === status).length;
            const amount = invoices
              .filter((inv: any) => inv.payment_status === status)
              .reduce((sum: number, inv: any) => sum + inv.amount_due, 0);
            return (
              <div key={status} className="border border-gray-200 rounded-lg p-4">
                <Badge className="mb-2" variant={getStatusColor(status)}>
                  {status.replace('_', ' ')}
                </Badge>
                <p className="text-sm text-gray-600">Invoices: {count}</p>
                <p className="text-lg font-semibold text-gray-900">₹{amount.toLocaleString('en-IN')}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ========== AP SUMMARY COMPONENT ==========
function APSummary({ summary, bills }: any) {
  if (!summary) return <div className="text-center py-8 text-gray-500">No data available</div>;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
          <p className="text-sm text-gray-600 mb-1">Total Bills</p>
          <p className="text-2xl font-bold text-orange-600">{summary.totalBills}</p>
        </div>
        <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
          <p className="text-sm text-gray-600 mb-1">Amount Paid</p>
          <p className="text-2xl font-bold text-purple-600">₹{(summary.paidAmount || 0).toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-red-50 rounded-lg p-4 border border-red-200">
          <p className="text-sm text-gray-600 mb-1">Outstanding</p>
          <p className="text-2xl font-bold text-red-600">₹{(summary.outstandingAmount || 0).toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-pink-50 rounded-lg p-4 border border-pink-200">
          <p className="text-sm text-gray-600 mb-1">Overdue</p>
          <p className="text-2xl font-bold text-pink-600">₹{(summary.overdueAmount || 0).toLocaleString('en-IN')}</p>
        </div>
      </div>

      {/* Status Distribution */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Bill Status Distribution</h3>
        <div className="grid grid-cols-3 gap-4">
          {['PAID', 'PARTIALLY_PAID', 'UNPAID', 'OVERDUE'].map(status => {
            const count = bills.filter((bill: any) => bill.payment_status === status).length;
            const amount = bills
              .filter((bill: any) => bill.payment_status === status)
              .reduce((sum: number, bill: any) => sum + bill.amount_due, 0);
            return (
              <div key={status} className="border border-gray-200 rounded-lg p-4">
                <Badge className="mb-2" variant={getStatusColor(status)}>
                  {status.replace('_', ' ')}
                </Badge>
                <p className="text-sm text-gray-600">Bills: {count}</p>
                <p className="text-lg font-semibold text-gray-900">₹{amount.toLocaleString('en-IN')}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ========== INVOICES TABLE ==========
function InvoicesTable({ invoices, onEdit, onDelete }: any) {
  return (
    <div className="space-y-4">
      <button
        onClick={() => onEdit(null)}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm"
      >
        <Plus className="w-4 h-4" />
        Add Invoice
      </button>

      <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-100 border-b border-gray-200">
            <tr>
              <th className="p-3 text-left text-sm font-semibold text-gray-900">Invoice #</th>
              <th className="p-3 text-left text-sm font-semibold text-gray-900">Customer</th>
              <th className="p-3 text-left text-sm font-semibold text-gray-900">Invoice Date</th>
              <th className="p-3 text-left text-sm font-semibold text-gray-900">Due Date</th>
              <th className="p-3 text-right text-sm font-semibold text-gray-900">Total (₹)</th>
              <th className="p-3 text-right text-sm font-semibold text-gray-900">Paid (₹)</th>
              <th className="p-3 text-right text-sm font-semibold text-gray-900">Due (₹)</th>
              <th className="p-3 text-left text-sm font-semibold text-gray-900">Status</th>
              <th className="p-3 text-center text-sm font-semibold text-gray-900">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {invoices && invoices.length > 0 ? invoices.map((invoice: any) => (
              <tr key={invoice.sales_invoice_id} className="hover:bg-gray-50 transition-colors">
                <td className="p-3 font-mono text-sm text-gray-900">{invoice.invoice_number}</td>
                <td className="p-3 text-sm text-gray-900">{invoice.customer_name}</td>
                <td className="p-3 text-sm text-gray-900">{new Date(invoice.invoice_date).toLocaleDateString()}</td>
                <td className="p-3 text-sm text-gray-900">{new Date(invoice.due_date).toLocaleDateString()}</td>
                <td className="p-3 text-right text-sm text-gray-900 font-medium">{invoice.total_amount.toLocaleString('en-IN')}</td>
                <td className="p-3 text-right text-sm text-gray-900 font-medium">{(invoice.amount_paid || 0).toLocaleString('en-IN')}</td>
                <td className="p-3 text-right text-sm text-gray-900 font-medium">{(invoice.amount_due || 0).toLocaleString('en-IN')}</td>
                <td className="p-3">
                  <Badge variant={getStatusColor(invoice.payment_status)} className="text-xs">
                    {invoice.payment_status}
                  </Badge>
                </td>
                <td className="p-3 text-center space-x-2">
                  <button
                    onClick={() => onEdit(invoice)}
                    className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4 inline" />
                  </button>
                  <button
                    onClick={() => onDelete(invoice.sales_invoice_id)}
                    className="text-red-600 hover:text-red-700 font-medium text-sm"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4 inline" />
                  </button>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={9} className="p-8 text-center text-gray-500">No invoices found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ========== BILLS TABLE ==========
function BillsTable({ bills, onEdit, onDelete }: any) {
  return (
    <div className="space-y-4">
      <button
        onClick={() => onEdit(null)}
        className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 font-medium text-sm"
      >
        <Plus className="w-4 h-4" />
        Add Bill
      </button>

      <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-100 border-b border-gray-200">
            <tr>
              <th className="p-3 text-left text-sm font-semibold text-gray-900">Bill #</th>
              <th className="p-3 text-left text-sm font-semibold text-gray-900">Vendor</th>
              <th className="p-3 text-left text-sm font-semibold text-gray-900">Bill Date</th>
              <th className="p-3 text-left text-sm font-semibold text-gray-900">Due Date</th>
              <th className="p-3 text-right text-sm font-semibold text-gray-900">Total (₹)</th>
              <th className="p-3 text-right text-sm font-semibold text-gray-900">Paid (₹)</th>
              <th className="p-3 text-right text-sm font-semibold text-gray-900">Due (₹)</th>
              <th className="p-3 text-left text-sm font-semibold text-gray-900">Status</th>
              <th className="p-3 text-center text-sm font-semibold text-gray-900">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {bills && bills.length > 0 ? bills.map((bill: any) => (
              <tr key={bill.purchase_bill_id} className="hover:bg-gray-50 transition-colors">
                <td className="p-3 font-mono text-sm text-gray-900">{bill.bill_number}</td>
                <td className="p-3 text-sm text-gray-900">{bill.vendor_name}</td>
                <td className="p-3 text-sm text-gray-900">{new Date(bill.bill_date).toLocaleDateString()}</td>
                <td className="p-3 text-sm text-gray-900">{new Date(bill.due_date).toLocaleDateString()}</td>
                <td className="p-3 text-right text-sm text-gray-900 font-medium">{bill.total_amount.toLocaleString('en-IN')}</td>
                <td className="p-3 text-right text-sm text-gray-900 font-medium">{(bill.amount_paid || 0).toLocaleString('en-IN')}</td>
                <td className="p-3 text-right text-sm text-gray-900 font-medium">{(bill.amount_due || 0).toLocaleString('en-IN')}</td>
                <td className="p-3">
                  <Badge variant={getStatusColor(bill.payment_status)} className="text-xs">
                    {bill.payment_status}
                  </Badge>
                </td>
                <td className="p-3 text-center space-x-2">
                  <button
                    onClick={() => onEdit(bill)}
                    className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4 inline" />
                  </button>
                  <button
                    onClick={() => onDelete(bill.purchase_bill_id)}
                    className="text-red-600 hover:text-red-700 font-medium text-sm"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4 inline" />
                  </button>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={9} className="p-8 text-center text-gray-500">No bills found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ========== AR PAYMENTS TABLE ==========
function ARPaymentsTable({ payments }: any) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
      <table className="w-full">
        <thead className="bg-gray-100 border-b border-gray-200">
          <tr>
            <th className="p-3 text-left text-sm font-semibold text-gray-900">Payment #</th>
            <th className="p-3 text-left text-sm font-semibold text-gray-900">Invoice</th>
            <th className="p-3 text-left text-sm font-semibold text-gray-900">Payment Date</th>
            <th className="p-3 text-left text-sm font-semibold text-gray-900">Method</th>
            <th className="p-3 text-right text-sm font-semibold text-gray-900">Amount (₹)</th>
            <th className="p-3 text-left text-sm font-semibold text-gray-900">Reference</th>
            <th className="p-3 text-left text-sm font-semibold text-gray-900">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {payments && payments.length > 0 ? payments.map((payment: any) => (
            <tr key={payment.ar_payment_id} className="hover:bg-gray-50 transition-colors">
              <td className="p-3 font-mono text-sm text-gray-900">{payment.payment_number}</td>
              <td className="p-3 text-sm text-gray-900">{payment.sales_invoice?.invoice_number}</td>
              <td className="p-3 text-sm text-gray-900">{new Date(payment.payment_date).toLocaleDateString()}</td>
              <td className="p-3 text-sm text-gray-900">{payment.payment_method}</td>
              <td className="p-3 text-right text-sm text-gray-900 font-medium">{payment.payment_amount.toLocaleString('en-IN')}</td>
              <td className="p-3 text-sm text-gray-900">{payment.reference_number || '-'}</td>
              <td className="p-3">
                <Badge variant={getStatusColor(payment.status)} className="text-xs">
                  {payment.status}
                </Badge>
              </td>
            </tr>
          )) : (
            <tr>
              <td colSpan={7} className="p-8 text-center text-gray-500">No payments found</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// ========== AP PAYMENTS TABLE ==========
function APPaymentsTable({ payments }: any) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
      <table className="w-full">
        <thead className="bg-gray-100 border-b border-gray-200">
          <tr>
            <th className="p-3 text-left text-sm font-semibold text-gray-900">Payment #</th>
            <th className="p-3 text-left text-sm font-semibold text-gray-900">Bill</th>
            <th className="p-3 text-left text-sm font-semibold text-gray-900">Payment Date</th>
            <th className="p-3 text-left text-sm font-semibold text-gray-900">Method</th>
            <th className="p-3 text-right text-sm font-semibold text-gray-900">Amount (₹)</th>
            <th className="p-3 text-left text-sm font-semibold text-gray-900">Reference</th>
            <th className="p-3 text-left text-sm font-semibold text-gray-900">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {payments && payments.length > 0 ? payments.map((payment: any) => (
            <tr key={payment.ap_payment_id} className="hover:bg-gray-50 transition-colors">
              <td className="p-3 font-mono text-sm text-gray-900">{payment.payment_number}</td>
              <td className="p-3 text-sm text-gray-900">{payment.purchase_bill?.bill_number}</td>
              <td className="p-3 text-sm text-gray-900">{new Date(payment.payment_date).toLocaleDateString()}</td>
              <td className="p-3 text-sm text-gray-900">{payment.payment_method}</td>
              <td className="p-3 text-right text-sm text-gray-900 font-medium">{payment.payment_amount.toLocaleString('en-IN')}</td>
              <td className="p-3 text-sm text-gray-900">{payment.reference_number || '-'}</td>
              <td className="p-3">
                <Badge variant={getStatusColor(payment.status)} className="text-xs">
                  {payment.status}
                </Badge>
              </td>
            </tr>
          )) : (
            <tr>
              <td colSpan={7} className="p-8 text-center text-gray-500">No payments found</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// ========== AR AGING TABLE ==========
function ARAgingTable({ aging }: any) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
      <table className="w-full">
        <thead className="bg-gray-100 border-b border-gray-200">
          <tr>
            <th className="p-3 text-left text-sm font-semibold text-gray-900">Customer</th>
            <th className="p-3 text-right text-sm font-semibold text-gray-900">Current 0-30 (₹)</th>
            <th className="p-3 text-right text-sm font-semibold text-gray-900">30-60 Days (₹)</th>
            <th className="p-3 text-right text-sm font-semibold text-gray-900">60-90 Days (₹)</th>
            <th className="p-3 text-right text-sm font-semibold text-gray-900">90+ Days (₹)</th>
            <th className="p-3 text-right text-sm font-semibold text-gray-900">Total (₹)</th>
            <th className="p-3 text-center text-sm font-semibold text-gray-900">Invoices</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {aging && aging.length > 0 ? aging.map((report: any) => (
            <tr key={report.ar_aging_id} className="hover:bg-gray-50 transition-colors">
              <td className="p-3 text-sm text-gray-900 font-medium">{report.customer_name}</td>
              <td className="p-3 text-right text-sm text-gray-900">{(report.current || 0).toLocaleString('en-IN')}</td>
              <td className="p-3 text-right text-sm text-orange-600 font-medium">{(report.thirty_to_sixty || 0).toLocaleString('en-IN')}</td>
              <td className="p-3 text-right text-sm text-red-600 font-medium">{(report.sixty_to_ninety || 0).toLocaleString('en-IN')}</td>
              <td className="p-3 text-right text-sm text-red-700 font-bold">{(report.over_ninety || 0).toLocaleString('en-IN')}</td>
              <td className="p-3 text-right text-sm text-gray-900 font-bold">{(report.total_outstanding || 0).toLocaleString('en-IN')}</td>
              <td className="p-3 text-center text-sm text-gray-900">{report.total_invoices}</td>
            </tr>
          )) : (
            <tr>
              <td colSpan={7} className="p-8 text-center text-gray-500">No aging data available</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// ========== AP AGING TABLE ==========
function APAgingTable({ aging }: any) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
      <table className="w-full">
        <thead className="bg-gray-100 border-b border-gray-200">
          <tr>
            <th className="p-3 text-left text-sm font-semibold text-gray-900">Vendor</th>
            <th className="p-3 text-right text-sm font-semibold text-gray-900">Current 0-30 (₹)</th>
            <th className="p-3 text-right text-sm font-semibold text-gray-900">30-60 Days (₹)</th>
            <th className="p-3 text-right text-sm font-semibold text-gray-900">60-90 Days (₹)</th>
            <th className="p-3 text-right text-sm font-semibold text-gray-900">90+ Days (₹)</th>
            <th className="p-3 text-right text-sm font-semibold text-gray-900">Total (₹)</th>
            <th className="p-3 text-center text-sm font-semibold text-gray-900">Bills</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {aging && aging.length > 0 ? aging.map((report: any) => (
            <tr key={report.ap_aging_id} className="hover:bg-gray-50 transition-colors">
              <td className="p-3 text-sm text-gray-900 font-medium">{report.vendor_name}</td>
              <td className="p-3 text-right text-sm text-gray-900">{(report.current || 0).toLocaleString('en-IN')}</td>
              <td className="p-3 text-right text-sm text-orange-600 font-medium">{(report.thirty_to_sixty || 0).toLocaleString('en-IN')}</td>
              <td className="p-3 text-right text-sm text-red-600 font-medium">{(report.sixty_to_ninety || 0).toLocaleString('en-IN')}</td>
              <td className="p-3 text-right text-sm text-red-700 font-bold">{(report.over_ninety || 0).toLocaleString('en-IN')}</td>
              <td className="p-3 text-right text-sm text-gray-900 font-bold">{(report.total_outstanding || 0).toLocaleString('en-IN')}</td>
              <td className="p-3 text-center text-sm text-gray-900">{report.total_bills}</td>
            </tr>
          )) : (
            <tr>
              <td colSpan={7} className="p-8 text-center text-gray-500">No aging data available</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
