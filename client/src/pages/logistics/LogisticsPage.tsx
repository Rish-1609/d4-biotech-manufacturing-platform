import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import { Truck, RefreshCw, RotateCcw, Map, Package, Eye, Edit, Filter as FilterIcon, ChevronDown, X } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: Truck },
  { id: 'dispatch', label: 'Dispatch', icon: Package },
  { id: 'tracking', label: 'Tracking', icon: RefreshCw },
  { id: 'returns', label: 'Returns', icon: RotateCcw },
  { id: 'routes', label: 'Routes', icon: Map }
];

const LogisticsPage: React.FC = () => {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboard, setDashboard] = useState<any>({});
  const [shipments, setShipments] = useState<any[]>([]);
  const [returns, setReturns] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [routes, setRoutes] = useState<any[]>([]);
  const [readyDispatch, setReadyDispatch] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  // Excel-like filters
  type ColumnFilter = { selectedValues: string[] };
  const [columnFilters, setColumnFilters] = useState<Record<string, ColumnFilter>>({});
  const [openFilterFor, setOpenFilterFor] = useState<string | null>(null);
  const [listSearch, setListSearch] = useState<string>('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  // Modal state
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnForm, setReturnForm] = useState({
    shipment_id: '',
    reason: '',
    customer_notes: '',
    refund_amount: '',
    replacement_needed: false
  });
  const [createLoading, setCreateLoading] = useState(false);

  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [dispatchLoading, setDispatchLoading] = useState(false);
  const [qcBatches, setQCBatches] = useState<any[]>([]);
  const [dispatchForm, setDispatchForm] = useState({
    batch_id: '',
    provider_id: '',
    customer_name: '',
    product_name: '',
    sku_code: '',
    quantity: '',
    priority: 'MEDIUM',
    weight: '',
    size: '',
    ready_date: '',
    estimated_delivery: ''
  });

  const [showViewModal, setShowViewModal] = useState(false);
  const [viewShipment, setViewShipment] = useState<any>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editShipmentForm, setEditShipmentForm] = useState({
    customer_name: '',
    provider_id: '',
    priority: 'MEDIUM',
    weight: '',
    size: '',
    ready_date: '',
    estimated_delivery: '',
    current_location: '',
    status: 'PENDING'
  });
  const [updateLoading, setUpdateLoading] = useState(false);
  const [statusMenuOpenId, setStatusMenuOpenId] = useState<string | null>(null);
  const [showTrackingModal, setShowTrackingModal] = useState(false);
  const [trackingShipment, setTrackingShipment] = useState<any>(null);
  const [showChecklistModal, setShowChecklistModal] = useState(false);
  const [checklistShipment, setChecklistShipment] = useState<any>(null);
  const [checklistForm, setChecklistForm] = useState({
    quality_check_complete: false,
    packaging_complete: false,
    documentation_ready: false,
    payment_received: false,
    customer_approval: false
  });

  useEffect(() => {
    loadAll();
  }, []);

  // Pick default tab from URL, e.g. /production/logistics?tab=dispatch
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    if (tab && ['dashboard', 'dispatch', 'tracking', 'returns', 'routes'].includes(tab)) {
      setActiveTab(tab);
    }
  }, [location.search]);

  const loadAll = async () => {
    setLoading(true);
    await Promise.all([
      loadDashboard(),
      loadShipments(),
      loadReturns(),
      loadProviders(),
      loadRoutes(),
      loadReadyDispatch()
    ]);
    setLoading(false);
  };

  const loadDashboard = async () => {
    try {
      const res = await api.get('/logistics/dashboard');
      setDashboard(res.data.data || {});
    } catch {}
  };

  const loadShipments = async () => {
    try {
      const res = await api.get('/logistics/shipments');
      setShipments(res.data.data || []);
    } catch {}
  };

  const loadReturns = async () => {
    try {
      const res = await api.get('/logistics/returns');
      const data = res.data.data || [];
      setReturns(applyExcelFiltersReturns(data, columnFilters));
    } catch {}
  };

  const loadProviders = async () => {
    try {
      const res = await api.get('/logistics/providers');
      setProviders(res.data.data || []);
    } catch {}
  };

  const loadRoutes = async () => {
    try {
      const res = await api.get('/logistics/routes');
      const data = res.data.data || [];
      setRoutes(applyExcelFiltersRoutes(data, columnFilters));
    } catch {}
  };

  const loadReadyDispatch = async () => {
    try {
      const res = await api.get('/logistics/ready-for-dispatch');
      const data = res.data.data || [];
      setReadyDispatch(applyExcelFiltersDispatch(data, columnFilters));
    } catch {}
  };

  // Filtering helpers
  const getDispatchColumnValue = (s: any, key: string) => {
    switch (key) {
      case 'dispatch.product_name': return s.product_name;
      case 'dispatch.batch_number': return s.batch_number;
      case 'dispatch.customer_name': return s.customer_name;
      case 'dispatch.priority': return s.priority;
      case 'dispatch.ready_date': return s.ready_date ? new Date(s.ready_date).toISOString().substring(0,10) : '';
      case 'dispatch.status': return s.dispatchStatus || 'PENDING (0/5)';
      default: return undefined;
    }
  };
  const applyExcelFiltersDispatch = (data: any[], filters: Record<string, ColumnFilter>) => {
    let result = [...data];
    for (const [key, f] of Object.entries(filters)) {
      if (!key.startsWith('dispatch.')) continue;
      if (!f || f.selectedValues.length === 0) continue;
      result = result.filter(row => {
        const v = getDispatchColumnValue(row, key);
        const str = v === null || v === undefined ? '' : String(v);
        return f.selectedValues.includes(str);
      });
    }
    return result;
  };

  const getReturnColumnValue = (r: any, key: string) => {
    switch (key) {
      case 'returns.return_number': return r.return_number;
      case 'returns.shipment_number': return r.shipment?.shipment_number;
      case 'returns.customer_name': return r.customer_name;
      case 'returns.product_name': return r.product_name;
      case 'returns.reason': return r.reason;
      case 'returns.return_date': return new Date(r.return_date).toISOString().substring(0,10);
      case 'returns.status': return r.status;
      default: return undefined;
    }
  };
  const applyExcelFiltersReturns = (data: any[], filters: Record<string, ColumnFilter>) => {
    let result = [...data];
    for (const [key, f] of Object.entries(filters)) {
      if (!key.startsWith('returns.')) continue;
      if (!f || f.selectedValues.length === 0) continue;
      result = result.filter(row => {
        const v = getReturnColumnValue(row, key);
        const str = v === null || v === undefined ? '' : String(v);
        return f.selectedValues.includes(str);
      });
    }
    return result;
  };

  const getRouteColumnValue = (r: any, key: string) => {
    switch (key) {
      case 'routes.route_name': return r.route_name;
      case 'routes.shipment_number': return r.shipment?.shipment_number;
      case 'routes.stops': return r.stops ? JSON.parse(r.stops).join(', ') : '-';
      case 'routes.status': return r.status;
      case 'routes.created_at': return new Date(r.created_at).toISOString().substring(0,10);
      default: return undefined;
    }
  };
  const applyExcelFiltersRoutes = (data: any[], filters: Record<string, ColumnFilter>) => {
    let result = [...data];
    for (const [key, f] of Object.entries(filters)) {
      if (!key.startsWith('routes.')) continue;
      if (!f || f.selectedValues.length === 0) continue;
      result = result.filter(row => {
        const v = getRouteColumnValue(row, key);
        const str = v === null || v === undefined ? '' : String(v);
        return f.selectedValues.includes(str);
      });
    }
    return result;
  };

  // Close dropdown on outside click
  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (!dropdownRef.current) return;
      if (openFilterFor && !dropdownRef.current.contains(e.target as Node)) {
        setOpenFilterFor(null);
        setListSearch('');
      }
    };
    if (openFilterFor) document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [openFilterFor]);

  const getUniqueValues = (dataset: any[], getter: (row:any, key:string)=>any, key: string): string[] => {
    const setVals = new Set<string>();
    for (const row of dataset) {
      const v = getter(row, key);
      const str = v === null || v === undefined ? '' : String(v);
      setVals.add(str);
    }
    return Array.from(setVals).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  };

  const isFilterActive = (key: string): boolean => {
    const f = columnFilters[key];
    if (!f) return false;
    return (f.selectedValues?.length || 0) > 0;
  };

  const updateColumnFilter = (key: string, updater: (prev?: ColumnFilter) => ColumnFilter) => {
    setColumnFilters(prev => ({ ...prev, [key]: updater(prev[key]) }));
  };

  const clearColumnFilter = (key: string) => {
    setColumnFilters(prev => ({ ...prev, [key]: { selectedValues: [] } }));
  };

  const renderFilterDropdown = (dataset: any[], getter: (row:any, key:string)=>any) => (key: string) => {
    const f = columnFilters[key] || { selectedValues: [] };
    const allValues = getUniqueValues(dataset, getter, key).filter(v => v.toLowerCase().includes(listSearch.toLowerCase()));
    const allChecked = f.selectedValues.length === 0 ? false : allValues.length > 0 && allValues.every(v => f.selectedValues.includes(v));
    return (
      <div ref={dropdownRef} className="absolute z-20 mt-2 w-72 bg-white border border-gray-200 rounded-md shadow-lg p-3 text-sm" role="menu">
        <div className="flex items-center justify-between mb-2">
          <div className="font-medium">Filter</div>
          <button className="text-gray-500 hover:text-gray-700" onClick={() => { setOpenFilterFor(null); setListSearch(''); }} aria-label="Close"><X className="h-4 w-4" /></button>
        </div>
        <div className="mb-2 flex items-center justify-between">
          <div className="text-xs text-gray-600">Filter by values</div>
          <button className="text-xs text-primary-600 hover:underline" onClick={() => clearColumnFilter(key)}>Clear Filter</button>
        </div>
        <div className="mb-2">
          <Input placeholder="Search values" value={listSearch} onChange={e => setListSearch(e.target.value)} className="text-black" />
        </div>
        <div className="max-h-44 overflow-auto border rounded">
          <label className="flex items-center gap-2 px-2 py-1 border-b">
            <input type="checkbox" checked={allChecked} onChange={(e) => {
              if (e.target.checked) {
                updateColumnFilter(key, () => ({ selectedValues: [...allValues] }));
              } else {
                updateColumnFilter(key, () => ({ selectedValues: [] }));
              }
            }} />
            <span>Select All</span>
          </label>
          {allValues.map(v => (
            <label key={v} className="flex items-center gap-2 px-2 py-1">
              <input
                type="checkbox"
                checked={f.selectedValues?.includes(v) || false}
                onChange={(e) => {
                  const selected = new Set(f.selectedValues || []);
                  if (e.target.checked) selected.add(v); else selected.delete(v);
                  updateColumnFilter(key, () => ({ selectedValues: Array.from(selected) }));
                }}
              />
              <span className="truncate" title={v}>{v || '(Blank)'} </span>
            </label>
          ))}
        </div>
        <div className="mt-3 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => { setOpenFilterFor(null); setListSearch(''); }}>Close</Button>
          <Button size="sm" onClick={() => { setOpenFilterFor(null); setListSearch(''); }}>Apply</Button>
        </div>
      </div>
    );
  };

  const openChecklistModal = async (shipment: any) => {
    try {
      setChecklistShipment(shipment);
      const res = await api.get(`/logistics/shipments/${shipment.shipment_id}/checklist`);
      const c = res.data?.data || {};
      setChecklistForm({
        quality_check_complete: !!c.quality_check_complete,
        packaging_complete: !!c.packaging_complete,
        documentation_ready: !!c.documentation_ready,
        payment_received: !!c.payment_received,
        customer_approval: !!c.customer_approval
      });
      setShowChecklistModal(true);
    } catch {
      setChecklistForm({
        quality_check_complete: false,
        packaging_complete: false,
        documentation_ready: false,
        payment_received: false,
        customer_approval: false
      });
      setChecklistShipment(shipment);
      setShowChecklistModal(true);
    }
  };

  const saveChecklist = async () => {
    if (!checklistShipment) return;
    try {
      await api.post(`/logistics/shipments/${checklistShipment.shipment_id}/checklist`, checklistForm);
      toast.success('Checklist updated');
      setShowChecklistModal(false);
      setChecklistShipment(null);
      await Promise.all([loadReadyDispatch(), loadShipments()]);
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Failed to update checklist');
    }
  };

  // Fetch QC batches for dispatch modal
  const loadQCBatches = async () => {
    try {
      const res = await api.get('/qc/batches');
      // Only batches with status COMPLETED and not already dispatched
      const completed = res.data.data?.filter((b: any) => b.status === 'COMPLETED') || [];
      setQCBatches(completed);
    } catch {}
  };

  const handleCreateReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);
    try {
      await api.post('/logistics/returns', returnForm);
      toast.success('Return request created');
      setShowReturnModal(false);
      setReturnForm({
        shipment_id: '',
        reason: '',
        customer_notes: '',
        refund_amount: '',
        replacement_needed: false
      });
      loadReturns();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create return');
    } finally {
      setCreateLoading(false);
    }
  };

  // Open dispatch modal and load QC batches
  const openDispatchModal = () => {
    setShowDispatchModal(true);
    loadQCBatches();
    setDispatchForm({
      batch_id: '',
      provider_id: '',
      customer_name: '',
      product_name: '',
      sku_code: '',
      quantity: '',
      priority: 'MEDIUM',
      weight: '',
      size: '',
      ready_date: '',
      estimated_delivery: ''
    });
  };

  // When batch selected, auto-fill batch info
  useEffect(() => {
    if (!dispatchForm.batch_id) return;
    const batch = qcBatches.find(b => b.batch_id === dispatchForm.batch_id);
    if (batch) {
      setDispatchForm(f => ({
        ...f,
        product_name: batch.product_name,
        sku_code: batch.sku_code,
        quantity: batch.submitted,
        priority: batch.priority || 'MEDIUM',
        ready_date: new Date().toISOString().split('T')[0],
        estimated_delivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      }));
    }
  }, [dispatchForm.batch_id, qcBatches]);

  // Create dispatch (shipment)
  const handleCreateDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setDispatchLoading(true);
    try {
      await api.post('/logistics/shipments', {
        ...dispatchForm,
        quantity: Number(dispatchForm.quantity),
        weight: dispatchForm.weight ? Number(dispatchForm.weight) : null,
        ready_date: dispatchForm.ready_date,
        estimated_delivery: dispatchForm.estimated_delivery
      });
      toast.success('Dispatch created');
      setShowDispatchModal(false);
      loadShipments();
      loadReadyDispatch();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create dispatch');
    } finally {
      setDispatchLoading(false);
    }
  };

  // Handle edit shipment
  const handleEditShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdateLoading(true);
    try {
      const response = await api.patch(`/logistics/shipments/${viewShipment.shipment_id}`, {
        ...editShipmentForm,
        weight: editShipmentForm.weight ? Number(editShipmentForm.weight) : null,
        ready_date: editShipmentForm.ready_date,
        estimated_delivery: editShipmentForm.estimated_delivery
      });
      
      toast.success('Shipment updated successfully');
      setIsEditMode(false);
      
      // Refresh the shipments data
      await loadShipments();
      await loadReadyDispatch();
      
      // Update viewShipment with the latest data from the response
      if (response.data.data) {
        setViewShipment(response.data.data);
        // Also update the editShipmentForm to reflect the new provider data
        setEditShipmentForm(prev => ({
          ...prev,
          provider_id: response.data.data.provider_id || response.data.data.provider?.provider_id || ''
        }));
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update shipment');
    } finally {
      setUpdateLoading(false);
    }
  };

  // View shipment details modal
  const openViewModal = (shipment: any) => {
    setViewShipment(shipment);
    setIsEditMode(false);
    setEditShipmentForm({
      customer_name: shipment.customer_name || '',
      provider_id: shipment.provider_id || shipment.provider?.provider_id || '',
      priority: shipment.priority || 'MEDIUM',
      weight: shipment.weight || '',
      size: shipment.size || '',
      ready_date: shipment.ready_date ? shipment.ready_date.split('T')[0] : '',
      estimated_delivery: shipment.estimated_delivery ? shipment.estimated_delivery.split('T')[0] : '',
      current_location: shipment.current_location || '',
      status: shipment.status || 'PENDING'
    });
    setShowViewModal(true);
  };

  // --- UI ---
  return (
    <div className="space-y-6 w-full max-w-full text-black">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 flex items-center gap-2">
            <Truck className="h-7 w-7 text-blue-600" />
            Logistics & Dispatch
          </h1>
          <p className="text-gray-600 text-base sm:text-sm">
            Manage shipments, returns, providers, and routes
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white shadow-sm rounded-lg">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="h-5 w-5" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {/* Loader */}
          {loading && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
              <p className="mt-2 text-black">Loading logistics data...</p>
            </div>
          )}

          {/* Dashboard Tab */}
          {!loading && activeTab === 'dashboard' && (
            <>
              {/* KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 w-full mb-6">
                <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
                  <div className="text-2xl font-bold text-blue-600">{dashboard.totalShipments ?? 0}</div>
                  <div className="text-sm text-gray-600">Total Shipments</div>
                </div>
                <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
                  <div className="text-2xl font-bold text-cyan-600">{dashboard.inTransit ?? 0}</div>
                  <div className="text-sm text-gray-600">In Transit</div>
                </div>
                <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
                  <div className="text-2xl font-bold text-green-600">{dashboard.delivered ?? 0}</div>
                  <div className="text-sm text-gray-600">Delivered</div>
                </div>
                <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
                  <div className="text-2xl font-bold text-orange-600">{dashboard.returns ?? 0}</div>
                  <div className="text-sm text-gray-600">Returns</div>
                </div>
              </div>
              {/* Revenue & Performance */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
                  <div className="text-gray-600 mb-1">Revenue Metrics</div>
                  <div className="text-2xl font-bold text-green-700">₹{dashboard.revenue ?? 0}</div>
                  <div className="text-xs text-green-600">+12.5% vs last month</div>
                </div>
                <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
                  <div className="text-gray-600 mb-1">Performance Metrics</div>
                  <div className="text-2xl font-bold text-blue-700">{dashboard.avgDelivery ?? '-'} days</div>
                  <div className="text-xs text-green-600">{dashboard.onTimeRate ?? '-'}% On time delivery</div>
                </div>
              </div>
              {/* Providers */}
              <div>
                <div className="mb-2 font-semibold text-gray-700">Logistics Providers</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {providers.map(provider => (
                    <div key={provider.provider_id} className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                      <div className="font-bold text-black">{provider.name}</div>
                      <div className="text-sm text-gray-500">{provider.type}</div>
                      <div className="text-sm text-gray-500">Rating: <span className="text-yellow-600 font-bold">{provider.rating}</span></div>
                      <div className="mt-2">
                        <Badge variant={provider.status === 'AVAILABLE' ? 'success' : provider.status === 'BUSY' ? 'warning' : 'neutral'}>
                          {provider.status}
                        </Badge>
                      </div>
                      <div className="mt-2 text-sm text-gray-600">₹{provider.price_per_trip}/trip</div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Dispatch Tab */}
          {!loading && activeTab === 'dispatch' && (
            <>
              <div className="flex justify-between items-center mb-2">
                <h2 className="text-lg font-semibold text-gray-900">Ready for Dispatch</h2>
                <Button className="bg-blue-600 hover:bg-blue-700" onClick={openDispatchModal}>
                  <Truck className="h-4 w-4 mr-2" />
                  Create Dispatch ({readyDispatch.length})
                </Button>
              </div>
              <div className="bg-white shadow-sm rounded-lg overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      {[
                        { label: 'Product Details', key: 'dispatch.product_name' },
                        { label: 'Batch Info', key: 'dispatch.batch_number' },
                        { label: 'Customer', key: 'dispatch.customer_name' },
                        { label: 'Priority', key: 'dispatch.priority' },
                        { label: 'Specifications', key: '' },
                        { label: 'Ready Date', key: 'dispatch.ready_date' },
                        { label: 'Status', key: 'dispatch.status' },
                      ].map(col => (
                        <th key={col.label} className="px-6 py-3 text-left font-medium text-black relative">
                          <div className="flex items-center gap-2">
                            <span>{col.label}</span>
                            {col.key && (
                              <button
                                type="button"
                                className={`ml-1 inline-flex items-center justify-center rounded border px-1 py-0.5 text-gray-600 hover:bg-gray-100 ${isFilterActive(col.key) ? 'border-primary-500 text-primary-600' : 'border-gray-300'}`}
                                onClick={(e) => { e.stopPropagation(); setOpenFilterFor(prev => prev === col.key ? null : col.key); setListSearch(''); }}
                                aria-label={`Filter ${col.label}`}
                              >
                                <FilterIcon className="h-3.5 w-3.5" />
                                <ChevronDown className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                          {col.key && openFilterFor === col.key && (
                            <div className="absolute left-0">
                              {renderFilterDropdown(readyDispatch, getDispatchColumnValue)(col.key)}
                            </div>
                          )}
                        </th>
                      ))}
                      <th className="px-6 py-3 text-left font-medium text-black">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {readyDispatch.map(shipment => (
                      <tr key={shipment.shipment_id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="font-medium text-black">{shipment.product_name}</div>
                          <div className="text-sm text-gray-500">{shipment.sku_code}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-blue-600 underline">{shipment.batch_number}</span>
                          <div className="text-sm text-gray-500">Qty: {shipment.batch_qty}</div>
                        </td>
                        <td className="px-6 py-4">{shipment.customer_name}</td>
                        <td className="px-6 py-4">
                          <Badge variant={shipment.priority === 'HIGH' ? 'error' : shipment.priority === 'MEDIUM' ? 'warning' : 'neutral'}>
                            {shipment.priority}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-black">
                          Weight: {shipment.weight || '-'}<br />
                          Size: {shipment.size || '-'}
                        </td>
                        <td className="px-6 py-4 text-black">{new Date(shipment.ready_date).toLocaleDateString()}</td>
                        <td className="px-6 py-4">
                          <Badge variant={shipment.dispatchStatus?.startsWith('READY') ? 'success' : shipment.dispatchStatus?.startsWith('IN_PROGRESS') ? 'warning' : 'neutral'}>
                            {shipment.dispatchStatus || 'PENDING (0/5)'}
                          </Badge>
                          {shipment.salesInvoice && (
                            <div className="mt-1 text-xs text-blue-700 font-medium">Invoice: {shipment.salesInvoice.invoice_number}</div>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-800" onClick={() => openViewModal(shipment)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            {/* Generate Invoice appears only when checklist is READY and no invoice exists */}
                            {shipment.dispatchStatus?.startsWith('READY') && (!shipment.salesInvoice) && (
                              <Button
                                size="sm"
                                className="bg-green-600 hover:bg-green-700"
                                onClick={async () => {
                                  try {
                                    // Assume unit price mock for demo; in real UI, prompt user
                                    const unit = Number(prompt('Enter unit price', '100'));
                                    if (!unit) return;
                                    await api.post(`/logistics/shipments/${shipment.shipment_id}/generate-invoice`, { unit_price: unit });
                                    toast.success('Invoice generated');
                                    loadReadyDispatch();
                                  } catch (e: any) {
                                    toast.error(e.response?.data?.message || 'Failed to generate invoice');
                                  }
                                }}
                              >
                                Generate Invoice
                              </Button>
                            )}
                            <Button size="sm" variant="outline" onClick={() => openChecklistModal(shipment)}>
                              Update Checklist
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* --- Create Dispatch Modal --- */}
              {showDispatchModal && (
                <Modal isOpen={showDispatchModal} onClose={() => setShowDispatchModal(false)} title="Create Dispatch" size="lg">
                  <form onSubmit={handleCreateDispatch} className="space-y-4">
                    <Select
                      label="QC Batch"
                      value={dispatchForm.batch_id}
                      onChange={e => setDispatchForm(f => ({ ...f, batch_id: e.target.value }))}
                      options={[
                        { value: '', label: 'Select QC batch...' },
                        ...qcBatches.map(b => ({
                          value: b.batch_id,
                          label: `${b.batch_number} - ${b.product_name} (Qty: ${b.submitted})`
                        }))
                      ]}
                      required
                      className="text-black"
                      labelClassName="text-black"
                    />
                    <Input
                      label="Product Name"
                      value={dispatchForm.product_name}
                      onChange={e => setDispatchForm(f => ({ ...f, product_name: e.target.value }))}
                      required
                      className="text-black"
                      labelClassName="text-black"
                    />
                    <Input
                      label="SKU Code"
                      value={dispatchForm.sku_code}
                      onChange={e => setDispatchForm(f => ({ ...f, sku_code: e.target.value }))}
                      required
                      className="text-black"
                      labelClassName="text-black"
                    />
                    <Input
                      label="Quantity"
                      type="number"
                      value={dispatchForm.quantity}
                      onChange={e => setDispatchForm(f => ({ ...f, quantity: e.target.value }))}
                      required
                      className="text-black"
                      labelClassName="text-black"
                    />
                    <Select
                      label="Provider"
                      value={dispatchForm.provider_id}
                      onChange={e => setDispatchForm(f => ({ ...f, provider_id: e.target.value }))}
                      options={[
                        { value: '', label: 'Select provider...' },
                        ...providers.map(p => ({
                          value: p.provider_id,
                          label: `${p.name} (${p.type})`
                        }))
                      ]}
                      required
                      className="text-black"
                      labelClassName="text-black"
                    />
                    <Input
                      label="Customer Name"
                      value={dispatchForm.customer_name}
                      onChange={e => setDispatchForm(f => ({ ...f, customer_name: e.target.value }))}
                      required
                      className="text-black"
                      labelClassName="text-black"
                    />
                    <Select
                      label="Priority"
                      value={dispatchForm.priority}
                      onChange={e => setDispatchForm(f => ({ ...f, priority: e.target.value }))}
                      options={[
                        { value: 'LOW', label: 'Low' },
                        { value: 'MEDIUM', label: 'Medium' },
                        { value: 'HIGH', label: 'High' }
                      ]}
                      required
                      className="text-black"
                      labelClassName="text-black"
                    />
                    <Input
                      label="Weight"
                      type="number"
                      value={dispatchForm.weight}
                      onChange={e => setDispatchForm(f => ({ ...f, weight: e.target.value }))}
                      className="text-black"
                      labelClassName="text-black"
                    />
                    <Input
                      label="Size"
                      value={dispatchForm.size}
                      onChange={e => setDispatchForm(f => ({ ...f, size: e.target.value }))}
                      className="text-black"
                      labelClassName="text-black"
                    />
                    <Input
                      label="Ready Date"
                      type="date"
                      value={dispatchForm.ready_date}
                      onChange={e => setDispatchForm(f => ({ ...f, ready_date: e.target.value }))}
                      required
                      className="text-black"
                      labelClassName="text-black"
                    />
                    <Input
                      label="Estimated Delivery"
                      type="date"
                      value={dispatchForm.estimated_delivery}
                      onChange={e => setDispatchForm(f => ({ ...f, estimated_delivery: e.target.value }))}
                      required
                      className="text-black"
                      labelClassName="text-black"
                    />
                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="outline" onClick={() => setShowDispatchModal(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" className="bg-blue-600 hover:bg-blue-700" loading={dispatchLoading}>
                        Create Dispatch
                      </Button>
                    </div>
                  </form>
                </Modal>
              )}
              {/* Checklist Modal */}
              {showChecklistModal && checklistShipment && (
                <Modal isOpen={showChecklistModal} onClose={() => setShowChecklistModal(false)} title={`Status Checklist - ${checklistShipment.product_name}`} size="lg">
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm text-gray-700">
                      <div><strong>Product:</strong> {checklistShipment.product_name}</div>
                      <div><strong>Quantity:</strong> {checklistShipment.batch_qty || checklistShipment.quantity}</div>
                      <div><strong>Batch:</strong> {checklistShipment.batch_number}</div>
                      <div><strong>Priority:</strong> {checklistShipment.priority}</div>
                      <div><strong>Customer:</strong> {checklistShipment.customer_name}</div>
                      <div><strong>Ready Date:</strong> {new Date(checklistShipment.ready_date).toLocaleDateString()}</div>
                    </div>

                    <div className="mt-2">
                      {(() => {
                        const count = Object.values(checklistForm).filter(Boolean).length;
                        const pct = (count / 5) * 100;
                        return (
                          <div>
                            <div className="h-2 bg-gray-200 rounded">
                              <div className="h-2 bg-green-500 rounded" style={{ width: `${pct}%` }}></div>
                            </div>
                            <div className="text-xs text-gray-600 mt-1">{count}/5 completed</div>
                          </div>
                        );
                      })()}
                    </div>

                    <div className="space-y-2">
                      {([
                        { key: 'quality_check_complete', label: 'Quality Check Complete' },
                        { key: 'packaging_complete', label: 'Packaging Complete' },
                        { key: 'documentation_ready', label: 'Documentation Ready' },
                        { key: 'payment_received', label: 'Payment Received' },
                        { key: 'customer_approval', label: 'Customer Approval' }
                      ] as any[]).map(item => (
                        <label key={item.key} className="flex items-center justify-between border rounded px-3 py-2">
                          <span className="text-sm text-gray-800">{item.label}</span>
                          <input
                            type="checkbox"
                            className="h-4 w-4"
                            checked={(checklistForm as any)[item.key]}
                            onChange={e => setChecklistForm(prev => ({ ...prev, [item.key]: e.target.checked }))}
                          />
                        </label>
                      ))}
                    </div>

                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => setShowChecklistModal(false)}>Close</Button>
                      <Button className="bg-blue-600 hover:bg-blue-700" onClick={saveChecklist}>Save</Button>
                    </div>
                  </div>
                </Modal>
              )}
              {/* --- View Shipment Modal --- */}
              {showViewModal && viewShipment && (
                <Modal isOpen={showViewModal} onClose={() => setShowViewModal(false)} title="Dispatch Details" size="lg">
                  {!isEditMode ? (
                    <div className="space-y-3">
                      <div className="flex justify-between items-start mb-4">
                        <h3 className="text-lg font-semibold">Shipment Information</h3>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setIsEditMode(true)}
                          className="flex items-center gap-1"
                        >
                          <Edit className="h-4 w-4" />
                          Edit
                        </Button>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div><strong>Shipment Number:</strong> {viewShipment.shipment_number}</div>
                        <div><strong>Status:</strong> <Badge variant={viewShipment.status === 'DELIVERED' ? 'success' : viewShipment.status === 'IN_TRANSIT' ? 'primary' : 'neutral'}>{viewShipment.status}</Badge></div>
                        <div><strong>Product Name:</strong> {viewShipment.product_name}</div>
                        <div><strong>SKU Code:</strong> {viewShipment.sku_code}</div>
                        <div><strong>Batch Number:</strong> {viewShipment.batch_number}</div>
                        <div><strong>Quantity:</strong> {viewShipment.batch_qty || viewShipment.quantity}</div>
                        <div><strong>Customer Name:</strong> {viewShipment.customer_name}</div>
                        <div>
                          <strong>Provider:</strong> {
                            // Show provider name from relation or find in providers array
                            viewShipment.provider?.name || 
                            providers.find(p => p.provider_id === (viewShipment.provider_id || viewShipment.provider?.provider_id))?.name ||
                            (viewShipment.provider_id ? 'Loading...' : '-')
                          }
                        </div>
                        <div><strong>Priority:</strong> <Badge variant={viewShipment.priority === 'HIGH' ? 'error' : viewShipment.priority === 'MEDIUM' ? 'warning' : 'neutral'}>{viewShipment.priority}</Badge></div>
                        <div><strong>Current Location:</strong> {viewShipment.current_location || '-'}</div>
                        <div><strong>Weight:</strong> {viewShipment.weight || '-'}</div>
                        <div><strong>Size:</strong> {viewShipment.size || '-'}</div>
                        <div><strong>Ready Date:</strong> {viewShipment.ready_date ? new Date(viewShipment.ready_date).toLocaleDateString() : '-'}</div>
                        <div><strong>Estimated Delivery:</strong> {viewShipment.estimated_delivery ? new Date(viewShipment.estimated_delivery).toLocaleDateString() : '-'}</div>
                      </div>
                      <div className="mt-4 pt-4 border-t">
                        <div><strong>Dispatched At:</strong> {viewShipment.dispatched_at ? new Date(viewShipment.dispatched_at).toLocaleString() : '-'}</div>
                        {viewShipment.delivered_at && (
                          <div><strong>Delivered At:</strong> {new Date(viewShipment.delivered_at).toLocaleString()}</div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleEditShipment} className="space-y-4">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold">Edit Shipment</h3>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsEditMode(false)}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="submit"
                            loading={updateLoading}
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            Save Changes
                          </Button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Shipment Number</label>
                          <input
                            type="text"
                            value={viewShipment.shipment_number}
                            disabled
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                          <select
                            value={editShipmentForm.status}
                            onChange={e => setEditShipmentForm(f => ({ ...f, status: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="PENDING">Pending</option>
                            <option value="IN_TRANSIT">In Transit</option>
                            <option value="DELIVERED">Delivered</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Product Name</label>
                          <input
                            type="text"
                            value={viewShipment.product_name}
                            disabled
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">SKU Code</label>
                          <input
                            type="text"
                            value={viewShipment.sku_code}
                            disabled
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Customer Name *</label>
                          <input
                            type="text"
                            value={editShipmentForm.customer_name}
                            onChange={e => setEditShipmentForm(f => ({ ...f, customer_name: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Provider *</label>
                          <select
                            value={editShipmentForm.provider_id}
                            onChange={e => setEditShipmentForm(f => ({ ...f, provider_id: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                          >
                            <option value="">Select provider...</option>
                            {providers.map(p => (
                              <option key={p.provider_id} value={p.provider_id}>
                                {p.name} ({p.type}) - ₹{p.price_per_trip}/trip
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                          <select
                            value={editShipmentForm.priority}
                            onChange={e => setEditShipmentForm(f => ({ ...f, priority: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="LOW">Low</option>
                            <option value="MEDIUM">Medium</option>
                            <option value="HIGH">High</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Current Location</label>
                          <input
                            type="text"
                            value={editShipmentForm.current_location}
                            onChange={e => setEditShipmentForm(f => ({ ...f, current_location: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Enter current location"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Weight</label>
                          <input
                            type="number"
                            step="0.1"
                            value={editShipmentForm.weight}
                            onChange={e => setEditShipmentForm(f => ({ ...f, weight: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Weight in kg"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Size</label>
                          <input
                            type="text"
                            value={editShipmentForm.size}
                            onChange={e => setEditShipmentForm(f => ({ ...f, size: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Package size"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Ready Date</label>
                          <input
                            type="date"
                            value={editShipmentForm.ready_date}
                            onChange={e => setEditShipmentForm(f => ({ ...f, ready_date: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Estimated Delivery</label>
                          <input
                            type="date"
                            value={editShipmentForm.estimated_delivery}
                            onChange={e => setEditShipmentForm(f => ({ ...f, estimated_delivery: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                    </form>
                  )}
                </Modal>
              )}
            </>
          )}

          {/* Tracking Tab */}
          {!loading && activeTab === 'tracking' && (
            <>
              <div className="flex justify-between items-center mb-2">
                <h2 className="text-lg font-semibold text-gray-900">Live Shipment Tracking</h2>
                <Button className="bg-blue-600 hover:bg-blue-700" onClick={() => loadShipments()}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh Status
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {shipments.map(shipment => (
                  <div key={shipment.shipment_id} className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 relative">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <div className="font-bold text-blue-700">{shipment.shipment_number}</div>
                        <div className="text-sm text-gray-500">{shipment.customer_name}</div>
                      </div>
                      <Badge variant={shipment.status === 'DELIVERED' ? 'success' : 'primary'}>
                        {shipment.status}
                      </Badge>
                    </div>

                    {/* Progress rail */}
                    <div className="flex items-center justify-between my-3">
                      {['Order Placed','Picked Up','In Transit','Out for Delivery','Delivered'].map((step, idx) => {
                        const statusOrder: Record<string, number> = {
                          PENDING: 0,
                          PICKED_UP: 1,
                          IN_TRANSIT: 2,
                          OUT_FOR_DELIVERY: 3,
                          DELIVERED: 4
                        };
                        const level = statusOrder[shipment.status] ?? 0;
                        const achieved = idx <= level;
                        return (
                          <div key={step} className="flex-1 flex items-center" >
                            <div className={`h-2 w-full rounded ${achieved ? 'bg-green-500' : 'bg-gray-200'}`}></div>
                            {idx < 4 && <div className="w-2"></div>}
                          </div>
                        );
                      })}
                    </div>

                    <div className="mb-2">
                      <div className="font-semibold text-black">Current Location:</div>
                      <div className="text-sm text-gray-600">{shipment.current_location || '-'}</div>
                      <div className="text-sm text-gray-600">Provider: {shipment.provider?.name || '-'}</div>
                    </div>
                    <div className="mb-2">
                      <div className="text-sm text-gray-500">PRODUCTS: {shipment.product_name}</div>
                      <div className="text-sm text-gray-500">QUANTITY: {shipment.quantity}</div>
                    </div>
                    <div className="mb-2">
                      <div className="text-sm text-gray-500">DISPATCHED: {shipment.dispatched_at ? new Date(shipment.dispatched_at).toLocaleDateString() : '-'}</div>
                      <div className="text-sm text-gray-500">EST. DELIVERY: {shipment.estimated_delivery ? new Date(shipment.estimated_delivery).toLocaleDateString() : '-'}</div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => { setTrackingShipment(shipment); setShowTrackingModal(true); }}>
                        Track Details
                      </Button>
                      <div className="relative">
                        <Button variant="outline" size="sm" onClick={() => setStatusMenuOpenId(prev => prev === shipment.shipment_id ? null : shipment.shipment_id)}>
                          Update Status
                        </Button>
                        {statusMenuOpenId === shipment.shipment_id && (
                          <div className="absolute z-10 mt-1 right-0 bg-white border border-gray-200 rounded shadow-md w-40">
                            {['PICKED_UP','IN_TRANSIT','OUT_FOR_DELIVERY','DELIVERED'].map(s => (
                              <button
                                key={s}
                                onClick={async () => {
                                  try {
                                    await api.patch(`/logistics/shipments/${shipment.shipment_id}/status`, { status: s, location: shipment.current_location || null });
                                    setStatusMenuOpenId(null);
                                    loadShipments();
                                    toast.success('Status updated');
                                  } catch (e: any) {
                                    toast.error(e.response?.data?.message || 'Failed to update status');
                                  }
                                }}
                                className="block w-full text-left px-3 py-2 text-sm hover:bg-gray-50"
                              >
                                {s.replaceAll('_',' ')}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Tracking details modal */}
              {showTrackingModal && trackingShipment && (
                <Modal isOpen={showTrackingModal} onClose={() => setShowTrackingModal(false)} title={`Tracking: ${trackingShipment.shipment_number}`}>
                  <div className="space-y-3 max-h-[60vh] overflow-auto">
                    {(trackingShipment.tracking || []).sort((a:any,b:any)=> new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).map((t:any) => (
                      <div key={t.tracking_id} className="border rounded p-3">
                        <div className="flex justify-between text-sm">
                          <span className="font-medium">{t.status}</span>
                          <span className="text-gray-500">{new Date(t.timestamp).toLocaleString()}</span>
                        </div>
                        {t.location && <div className="text-gray-600 text-sm mt-1">Location: {t.location}</div>}
                      </div>
                    ))}
                    {(!trackingShipment.tracking || trackingShipment.tracking.length === 0) && (
                      <div className="text-sm text-gray-500">No tracking updates yet.</div>
                    )}
                  </div>
                </Modal>
              )}
            </>
          )}

          {/* Returns Tab */}
          {!loading && activeTab === 'returns' && (
            <>
              <div className="flex justify-between items-center mb-2">
                <h2 className="text-lg font-semibold text-gray-900">Returns Management</h2>
                <Button className="bg-orange-500 hover:bg-orange-600" onClick={() => setShowReturnModal(true)}>
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Create Return
                </Button>
              </div>
              <div className="bg-white shadow-sm rounded-lg overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      {[
                        { label: 'Return ID', key: 'returns.return_number' },
                        { label: 'Shipment', key: 'returns.shipment_number' },
                        { label: 'Customer', key: 'returns.customer_name' },
                        { label: 'Product', key: 'returns.product_name' },
                        { label: 'Reason', key: 'returns.reason' },
                        { label: 'Return Date', key: 'returns.return_date' },
                        { label: 'Status', key: 'returns.status' },
                      ].map(col => (
                        <th key={col.label} className="px-6 py-3 text-left font-medium text-black relative">
                          <div className="flex items-center gap-2">
                            <span>{col.label}</span>
                            <button
                              type="button"
                              className={`ml-1 inline-flex items-center justify-center rounded border px-1 py-0.5 text-gray-600 hover:bg-gray-100 ${isFilterActive(col.key) ? 'border-primary-500 text-primary-600' : 'border-gray-300'}`}
                              onClick={(e) => { e.stopPropagation(); setOpenFilterFor(prev => prev === col.key ? null : col.key); setListSearch(''); }}
                              aria-label={`Filter ${col.label}`}
                            >
                              <FilterIcon className="h-3.5 w-3.5" />
                              <ChevronDown className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {openFilterFor === col.key && (
                            <div className="absolute left-0">
                              {renderFilterDropdown(returns, getReturnColumnValue)(col.key)}
                            </div>
                          )}
                        </th>
                      ))}
                      <th className="px-6 py-3 text-left font-medium text-black">Refund Amount</th>
                      <th className="px-6 py-3 text-left font-medium text-black">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {returns.map(ret => (
                      <tr key={ret.return_id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <a href="#" className="text-blue-600 underline">{ret.return_number}</a>
                        </td>
                        <td className="px-6 py-4">{ret.shipment?.shipment_number}</td>
                        <td className="px-6 py-4">{ret.customer_name}</td>
                        <td className="px-6 py-4">{ret.product_name}</td>
                        <td className="px-6 py-4">
                          <Badge variant={ret.reason === 'DEFECTIVE' ? 'error' : 'warning'}>
                            {ret.reason}
                          </Badge>
                        </td>
                        <td className="px-6 py-4">{new Date(ret.return_date).toLocaleDateString()}</td>
                        <td className="px-6 py-4">
                          <Badge variant={ret.status === 'PROCESSING' ? 'primary' : ret.status === 'COMPLETED' ? 'success' : 'neutral'}>
                            {ret.status}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-green-700 font-bold">₹{ret.refund_amount}</td>
                        <td className="px-6 py-4">
                          <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-800">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" className="text-green-600 hover:text-green-800">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Create Return Modal */}
              {showReturnModal && (
                <Modal isOpen={showReturnModal} onClose={() => setShowReturnModal(false)} title="Create Return Request">
                  {createLoading ? (
                    <div className="flex flex-col items-center justify-center py-8">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mb-4"></div>
                      <p className="text-gray-600">Creating return...</p>
                      <p className="text-sm text-gray-500 mt-2">Please wait while we process your request</p>
                    </div>
                  ) : (
                    <form onSubmit={handleCreateReturn} className="space-y-4">
                      <Select
                        label="Shipment ID"
                        value={returnForm.shipment_id}
                        onChange={e => setReturnForm(f => ({ ...f, shipment_id: e.target.value }))}
                        options={[
                          { value: '', label: 'Select shipment...' },
                          ...shipments.map(s => ({
                            value: s.shipment_id,
                            label: s.shipment_number
                          }))
                        ]}
                        required
                        className="text-black"
                        labelClassName="text-black"
                      />
                      <Select
                        label="Return Type"
                        value={returnForm.reason}
                        onChange={e => setReturnForm(f => ({ ...f, reason: e.target.value }))}
                        options={[
                          { value: '', label: 'Select reason...' },
                          { value: 'DEFECTIVE', label: 'Defective Product' },
                          { value: 'DAMAGED', label: 'Damaged in Transit' },
                          { value: 'WRONG_ITEM', label: 'Wrong Item Sent' }
                        ]}
                        required
                        className="text-black"
                        labelClassName="text-black"
                      />
                      <Input
                        label="Return Reason"
                        value={returnForm.customer_notes}
                        onChange={e => setReturnForm(f => ({ ...f, customer_notes: e.target.value }))}
                        textarea
                        className="text-black"
                        labelClassName="text-black"
                      />
                      <Input
                        label="Refund Amount"
                        type="number"
                        value={returnForm.refund_amount}
                        onChange={e => setReturnForm(f => ({ ...f, refund_amount: e.target.value }))}
                        className="text-black"
                        labelClassName="text-black"
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={returnForm.replacement_needed}
                          onChange={e => setReturnForm(f => ({ ...f, replacement_needed: e.target.checked }))}
                        />
                        <label>Replacement Needed</label>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setShowReturnModal(false)}>
                          Cancel
                        </Button>
                        <Button type="submit" className="bg-orange-500 hover:bg-orange-600">
                          Create Return
                        </Button>
                      </div>
                    </form>
                  )}
                </Modal>
              )}
            </>
          )}

          {/* Routes Tab */}
          {!loading && activeTab === 'routes' && (
            <>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">Routes Management</h2>
              <div className="bg-white shadow-sm rounded-lg overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      {[
                        { label: 'Route Name', key: 'routes.route_name' },
                        { label: 'Shipment', key: 'routes.shipment_number' },
                        { label: 'Stops', key: 'routes.stops' },
                        { label: 'Status', key: 'routes.status' },
                        { label: 'Created At', key: 'routes.created_at' },
                      ].map(col => (
                        <th key={col.label} className="px-6 py-3 text-left font-medium text-black relative">
                          <div className="flex items-center gap-2">
                            <span>{col.label}</span>
                            <button
                              type="button"
                              className={`ml-1 inline-flex items-center justify-center rounded border px-1 py-0.5 text-gray-600 hover:bg-gray-100 ${isFilterActive(col.key) ? 'border-primary-500 text-primary-600' : 'border-gray-300'}`}
                              onClick={(e) => { e.stopPropagation(); setOpenFilterFor(prev => prev === col.key ? null : col.key); setListSearch(''); }}
                              aria-label={`Filter ${col.label}`}
                            >
                              <FilterIcon className="h-3.5 w-3.5" />
                              <ChevronDown className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {openFilterFor === col.key && (
                            <div className="absolute left-0">
                              {renderFilterDropdown(routes, getRouteColumnValue)(col.key)}
                            </div>
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {routes.map(route => (
                      <tr key={route.route_id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">{route.route_name}</td>
                        <td className="px-6 py-4">{route.shipment?.shipment_number}</td>
                        <td className="px-6 py-4">{route.stops ? JSON.parse(route.stops).join(', ') : '-'}</td>
                        <td className="px-6 py-4">
                          <Badge variant={route.status === 'ACTIVE' ? 'primary' : 'success'}>
                            {route.status}
                          </Badge>
                        </td>
                        <td className="px-6 py-4">{new Date(route.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default LogisticsPage;
