import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import Badge from '../../components/ui/Badge';
import { Plus, Edit2, Trash2, TrendingDown, BarChart3 } from 'lucide-react';
import {
  productionCostsService,
  inventoryValuationService,
  cogsService,
  manufacturingReportsService,
} from '../../services/manufacturingFinanceService';

type TabType = 'production' | 'inventory' | 'cogs' | 'analysis';

export default function ManufacturingFinancePage() {
  const [activeTab, setActiveTab] = useState<TabType>('production');
  const [loading, setLoading] = useState(false);
  const [productionCosts, setProductionCosts] = useState<any[]>([]);
  const [inventoryItems, setInventoryItems] = useState<any[]>([]);
  const [cogsEntries, setCogsEntries] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [showProdModal, setShowProdModal] = useState(false);
  const [showInvModal, setShowInvModal] = useState(false);
  const [showCogsModal, setShowCogsModal] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);

  useEffect(() => {
    loadTabData();
  }, [activeTab]);

  const loadTabData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'production') {
        const data = await productionCostsService.getAll();
        console.log('Production costs loaded:', data);
        setProductionCosts(data || []);
      } else if (activeTab === 'inventory') {
        const data = await inventoryValuationService.getAll();
        console.log('Inventory loaded:', data);
        setInventoryItems(data || []);
      } else if (activeTab === 'cogs') {
        const data = await cogsService.getAll();
        console.log('COGS loaded:', data);
        setCogsEntries(data || []);
      } else if (activeTab === 'analysis') {
        const data = await manufacturingReportsService.getSummary();
        console.log('Summary loaded:', data);
        setSummary(data || null);
      }
    } catch (error: any) {
      console.error('Load data error:', error);
      toast.error(error.response?.data?.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (type: string, id: string) => {
    if (!window.confirm('Delete this record?')) return;
    try {
      if (type === 'production') await productionCostsService.delete(id);
      else if (type === 'inventory') await inventoryValuationService.delete(id);
      else if (type === 'cogs') await cogsService.delete(id);
      toast.success('Deleted successfully');
      loadTabData();
    } catch (error: any) {
      toast.error('Delete failed');
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-lg p-6 text-white shadow-lg">
        <h1 className="text-4xl font-bold mb-2">Manufacturing Finance</h1>
        <p className="text-blue-100">Production costing, inventory valuation, COGS analysis</p>
      </div>

      {/* Tabs - Enhanced */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="flex border-b border-gray-200">
          {[
            { id: 'production' as const, label: 'Production Costs', icon: '📊' },
            { id: 'inventory' as const, label: 'Inventory Valuation', icon: '📦' },
            { id: 'cogs' as const, label: 'COGS Analysis', icon: '📈' },
            { id: 'analysis' as const, label: 'Financial Analysis', icon: '💹' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-6 py-4 text-sm font-medium transition-all flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'bg-blue-50 border-b-3 border-blue-600 text-blue-700'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 flex justify-center items-center">
          <div className="text-center">
            <div className="inline-block mb-4">
              <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
            </div>
            <p className="text-gray-600 font-medium">Loading data...</p>
          </div>
        </div>
      ) : activeTab === 'production' ? (
        <ProductionTab
          data={productionCosts}
          onAdd={() => { setEditItem(null); setShowProdModal(true); }}
          onEdit={(item) => { setEditItem(item); setShowProdModal(true); }}
          onDelete={(id) => handleDelete('production', id)}
          modalOpen={showProdModal}
          onCloseModal={() => setShowProdModal(false)}
          editItem={editItem}
          onRefresh={loadTabData}
        />
      ) : activeTab === 'inventory' ? (
        <InventoryTab
          data={inventoryItems}
          onAdd={() => { setEditItem(null); setShowInvModal(true); }}
          onEdit={(item) => { setEditItem(item); setShowInvModal(true); }}
          onDelete={(id) => handleDelete('inventory', id)}
          modalOpen={showInvModal}
          onCloseModal={() => setShowInvModal(false)}
          editItem={editItem}
          onRefresh={loadTabData}
        />
      ) : activeTab === 'cogs' ? (
        <CogsTab
          data={cogsEntries}
          onAdd={() => { setEditItem(null); setShowCogsModal(true); }}
          onEdit={(item) => { setEditItem(item); setShowCogsModal(true); }}
          onDelete={(id) => handleDelete('cogs', id)}
          modalOpen={showCogsModal}
          onCloseModal={() => setShowCogsModal(false)}
          editItem={editItem}
          onRefresh={loadTabData}
        />
      ) : (
        <AnalysisTab summary={summary} />
      )}
    </div>
  );
}

// ============ PRODUCTION COSTS TAB ============
function ProductionTab({ data, onAdd, onEdit, onDelete, modalOpen, onCloseModal, editItem, onRefresh }: any) {
  const totalCost = data.reduce((s: number, i: any) => s + (i.total_production_cost || 0), 0);
  const completedCount = data.filter((i: any) => i.status === 'completed').length;
  const avgCost = data.length > 0 ? (totalCost / data.length).toFixed(0) : 0;
  
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-5 border border-blue-300 shadow-sm hover:shadow-md transition">
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">Total Records</p>
          <p className="text-3xl font-bold text-blue-900">{data.length}</p>
          <p className="text-xs text-blue-600 mt-2">Production batches</p>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-5 border border-green-300 shadow-sm hover:shadow-md transition">
          <p className="text-xs font-semibold text-green-600 uppercase tracking-wider mb-1">Completed</p>
          <p className="text-3xl font-bold text-green-900">{completedCount}</p>
          <p className="text-xs text-green-600 mt-2">{data.length > 0 ? Math.round((completedCount/data.length)*100) : 0}% done</p>
        </div>
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-5 border border-purple-300 shadow-sm hover:shadow-md transition">
          <p className="text-xs font-semibold text-purple-600 uppercase tracking-wider mb-1">Total Cost</p>
          <p className="text-2xl font-bold text-purple-900">₹{totalCost > 0 ? (totalCost / 100000).toFixed(1) : 0}L</p>
          <p className="text-xs text-purple-600 mt-2">All batches</p>
        </div>
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-5 border border-orange-300 shadow-sm hover:shadow-md transition">
          <p className="text-xs font-semibold text-orange-600 uppercase tracking-wider mb-1">Avg Cost/Unit</p>
          <p className="text-2xl font-bold text-orange-900">₹{avgCost}</p>
          <p className="text-xs text-orange-600 mt-2">Per batch</p>
        </div>
      </div>

      <button
        onClick={onAdd}
        className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold shadow-md hover:shadow-lg transition-all"
      >
        <Plus size={20} /> Add Production Cost
      </button>

      <div className="bg-white rounded-lg overflow-x-auto border border-gray-200 shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gradient-to-r from-gray-100 to-gray-50 border-b border-gray-300">
            <tr>
              <th className="p-4 text-left font-semibold text-gray-700">Batch #</th>
              <th className="p-4 text-left font-semibold text-gray-700">Product</th>
              <th className="p-4 text-right font-semibold text-gray-700">Material (₹)</th>
              <th className="p-4 text-right font-semibold text-gray-700">Labor (₹)</th>
              <th className="p-4 text-right font-semibold text-gray-700">Total (₹)</th>
              <th className="p-4 text-right font-semibold text-gray-700">Cost/Unit (₹)</th>
              <th className="p-4 text-left font-semibold text-gray-700">Status</th>
              <th className="p-4 text-center font-semibold text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {data.map((item: any) => (
              <tr key={item.production_cost_id} className="hover:bg-blue-50 transition-colors">
                <td className="p-4 font-mono text-gray-700">{item.batch_number}</td>
                <td className="p-4 text-gray-700">{item.product_name}</td>
                <td className="p-4 text-right text-gray-600">{item.material_cost?.toLocaleString('en-IN')}</td>
                <td className="p-4 text-right text-gray-600">{item.total_labor_cost?.toLocaleString('en-IN')}</td>
                <td className="p-4 text-right font-semibold text-gray-900">{item.total_production_cost?.toLocaleString('en-IN')}</td>
                <td className="p-4 text-right text-gray-600">{item.cost_per_unit?.toFixed(2)}</td>
                <td className="p-4"><Badge variant="outline">{item.status}</Badge></td>
                <td className="p-4 text-center flex gap-2 justify-center">
                  <button onClick={() => onEdit(item)} className="text-blue-600 hover:text-blue-900 transition-colors p-1 hover:bg-blue-100 rounded"><Edit2 size={16} /></button>
                  <button onClick={() => onDelete(item.production_cost_id)} className="text-red-600 hover:text-red-900 transition-colors p-1 hover:bg-red-100 rounded"><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && <div className="p-8 text-center text-gray-500">No records found</div>}
      </div>

      {modalOpen && <ProductionModal item={editItem} onClose={onCloseModal} onSaved={() => { onCloseModal(); onRefresh(); }} />}
    </div>
  );
}

// ============ INVENTORY TAB ============
function InventoryTab({ data, onAdd, onEdit, onDelete, modalOpen, onCloseModal, editItem, onRefresh }: any) {
  const totalValue = data.reduce((s: number, i: any) => s + (i.total_value || 0), 0);
  const rawMatValue = data.filter((i: any) => i.category === 'raw_material').reduce((s: number, i: any) => s + (i.total_value || 0), 0);
  const wipValue = data.filter((i: any) => i.category === 'wip').reduce((s: number, i: any) => s + (i.total_value || 0), 0);
  
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-5 border border-blue-300 shadow-sm hover:shadow-md transition">
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">Total Items</p>
          <p className="text-3xl font-bold text-blue-900">{data.length}</p>
          <p className="text-xs text-blue-600 mt-2">In inventory</p>
        </div>
        <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-lg p-5 border border-amber-300 shadow-sm hover:shadow-md transition">
          <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider mb-1">Raw Materials</p>
          <p className="text-2xl font-bold text-amber-900">₹{rawMatValue > 0 ? (rawMatValue / 100000).toFixed(1) : 0}L</p>
          <p className="text-xs text-amber-600 mt-2">Material cost</p>
        </div>
        <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-5 border border-indigo-300 shadow-sm hover:shadow-md transition">
          <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider mb-1">WIP Value</p>
          <p className="text-2xl font-bold text-indigo-900">₹{wipValue > 0 ? (wipValue / 100000).toFixed(1) : 0}L</p>
          <p className="text-xs text-indigo-600 mt-2">Work in progress</p>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-5 border border-green-300 shadow-sm hover:shadow-md transition">
          <p className="text-xs font-semibold text-green-600 uppercase tracking-wider mb-1">Total Value</p>
          <p className="text-2xl font-bold text-green-900">₹{totalValue > 0 ? (totalValue / 100000).toFixed(1) : 0}L</p>
          <p className="text-xs text-green-600 mt-2">All inventory</p>
        </div>
      </div>

      <button
        onClick={onAdd}
        className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold shadow-md hover:shadow-lg transition-all"
      >
        <Plus size={20} /> Add Inventory Item
      </button>

      <div className="bg-white rounded-lg overflow-x-auto border border-gray-200 shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gradient-to-r from-gray-100 to-gray-50 border-b border-gray-300">
            <tr>
              <th className="p-4 text-left font-semibold text-gray-700">Item Code</th>
              <th className="p-4 text-left font-semibold text-gray-700">Name</th>
              <th className="p-4 text-left font-semibold text-gray-700">Category</th>
              <th className="p-4 text-right font-semibold text-gray-700">Qty</th>
              <th className="p-4 text-right font-semibold text-gray-700">Unit Cost (₹)</th>
              <th className="p-4 text-right font-semibold text-gray-700">Total Value (₹)</th>
              <th className="p-4 text-left font-semibold text-gray-700">Method</th>
              <th className="p-4 text-center font-semibold text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {data.map((item: any) => (
              <tr key={item.valuation_id} className="hover:bg-green-50 transition-colors">
                <td className="p-4 font-mono text-gray-700">{item.item_code}</td>
                <td className="p-4 text-gray-700">{item.item_name}</td>
                <td className="p-4"><Badge variant="outline">{item.category === 'raw_material' ? 'Raw Mat.' : item.category === 'wip' ? 'WIP' : 'FG'}</Badge></td>
                <td className="p-4 text-right text-gray-600">{item.quantity_on_hand?.toLocaleString('en-IN')}</td>
                <td className="p-4 text-right text-gray-600">{item.unit_cost?.toFixed(2)}</td>
                <td className="p-4 text-right font-semibold text-gray-900">{item.total_value?.toLocaleString('en-IN')}</td>
                <td className="p-4 text-gray-700">{item.valuation_method}</td>
                <td className="p-4 text-center flex gap-2 justify-center">
                  <button onClick={() => onEdit(item)} className="text-blue-600 hover:text-blue-900 transition-colors p-1 hover:bg-blue-100 rounded"><Edit2 size={16} /></button>
                  <button onClick={() => onDelete(item.valuation_id)} className="text-red-600 hover:text-red-900 transition-colors p-1 hover:bg-red-100 rounded"><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && <div className="p-8 text-center text-gray-500">No records found</div>}
      </div>

      {modalOpen && <InventoryModal item={editItem} onClose={onCloseModal} onSaved={() => { onCloseModal(); onRefresh(); }} />}
    </div>
  );
}

