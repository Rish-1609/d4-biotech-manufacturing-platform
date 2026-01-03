import React, { useState, useEffect } from 'react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import { 
  chartOfAccountsService, 
  costCentersService, 
  profitCentersService,
  taxCodesService,
  paymentTermsService,
  fiscalCalendarService
} from '../../services/financeService';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

type TabType = 'accounts' | 'cost-centers' | 'profit-centers' | 'tax-codes' | 'payment-terms' | 'fiscal-calendar';

const tabs = [
  { id: 'accounts' as const, label: 'Chart of Accounts' },
  { id: 'cost-centers' as const, label: 'Cost Centers' },
  { id: 'profit-centers' as const, label: 'Profit Centers' },
  { id: 'tax-codes' as const, label: 'Tax Codes' },
  { id: 'payment-terms' as const, label: 'Payment Terms' },
  { id: 'fiscal-calendar' as const, label: 'Fiscal Calendar' },
];

export default function FinancialMasterPage() {
  const [activeTab, setActiveTab] = useState<TabType>('accounts');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  
  // Data state
  const [accounts, setAccounts] = useState([]);
  const [costCenters, setCostCenters] = useState([]);
  const [profitCenters, setProfitCenters] = useState([]);
  const [taxCodes, setTaxCodes] = useState([]);
  const [paymentTerms, setPaymentTerms] = useState([]);
  const [calendars, setCalendars] = useState([]);
  const [loading, setLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState<any>({});

  // Load data based on active tab
  useEffect(() => {
    loadTabData(activeTab);
  }, [activeTab]);

  const loadTabData = async (tab: TabType) => {
    setLoading(true);
    try {
      if (tab === 'accounts') {
        const response = await chartOfAccountsService.getAll();
        setAccounts(response.data || []);
      } else if (tab === 'cost-centers') {
        const response = await costCentersService.getAll();
        setCostCenters(response.data || []);
      } else if (tab === 'profit-centers') {
        const response = await profitCentersService.getAll();
        setProfitCenters(response.data || []);
      } else if (tab === 'tax-codes') {
        const response = await taxCodesService.getAll();
        setTaxCodes(response.data || []);
      } else if (tab === 'payment-terms') {
        const response = await paymentTermsService.getAll();
        setPaymentTerms(response.data || []);
      } else if (tab === 'fiscal-calendar') {
        const response = await fiscalCalendarService.getAll();
        setCalendars(response.data || []);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (item?: any) => {
    if (item) {
      setEditingId(item.account_id || item.cost_center_id || item.profit_center_id || item.tax_code_id || item.payment_term_id);
      setFormData({...item});
    } else {
      setEditingId(null);
      setFormData({});
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData({});
  };

  const handleSave = async () => {
    if (!formData || Object.keys(formData).length === 0) {
      toast.error('Please fill in all required fields');
      return;
    }

    setSaving(true);
    try {
      if (activeTab === 'accounts') {
        if (editingId) {
          await chartOfAccountsService.update(editingId, formData);
        } else {
          await chartOfAccountsService.create(formData);
        }
      } else if (activeTab === 'cost-centers') {
        if (editingId) {
          await costCentersService.update(editingId, formData);
        } else {
          await costCentersService.create(formData);
        }
      } else if (activeTab === 'profit-centers') {
        if (editingId) {
          await profitCentersService.update(editingId, formData);
        } else {
          await profitCentersService.create(formData);
        }
      } else if (activeTab === 'tax-codes') {
        if (editingId) {
          await taxCodesService.update(editingId, formData);
        } else {
          await taxCodesService.create(formData);
        }
      } else if (activeTab === 'payment-terms') {
        if (editingId) {
          await paymentTermsService.update(editingId, formData);
        } else {
          await paymentTermsService.create(formData);
        }
      }
      toast.success(editingId ? '✅ Updated successfully' : '✅ Created successfully');
      handleCloseModal();
      loadTabData(activeTab);
    } catch (error: any) {
      console.error('Save error:', error);
      toast.error(error?.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    try {
      if (activeTab === 'accounts') {
        await chartOfAccountsService.delete(id);
      } else if (activeTab === 'cost-centers') {
        await costCentersService.delete(id);
      } else if (activeTab === 'profit-centers') {
        await profitCentersService.delete(id);
      } else if (activeTab === 'tax-codes') {
        await taxCodesService.delete(id);
      } else if (activeTab === 'payment-terms') {
        await paymentTermsService.delete(id);
      }
      toast.success('✅ Deleted successfully');
      loadTabData(activeTab);
    } catch (error: any) {
      toast.error('Failed to delete');
    }
  };

  const renderForm = () => {
    if (activeTab === 'accounts') {
      return (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Account Code</label>
            <Input placeholder="e.g., 1000" value={formData.account_code || ''} onChange={(e) => setFormData({...formData, account_code: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Account Name</label>
            <Input placeholder="e.g., Cash" value={formData.account_name || ''} onChange={(e) => setFormData({...formData, account_name: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Account Type</label>
            <Select value={formData.account_type || ''} onChange={(e) => setFormData({...formData, account_type: e.target.value})}>
              <option value="">Select Type</option>
              <option value="Asset">Asset</option>
              <option value="Liability">Liability</option>
              <option value="Equity">Equity</option>
              <option value="Revenue">Revenue</option>
              <option value="Expense">Expense</option>
            </Select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <Input placeholder="e.g., Current Asset" value={formData.category || ''} onChange={(e) => setFormData({...formData, category: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Normal Balance</label>
            <Select value={formData.normal_balance || ''} onChange={(e) => setFormData({...formData, normal_balance: e.target.value})}>
              <option value="">Select Balance</option>
              <option value="Debit">Debit</option>
              <option value="Credit">Credit</option>
            </Select>
          </div>
        </div>
      );
    } else if (activeTab === 'cost-centers') {
      return (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Code</label>
            <Input placeholder="e.g., CC001" value={formData.code || ''} onChange={(e) => setFormData({...formData, code: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <Input placeholder="e.g., Plant Operations" value={formData.name || ''} onChange={(e) => setFormData({...formData, name: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Manager Name</label>
            <Input placeholder="e.g., John Doe" value={formData.manager_name || ''} onChange={(e) => setFormData({...formData, manager_name: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Budget Amount (₹)</label>
            <Input type="number" placeholder="e.g., 5000000" value={formData.budget_amount || ''} onChange={(e) => setFormData({...formData, budget_amount: parseFloat(e.target.value)})} />
          </div>
        </div>
      );
    } else if (activeTab === 'profit-centers') {
      return (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Code</label>
            <Input placeholder="e.g., PC001" value={formData.code || ''} onChange={(e) => setFormData({...formData, code: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <Input placeholder="e.g., Pharma Division" value={formData.name || ''} onChange={(e) => setFormData({...formData, name: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Manager Name</label>
            <Input placeholder="e.g., Jane Smith" value={formData.manager_name || ''} onChange={(e) => setFormData({...formData, manager_name: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Revenue Target (₹)</label>
            <Input type="number" placeholder="e.g., 10000000" value={formData.revenue_target || ''} onChange={(e) => setFormData({...formData, revenue_target: parseFloat(e.target.value)})} />
          </div>
        </div>
      );
    } else if (activeTab === 'tax-codes') {
      return (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Code</label>
            <Input placeholder="e.g., GST18" value={formData.code || ''} onChange={(e) => setFormData({...formData, code: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <Input placeholder="e.g., GST 18%" value={formData.name || ''} onChange={(e) => setFormData({...formData, name: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Rate (%)</label>
            <Input type="number" placeholder="e.g., 18" value={formData.rate || ''} onChange={(e) => setFormData({...formData, rate: parseFloat(e.target.value)})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
            <Select value={formData.type || ''} onChange={(e) => setFormData({...formData, type: e.target.value})}>
              <option value="">Select Type</option>
              <option value="gst">GST</option>
              <option value="sales_tax">Sales Tax</option>
              <option value="vat">VAT</option>
              <option value="exempt">Exempt</option>
            </Select>
          </div>
        </div>
      );
    } else if (activeTab === 'payment-terms') {
      return (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Code</label>
            <Input placeholder="e.g., NET30" value={formData.code || ''} onChange={(e) => setFormData({...formData, code: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <Input placeholder="e.g., Net 30 Days" value={formData.name || ''} onChange={(e) => setFormData({...formData, name: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Due Days</label>
            <Input type="number" placeholder="e.g., 30" value={formData.due_days || ''} onChange={(e) => setFormData({...formData, due_days: parseInt(e.target.value)})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Discount Days (optional)</label>
            <Input type="number" placeholder="e.g., 10" value={formData.discount_days || ''} onChange={(e) => setFormData({...formData, discount_days: parseInt(e.target.value)})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Discount % (optional)</label>
            <Input type="number" placeholder="e.g., 2" value={formData.discount_percent || ''} onChange={(e) => setFormData({...formData, discount_percent: parseFloat(e.target.value)})} />
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="p-6 bg-white min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Financial Setup</h1>
        {activeTab !== 'fiscal-calendar' && (
          <Button onClick={() => handleOpenModal()} className="flex items-center gap-2">
            <Plus size={18} /> Add New
          </Button>
        )}
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-gray-300 mb-6 overflow-x-auto bg-gray-50 rounded-t-lg">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
              activeTab === tab.id 
                ? 'border-blue-600 text-blue-700 bg-white' 
                : 'border-transparent text-gray-700 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
          <p>Loading data...</p>
        </div>
      ) : activeTab === 'accounts' ? (
        <ChartOfAccountsTable accounts={accounts} onEdit={handleOpenModal} onDelete={handleDelete} />
      ) : activeTab === 'cost-centers' ? (
        <CostCentersTable centers={costCenters} onEdit={handleOpenModal} onDelete={handleDelete} />
      ) : activeTab === 'profit-centers' ? (
        <ProfitCentersTable centers={profitCenters} onEdit={handleOpenModal} onDelete={handleDelete} />
      ) : activeTab === 'tax-codes' ? (
        <TaxCodesTable codes={taxCodes} onEdit={handleOpenModal} onDelete={handleDelete} />
      ) : activeTab === 'payment-terms' ? (
        <PaymentTermsTable terms={paymentTerms} />
      ) : (
        <FiscalCalendarTable calendars={calendars} />
      )}

      {/* Modal */}
      <Modal open={showModal} onClose={handleCloseModal} title={`${editingId ? 'Edit' : 'Add New'} ${activeTab.replace('-', ' ')}`}>
        <div className="space-y-4">
          {renderForm()}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button onClick={handleCloseModal} variant="outline">Cancel</Button>
            <Button onClick={handleSave} loading={saving}>Save</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// Table Components
const ChartOfAccountsTable = ({ accounts, onEdit, onDelete }: any) => (
  <div className="overflow-x-auto bg-white rounded-lg border border-gray-200">
    <table className="w-full">
      <thead className="bg-gray-100 border-b border-gray-200">
        <tr>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Code</th>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Name</th>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Type</th>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Category</th>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Balance</th>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Status</th>
          <th className="p-3 text-center text-sm font-semibold text-gray-900">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-200">
        {accounts && accounts.length > 0 ? accounts.map((account: any) => (
          <tr key={account.account_id} className="hover:bg-gray-50 transition-colors">
            <td className="p-3 font-mono text-sm text-gray-900">{account.account_code}</td>
            <td className="p-3 text-sm text-gray-900">{account.account_name}</td>
            <td className="p-3"><Badge className="text-xs">{account.account_type}</Badge></td>
            <td className="p-3 text-sm text-gray-900">{account.category}</td>
            <td className="p-3 text-sm text-gray-900">{account.normal_balance}</td>
            <td className="p-3">
              <Badge variant={account.status === 'Active' ? 'default' : 'secondary'} className="text-xs">
                {account.status}
              </Badge>
            </td>
            <td className="p-3 text-center space-x-2">
              <button onClick={() => onEdit(account)} className="text-blue-600 hover:text-blue-700 font-medium text-sm" title="Edit">✎</button>
              <button onClick={() => onDelete(account.account_id)} className="text-red-600 hover:text-red-700 font-medium text-sm" title="Delete">✕</button>
            </td>
          </tr>
        )) : (
          <tr>
            <td colSpan={7} className="p-8 text-center text-gray-500">No records found</td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
);

const CostCentersTable = ({ centers, onEdit, onDelete }: any) => (
  <div className="overflow-x-auto bg-white rounded-lg border border-gray-200">
    <table className="w-full">
      <thead className="bg-gray-100 border-b border-gray-200">
        <tr>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Code</th>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Name</th>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Manager</th>
          <th className="p-3 text-right text-sm font-semibold text-gray-900">Budget (₹)</th>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Status</th>
          <th className="p-3 text-center text-sm font-semibold text-gray-900">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-200">
        {centers && centers.length > 0 ? centers.map((center: any) => (
          <tr key={center.cost_center_id} className="hover:bg-gray-50 transition-colors">
            <td className="p-3 font-mono text-sm text-gray-900">{center.code}</td>
            <td className="p-3 text-sm text-gray-900">{center.name}</td>
            <td className="p-3 text-sm text-gray-900">{center.manager_name}</td>
            <td className="p-3 text-right text-sm text-gray-900 font-medium">{center.budget_amount?.toLocaleString('en-IN')}</td>
            <td className="p-3">
              <Badge variant={center.status === 'Active' ? 'default' : 'secondary'} className="text-xs">
                {center.status}
              </Badge>
            </td>
            <td className="p-3 text-center space-x-2">
              <button onClick={() => onEdit(center)} className="text-blue-600 hover:text-blue-700 font-medium text-sm">✎</button>
              <button onClick={() => onDelete(center.cost_center_id)} className="text-red-600 hover:text-red-700 font-medium text-sm">✕</button>
            </td>
          </tr>
        )) : (
          <tr>
            <td colSpan={6} className="p-8 text-center text-gray-500">No records found</td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
);

const ProfitCentersTable = ({ centers, onEdit, onDelete }: any) => (
  <div className="overflow-x-auto bg-white rounded-lg border border-gray-200">
    <table className="w-full">
      <thead className="bg-gray-100 border-b border-gray-200">
        <tr>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Code</th>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Name</th>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Manager</th>
          <th className="p-3 text-right text-sm font-semibold text-gray-900">Revenue Target (₹)</th>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Status</th>
          <th className="p-3 text-center text-sm font-semibold text-gray-900">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-200">
        {centers && centers.length > 0 ? centers.map((center: any) => (
          <tr key={center.profit_center_id} className="hover:bg-gray-50 transition-colors">
            <td className="p-3 font-mono text-sm text-gray-900">{center.code}</td>
            <td className="p-3 text-sm text-gray-900">{center.name}</td>
            <td className="p-3 text-sm text-gray-900">{center.manager_name}</td>
            <td className="p-3 text-right text-sm text-gray-900 font-medium">{center.revenue_target?.toLocaleString('en-IN')}</td>
            <td className="p-3">
              <Badge variant={center.status === 'Active' ? 'default' : 'secondary'} className="text-xs">
                {center.status}
              </Badge>
            </td>
            <td className="p-3 text-center space-x-2">
              <button onClick={() => onEdit(center)} className="text-blue-600 hover:text-blue-700 font-medium text-sm">✎</button>
              <button onClick={() => onDelete(center.profit_center_id)} className="text-red-600 hover:text-red-700 font-medium text-sm">✕</button>
            </td>
          </tr>
        )) : (
          <tr>
            <td colSpan={6} className="p-8 text-center text-gray-500">No records found</td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
);

const TaxCodesTable = ({ codes, onEdit, onDelete }: any) => (
  <div className="overflow-x-auto bg-white rounded-lg border border-gray-200">
    <table className="w-full">
      <thead className="bg-gray-100 border-b border-gray-200">
        <tr>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Code</th>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Name</th>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Type</th>
          <th className="p-3 text-right text-sm font-semibold text-gray-900">Rate (%)</th>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Status</th>
          <th className="p-3 text-center text-sm font-semibold text-gray-900">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-200">
        {codes && codes.length > 0 ? codes.map((tax: any) => (
          <tr key={tax.tax_code_id} className="hover:bg-gray-50 transition-colors">
            <td className="p-3 font-mono text-sm text-gray-900">{tax.code}</td>
            <td className="p-3 text-sm text-gray-900">{tax.name}</td>
            <td className="p-3 text-sm text-gray-900 capitalize">{tax.type}</td>
            <td className="p-3 text-right text-sm text-gray-900 font-medium">{tax.rate}%</td>
            <td className="p-3">
              <Badge variant={tax.status === 'Active' ? 'default' : 'secondary'} className="text-xs">
                {tax.status}
              </Badge>
            </td>
            <td className="p-3 text-center space-x-2">
              <button onClick={() => onEdit(tax)} className="text-blue-600 hover:text-blue-700 font-medium text-sm">✎</button>
              <button onClick={() => onDelete(tax.tax_code_id)} className="text-red-600 hover:text-red-700 font-medium text-sm">✕</button>
            </td>
          </tr>
        )) : (
          <tr>
            <td colSpan={6} className="p-8 text-center text-gray-500">No records found</td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
);

const PaymentTermsTable = ({ terms }: any) => (
  <div className="overflow-x-auto bg-white rounded-lg border border-gray-200">
    <table className="w-full">
      <thead className="bg-gray-100 border-b border-gray-200">
        <tr>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Code</th>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Name</th>
          <th className="p-3 text-right text-sm font-semibold text-gray-900">Due Days</th>
          <th className="p-3 text-right text-sm font-semibold text-gray-900">Discount Days</th>
          <th className="p-3 text-right text-sm font-semibold text-gray-900">Discount %</th>
          <th className="p-3 text-left text-sm font-semibold text-gray-900">Status</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-200">
        {terms && terms.length > 0 ? terms.map((term: any) => (
          <tr key={term.payment_term_id} className="hover:bg-gray-50 transition-colors">
            <td className="p-3 font-mono text-sm text-gray-900">{term.code}</td>
            <td className="p-3 text-sm text-gray-900">{term.name}</td>
            <td className="p-3 text-right text-sm text-gray-900">{term.due_days}</td>
            <td className="p-3 text-right text-sm text-gray-900">{term.discount_days || '-'}</td>
            <td className="p-3 text-right text-sm text-gray-900">{term.discount_percent || 0}%</td>
            <td className="p-3">
              <Badge variant={term.status === 'Active' ? 'default' : 'secondary'} className="text-xs">
                {term.status}
              </Badge>
            </td>
          </tr>
        )) : (
          <tr>
            <td colSpan={6} className="p-8 text-center text-gray-500">No records found</td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
);

const FiscalCalendarTable = ({ calendars }: any) => (
  <div className="space-y-6">
    {calendars && calendars.length > 0 ? calendars.map((cal: any) => (
      <div key={cal.fiscal_calendar_id} className="border border-gray-200 rounded-lg p-4 bg-white">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{cal.fiscal_year}</h3>
        <p className="text-sm text-gray-600 mb-4">
          {new Date(cal.start_date).toLocaleDateString()} - {new Date(cal.end_date).toLocaleDateString()}
        </p>
        <div className="grid grid-cols-6 gap-2">
          {cal.periods?.map((period: any) => (
            <div key={period.period_id} className="border border-gray-300 rounded p-2 text-center bg-gray-50">
              <div className="font-semibold text-xs text-gray-900">{period.period_name}</div>
              <div className="text-xs text-gray-600">P{period.period_number}</div>
              <Badge variant={period.status === 'open' ? 'default' : 'secondary'} className="mt-1 text-xs">
                {period.status}
              </Badge>
            </div>
          ))}
        </div>
      </div>
    )) : (
      <div className="text-center py-8 text-gray-500">No fiscal calendars found</div>
    )}
  </div>
);