// ============ COGS TAB ============
function CogsTab({ data, onAdd, onEdit, onDelete, modalOpen, onCloseModal, editItem, onRefresh }: any) {
  const totalCOGS = data.reduce((s: number, i: any) => s + (i.total_cogs || 0), 0);
  const avgCost = data.length > 0 ? (totalCOGS / data.length).toFixed(0) : 0;
  const latestPeriod = data.length > 0 ? data[0]?.period : 'N/A';
  
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-5 border border-blue-300 shadow-sm hover:shadow-md transition">
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">Periods</p>
          <p className="text-3xl font-bold text-blue-900">{data.length}</p>
          <p className="text-xs text-blue-600 mt-2">COGS entries</p>
        </div>
        <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-lg p-5 border border-red-300 shadow-sm hover:shadow-md transition">
          <p className="text-xs font-semibold text-red-600 uppercase tracking-wider mb-1">Total COGS</p>
          <p className="text-2xl font-bold text-red-900">₹{totalCOGS > 0 ? (totalCOGS / 100000).toFixed(1) : 0}L</p>
          <p className="text-xs text-red-600 mt-2">All periods</p>
        </div>
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-5 border border-purple-300 shadow-sm hover:shadow-md transition">
          <p className="text-xs font-semibold text-purple-600 uppercase tracking-wider mb-1">Avg Cost/Unit</p>
          <p className="text-2xl font-bold text-purple-900">₹{avgCost}</p>
          <p className="text-xs text-purple-600 mt-2">Per period</p>
        </div>
        <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 rounded-lg p-5 border border-cyan-300 shadow-sm hover:shadow-md transition">
          <p className="text-xs font-semibold text-cyan-600 uppercase tracking-wider mb-1">Latest Period</p>
          <p className="text-2xl font-bold text-cyan-900">{latestPeriod}</p>
          <p className="text-xs text-cyan-600 mt-2">Most recent</p>
        </div>
      </div>

      <button
        onClick={onAdd}
        className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold shadow-md hover:shadow-lg transition-all"
      >
        <Plus size={20} /> Add COGS Entry
      </button>

      <div className="bg-white rounded-lg overflow-x-auto border border-gray-200 shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gradient-to-r from-gray-100 to-gray-50 border-b border-gray-300">
            <tr>
              <th className="p-4 text-left font-semibold text-gray-700">Period</th>
              <th className="p-4 text-right font-semibold text-gray-700">Materials (₹)</th>
              <th className="p-4 text-right font-semibold text-gray-700">Labor (₹)</th>
              <th className="p-4 text-right font-semibold text-gray-700">Overhead (₹)</th>
              <th className="p-4 text-right font-semibold text-gray-700">Total COGS (₹)</th>
              <th className="p-4 text-right font-semibold text-gray-700">Units Produced</th>
              <th className="p-4 text-right font-semibold text-gray-700">Cost/Unit (₹)</th>
              <th className="p-4 text-center font-semibold text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {data.map((item: any) => (
              <tr key={item.cogs_entry_id} className="hover:bg-red-50 transition-colors">
                <td className="p-4 font-medium text-gray-700">{item.period}</td>
                <td className="p-4 text-right text-gray-600">{item.direct_materials?.toLocaleString('en-IN')}</td>
                <td className="p-4 text-right text-gray-600">{item.direct_labor?.toLocaleString('en-IN')}</td>
                <td className="p-4 text-right text-gray-600">{item.manufacturing_overhead?.toLocaleString('en-IN')}</td>
                <td className="p-4 text-right font-semibold text-gray-900">{item.total_cogs?.toLocaleString('en-IN')}</td>
                <td className="p-4 text-right text-gray-600">{item.units_produced?.toLocaleString('en-IN')}</td>
                <td className="p-4 text-right text-gray-600">{item.cost_per_unit?.toFixed(2)}</td>
                <td className="p-4 text-center flex gap-2 justify-center">
                  <button onClick={() => onEdit(item)} className="text-blue-600 hover:text-blue-900 transition-colors p-1 hover:bg-blue-100 rounded"><Edit2 size={16} /></button>
                  <button onClick={() => onDelete(item.cogs_entry_id)} className="text-red-600 hover:text-red-900 transition-colors p-1 hover:bg-red-100 rounded"><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && <div className="p-8 text-center text-gray-500">No records found</div>}
      </div>

      {modalOpen && <CogsModal item={editItem} onClose={onCloseModal} onSaved={() => { onCloseModal(); onRefresh(); }} />}
    </div>
  );
}

// ============ ANALYSIS TAB ============
function AnalysisTab({ summary }: any) {
  if (!summary) return <div className="text-center py-8 text-gray-500">Loading analysis...</div>;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
          <p className="text-sm text-blue-600 font-medium">Total Production Costs</p>
          <p className="text-3xl font-bold text-blue-900">₹{summary.total_production_cost?.toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-green-50 rounded-lg p-4 border border-green-200">
          <p className="text-sm text-green-600 font-medium">Total Inventory Value</p>
          <p className="text-3xl font-bold text-green-900">₹{summary.total_inventory_value?.toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
          <p className="text-sm text-purple-600 font-medium">Completed Batches</p>
          <p className="text-3xl font-bold text-purple-900">{summary.completed_batches}</p>
        </div>
      </div>
    </div>
  );
}

// ============ MODALS ============
function ProductionModal({ item, onClose, onSaved }: any) {
  const [form, setForm] = useState(item || { batch_number: '', product_name: '', material_cost: 0, material_qty: 0, labor_hours: 0, labor_cost_per_hour: 0, manufacturing_overhead: 0, status: 'in-progress', completion_percentage: 0 });
  
  const handleSubmit = async (e: any) => {
    e.preventDefault();
    try {
      if (item) await productionCostsService.update(item.production_cost_id, form);
      else await productionCostsService.create(form);
      toast.success(item ? 'Updated' : 'Created');
      onSaved();
    } catch (error: any) {
      toast.error('Failed to save');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-screen overflow-y-auto">
        <h2 className="text-2xl font-bold mb-4">{item ? 'Edit' : 'Add'} Production Cost</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <input type="text" placeholder="Batch #" value={form.batch_number} onChange={(e) => setForm({...form, batch_number: e.target.value})} disabled={!!item} required className="px-3 py-2 border rounded-lg" />
            <input type="text" placeholder="Product" value={form.product_name} onChange={(e) => setForm({...form, product_name: e.target.value})} required className="px-3 py-2 border rounded-lg" />
            <input type="number" placeholder="Material Cost" value={form.material_cost} onChange={(e) => setForm({...form, material_cost: parseFloat(e.target.value)})} className="px-3 py-2 border rounded-lg" />
            <input type="number" placeholder="Material Qty" value={form.material_qty} onChange={(e) => setForm({...form, material_qty: parseFloat(e.target.value)})} className="px-3 py-2 border rounded-lg" />
            <input type="number" placeholder="Labor Hours" value={form.labor_hours} onChange={(e) => setForm({...form, labor_hours: parseFloat(e.target.value)})} className="px-3 py-2 border rounded-lg" />
            <input type="number" placeholder="Labor Cost/Hour" value={form.labor_cost_per_hour} onChange={(e) => setForm({...form, labor_cost_per_hour: parseFloat(e.target.value)})} className="px-3 py-2 border rounded-lg" />
            <input type="number" placeholder="Overhead" value={form.manufacturing_overhead} onChange={(e) => setForm({...form, manufacturing_overhead: parseFloat(e.target.value)})} className="px-3 py-2 border rounded-lg" />
            <input type="number" placeholder="Completion %" value={form.completion_percentage} onChange={(e) => setForm({...form, completion_percentage: parseFloat(e.target.value)})} min="0" max="100" className="px-3 py-2 border rounded-lg" />
            <select value={form.status} onChange={(e) => setForm({...form, status: e.target.value})} className="px-3 py-2 border rounded-lg col-span-2">
              <option value="planned">Planned</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg hover:bg-gray-50">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">{item ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function InventoryModal({ item, onClose, onSaved }: any) {
  const [form, setForm] = useState(item || { item_code: '', item_name: '', category: 'raw_material', quantity_on_hand: 0, unit_cost: 0, valuation_method: 'FIFO' });
  
  const handleSubmit = async (e: any) => {
    e.preventDefault();
    try {
      if (item) await inventoryValuationService.update(item.valuation_id, form);
      else await inventoryValuationService.create(form);
      toast.success(item ? 'Updated' : 'Created');
      onSaved();
    } catch (error: any) {
      toast.error('Failed to save');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-lg max-h-screen overflow-y-auto">
        <h2 className="text-2xl font-bold mb-4">{item ? 'Edit' : 'Add'} Inventory Item</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="text" placeholder="Item Code" value={form.item_code} onChange={(e) => setForm({...form, item_code: e.target.value})} disabled={!!item} required className="w-full px-3 py-2 border rounded-lg" />
          <input type="text" placeholder="Item Name" value={form.item_name} onChange={(e) => setForm({...form, item_name: e.target.value})} required className="w-full px-3 py-2 border rounded-lg" />
          <select value={form.category} onChange={(e) => setForm({...form, category: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
            <option value="raw_material">Raw Material</option>
            <option value="wip">Work In Progress</option>
            <option value="finished_goods">Finished Goods</option>
          </select>
          <input type="number" placeholder="Qty on Hand" value={form.quantity_on_hand} onChange={(e) => setForm({...form, quantity_on_hand: parseFloat(e.target.value)})} className="w-full px-3 py-2 border rounded-lg" />
          <input type="number" placeholder="Unit Cost" value={form.unit_cost} onChange={(e) => setForm({...form, unit_cost: parseFloat(e.target.value)})} step="0.01" className="w-full px-3 py-2 border rounded-lg" />
          <select value={form.valuation_method} onChange={(e) => setForm({...form, valuation_method: e.target.value})} className="w-full px-3 py-2 border rounded-lg">
            <option value="FIFO">FIFO</option>
            <option value="LIFO">LIFO</option>
            <option value="WEIGHTED_AVG">Weighted Average</option>
          </select>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg hover:bg-gray-50">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">{item ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CogsModal({ item, onClose, onSaved }: any) {
  const [form, setForm] = useState(item || { period: '', direct_materials: 0, direct_labor: 0, manufacturing_overhead: 0, units_produced: 0, units_sold: 0 });
  
  const handleSubmit = async (e: any) => {
    e.preventDefault();
    try {
      if (item) await cogsService.update(item.cogs_entry_id, form);
      else await cogsService.create(form);
      toast.success(item ? 'Updated' : 'Created');
      onSaved();
    } catch (error: any) {
      toast.error('Failed to save');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-lg max-h-screen overflow-y-auto">
        <h2 className="text-2xl font-bold mb-4">{item ? 'Edit' : 'Add'} COGS Entry</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="text" placeholder="Period (APR-2024)" value={form.period} onChange={(e) => setForm({...form, period: e.target.value})} disabled={!!item} required className="w-full px-3 py-2 border rounded-lg" />
          <div className="grid grid-cols-2 gap-4">
            <input type="number" placeholder="Materials" value={form.direct_materials} onChange={(e) => setForm({...form, direct_materials: parseFloat(e.target.value)})} className="px-3 py-2 border rounded-lg" />
            <input type="number" placeholder="Labor" value={form.direct_labor} onChange={(e) => setForm({...form, direct_labor: parseFloat(e.target.value)})} className="px-3 py-2 border rounded-lg" />
            <input type="number" placeholder="Overhead" value={form.manufacturing_overhead} onChange={(e) => setForm({...form, manufacturing_overhead: parseFloat(e.target.value)})} className="px-3 py-2 border rounded-lg" />
            <input type="number" placeholder="Units Produced" value={form.units_produced} onChange={(e) => setForm({...form, units_produced: parseFloat(e.target.value)})} className="px-3 py-2 border rounded-lg" />
          </div>
          <input type="number" placeholder="Units Sold" value={form.units_sold} onChange={(e) => setForm({...form, units_sold: parseFloat(e.target.value)})} className="w-full px-3 py-2 border rounded-lg" />
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg hover:bg-gray-50">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">{item ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
