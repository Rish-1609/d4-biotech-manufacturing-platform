import React, { useEffect, useRef, useState } from 'react';
import api from '../../services/api';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import { Edit, Calendar, Plus, Filter as FilterIcon, ChevronDown, X } from 'lucide-react';
import { customerService } from '../../services/customerService';

const priorityOptions = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'URGENT', label: 'Urgent' }
];

const statusOptions = [
  { value: 'PLANNED', label: 'Planned' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' }
];

const ProductionOrders: React.FC = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [allOrders, setAllOrders] = useState<any[]>([]);
  const [boms, setBOMs] = useState<any[]>([]);
  const [equipment, setEquipment] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showChangeRequestsModal, setShowChangeRequestsModal] = useState(false);
  const [editOrder, setEditOrder] = useState<any>(null);
  const [scheduleOrder, setScheduleOrder] = useState<any>(null);
  const [changeRequests, setChangeRequests] = useState<any[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const [orderForm, setOrderForm] = useState({
    order_number: '',
    sku_product: '',
    customer_id: '',
    customer_name: '',
    quantity: '',
    priority: 'MEDIUM',
    due_date: '',
    attachments: [] as string[],
    notes: '',
    justification: '',
    created_by: 'system'
  });

  const [editForm, setEditForm] = useState({
    status: '',
    due_date: '',
    priority: ''
  });

  const [scheduleForm, setScheduleForm] = useState({
    quantity: '',
    equipment_id: '',
    equipment_ids: [] as string[],
    operators: [] as string[],
    scheduled_date: '',
    time_from: '',
    time_to: '',
    production_planned_qty: ''
  });

  const [customers, setCustomers] = useState<any[]>([]);

  // Excel-like column filters & sorting
  type ColumnFilter = { selectedValues: string[] };
  const [columnFilters, setColumnFilters] = useState<Record<string, ColumnFilter>>({});
  const [openFilterFor, setOpenFilterFor] = useState<string | null>(null);
  const [listSearch, setListSearch] = useState<string>('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const [sortBy, setSortBy] = useState<string>('order_number');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    loadOrders();
    loadBOMs();
    loadEquipment();
    loadCustomers();
    loadChangeRequests();
  }, []);

  const loadOrders = async () => {
    try {
      const res = await api.get('/production/orders');
      const data = res.data.data || [];
      setAllOrders(data);
      setOrders(applySort(applyExcelFilters(data, columnFilters), sortBy, sortOrder));
    } catch (error) {
      console.error('Error loading orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadBOMs = async () => {
    try {
      const res = await api.get('/production/bom');
      setBOMs(res.data.data || []);
    } catch (error) {
      console.error('Error loading BOMs:', error);
    }
  };

  const loadEquipment = async () => {
    try {
      const res = await api.get('/production/equipment');
      setEquipment(res.data.data || []);
    } catch (error) {
      console.error('Error loading equipment:', error);
    }
  };

  const loadCustomers = async () => {
    try {
      const list = await customerService.list({});
      setCustomers(list);
    } catch (e) {
      // noop
    }
  };

  const loadChangeRequests = async () => {
    try {
      const res = await api.get('/production/change-requests');
      setChangeRequests(res.data.data || []);
    } catch (error) {
      console.error('Error loading change requests:', error);
    }
  };

  const handleApproveChangeRequest = async (changeRequestId: string) => {
    try {
      await api.put(`/production/change-requests/${changeRequestId}/approve`);
      loadChangeRequests();
      loadOrders();
      alert('Change request approved successfully');
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.message || error.message}`);
    }
  };

  const handleRejectChangeRequest = async (changeRequestId: string, reason: string) => {
    try {
      await api.put(`/production/change-requests/${changeRequestId}/reject`, { rejection_reason: reason });
      loadChangeRequests();
      alert('Change request rejected successfully');
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.message || error.message}`);
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = { ...orderForm };
      if (!payload.order_number) delete payload.order_number; // let server auto-generate if empty
      await api.post('/production/orders', payload);
      setShowOrderModal(false);
      setOrderForm({
        order_number: '',
        sku_product: '',
        customer_id: '',
        customer_name: '',
        quantity: '',
        priority: 'MEDIUM',
        due_date: '',
        attachments: [],
        notes: '',
        justification: '',
        created_by: 'system'
      });
      loadOrders();
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.message || error.message}`);
    }
  };

  const handleEditOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put(`/production/orders/${editOrder.order_id}`, editForm);
      setShowEditModal(false);
      setEditOrder(null);
      loadOrders();
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.message || error.message}`);
    }
  };

  const handleScheduleJob = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = { ...scheduleForm };
      
      // Validate required fields before sending
      if (!payload.equipment_ids || payload.equipment_ids.length === 0) {
        alert('Please select at least one equipment.');
        return;
      }
      if (!payload.scheduled_date) {
        alert('Please select a scheduled date.');
        return;
      }
      if (!payload.time_from || !payload.time_to) {
        alert('Please enter start and end time.');
        return;
      }
      if (!payload.quantity || isNaN(parseInt(payload.quantity))) {
        alert('Please enter a valid quantity.');
        return;
      }

      // Send equipment_ids array and also set equipment_id for backward compatibility
      payload.equipment_id = payload.equipment_ids[0];
      
      // Remove empty arrays
      if (!payload.operators || payload.operators.length === 0) delete payload.operators;

      await api.post(`/production/orders/${scheduleOrder.order_id}/schedule`, payload);
      setShowScheduleModal(false);
      setScheduleOrder(null);
      setScheduleForm({
        quantity: '',
        equipment_id: '',
        equipment_ids: [],
        operators: [],
        scheduled_date: '',
        time_from: '',
        time_to: '',
        production_planned_qty: ''
      });
      loadOrders();
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.message || error.message}`);
    }
  };

  const openEditModal = (order: any) => {
    setEditOrder(order);
    setEditForm({
      status: order.status,
      due_date: order.due_date.split('T')[0],
      priority: order.priority
    });
    setShowEditModal(true);
  };

  const openScheduleModal = (order: any) => {
    setScheduleOrder(order);
    setScheduleForm({
      quantity: order.quantity.toString(),
      equipment_id: '',
      equipment_ids: [],
      operators: [],
      scheduled_date: '',
      time_from: '',
      time_to: '',
      production_planned_qty: order.quantity.toString()
    });
    setShowScheduleModal(true);
  };

  // Helpers for Excel-like filter/sort
  const getColumnValue = (o: any, key: string): string | number | null | undefined => {
    switch (key) {
      case 'order_number':
        return o.order_number;
      case 'product':
        return o.finished_good?.product_name || o.sku_product;
      case 'customer_name':
        return o.customer_name;
      case 'job':
        return (o.jobs && o.jobs[0]?.job_number) || '';
      case 'quantity':
        return o.quantity;
      case 'priority':
        return o.priority;
      case 'due_date':
        return o.due_date?.substring(0,10);
      case 'status':
        return o.status;
      default:
        return undefined;
    }
  };

  const applyExcelFilters = (data: any[], filters: Record<string, ColumnFilter>): any[] => {
    let result = [...data];
    for (const [key, f] of Object.entries(filters)) {
      if (!f || f.selectedValues.length === 0) continue;
      result = result.filter(row => {
        const v = getColumnValue(row, key);
        const str = v === null || v === undefined ? '' : String(v);
        return f.selectedValues.includes(str);
      });
    }
    return result;
  };

  const applySort = (data: any[], key: string, order: 'asc' | 'desc'): any[] => {
    const sorted = [...data].sort((a, b) => {
      const va = getColumnValue(a, key);
      const vb = getColumnValue(b, key);
      const na = typeof va === 'number' ? va : Number(va);
      const nb = typeof vb === 'number' ? vb : Number(vb);
      const bothNumbers = !isNaN(na) && !isNaN(nb);
      if (bothNumbers) return na - nb;
      const sa = va === null || va === undefined ? '' : String(va);
      const sb = vb === null || vb === undefined ? '' : String(vb);
      return sa.localeCompare(sb, undefined, { numeric: true, sensitivity: 'base' });
    });
    return order === 'asc' ? sorted : sorted.reverse();
  };

  // recompute on filter/sort changes
  useEffect(() => {
    const filtered = applyExcelFilters(allOrders, columnFilters);
    const sorted = applySort(filtered, sortBy, sortOrder);
    setOrders(sorted);
  }, [allOrders, columnFilters, sortBy, sortOrder]);

  // dropdown helpers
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

  const getUniqueValues = (key: string): string[] => {
    const setVals = new Set<string>();
    for (const o of allOrders) {
      const v = getColumnValue(o, key);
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

  const renderFilterDropdown = (key: string) => {
    const f = columnFilters[key] || { selectedValues: [] };
    const allValues = getUniqueValues(key).filter(v => v.toLowerCase().includes(listSearch.toLowerCase()));
    const allChecked = f.selectedValues.length === 0 ? false : allValues.length > 0 && allValues.every(v => f.selectedValues.includes(v));

    return (
      <div ref={dropdownRef} className="absolute z-20 mt-2 w-72 bg-white border border-gray-200 rounded-md shadow-lg p-3 text-sm" role="menu">
        <div className="flex items-center justify-between mb-2">
          <div className="font-medium">Filter</div>
          <button className="text-gray-500 hover:text-gray-700" onClick={() => { setOpenFilterFor(null); setListSearch(''); }} aria-label="Close"><X className="h-4 w-4" /></button>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-3">
          <Button variant="outline" size="sm" onClick={() => { setSortBy(key); setSortOrder('asc'); setOpenFilterFor(null); }}>Sort Ascending</Button>
          <Button variant="outline" size="sm" onClick={() => { setSortBy(key); setSortOrder('desc'); setOpenFilterFor(null); }}>Sort Descending</Button>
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
              <span className="truncate" title={v}>{v || '(Blank)'}</span>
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

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'URGENT': return <Badge variant="error">URGENT</Badge>;
      case 'HIGH': return <Badge variant="warning">HIGH</Badge>;
      case 'MEDIUM': return <Badge variant="primary">MEDIUM</Badge>;
      case 'LOW': return <Badge variant="neutral">LOW</Badge>;
      default: return <Badge variant="neutral">{priority}</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'COMPLETED': return <Badge variant="success">COMPLETED</Badge>;
      case 'IN_PROGRESS': return <Badge variant="primary">IN PROGRESS</Badge>;
      case 'PLANNED': return <Badge variant="neutral">PLANNED</Badge>;
      case 'CANCELLED': return <Badge variant="error">CANCELLED</Badge>;
      default: return <Badge variant="neutral">{status}</Badge>;
    }
  };

  function predictNextOrderNumber(list: any[]): string {
    const last = [...list].sort((a,b)=> (a.order_number||'').localeCompare(b.order_number||'', undefined, { numeric: true })).pop();
    const m = last?.order_number?.match(/^(ORD-)(\d+)$/);
    if (m) {
      const num = String(Number(m[2]) + 1).padStart(m[2].length, '0');
      return `${m[1]}${num}`;
    }
    return 'ORD-00001';
  }

  return (
    <div className="space-y-6 w-full max-w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Production Orders</h1>
          <p className="text-gray-600 text-base sm:text-sm">Manage production orders and scheduling</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 w-full sm:w-auto">
          <Button onClick={() => setShowChangeRequestsModal(true)} className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700">
            <Edit className="h-4 w-4 mr-2" />
            Change Requests
          </Button>
          <Button onClick={() => setShowOrderModal(true)} className="w-full sm:w-auto bg-green-600 hover:bg-green-700">
            <Plus className="h-4 w-4 mr-2" />
            New Order
          </Button>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white shadow-sm rounded-lg overflow-x-auto w-full">
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-2 text-black">Loading orders...</p>
          </div>
        ) : (
          <div className="min-w-[700px] sm:min-w-0 w-full">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {[
                    { label: 'Order Number', key: 'order_number' },
                    { label: 'SKU/Product', key: 'product' },
                    { label: 'Customer Name', key: 'customer_name' },
                    { label: 'Job ID', key: 'job' },
                    { label: 'Quantity', key: 'quantity' },
                    { label: 'Priority', key: 'priority' },
                    { label: 'Due Date', key: 'due_date' },
                    { label: 'Status', key: 'status' },
                  ].map(col => (
                    <th key={col.key} className="px-6 py-3 text-left font-medium text-black relative">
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
                          {renderFilterDropdown(col.key)}
                        </div>
                      )}
                    </th>
                  ))}
                  <th className="px-6 py-3 text-left font-medium text-black">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {orders.map((order) => (
                  <tr key={order.order_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-black font-medium">{order.order_number}</td>
                    <td className="px-6 py-4 text-black">{order.finished_good?.product_name || order.sku_product}</td>
                    <td className="px-6 py-4 text-black">{order.customer_name}</td>
                    <td className="px-6 py-4 text-black">{(order.jobs && order.jobs[0]?.job_number) || '-'}</td>
                    <td className="px-6 py-4 text-black">{order.quantity}</td>
                    <td className="px-6 py-4">{getPriorityBadge(order.priority)}</td>
                    <td className="px-6 py-4 text-black">{new Date(order.due_date).toLocaleDateString()}</td>
                    <td className="px-6 py-4">{getStatusBadge(order.status)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditModal(order)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openScheduleModal(order)}
                          className="text-green-600 hover:text-green-800"
                          disabled={order.status === 'COMPLETED' || order.status === 'CANCELLED'}
                        >
                          <Calendar className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Order Modal */}
      {showOrderModal && (
        <Modal isOpen={showOrderModal} onClose={() => setShowOrderModal(false)} title="Create Production Order">
          <form onSubmit={handleCreateOrder} className="space-y-4">
            <Input
              label="Order Number (optional)"
              value={orderForm.order_number}
              onChange={e => setOrderForm(f => ({ ...f, order_number: e.target.value }))}
              placeholder={predictNextOrderNumber(orders)}
              className="text-black"
              labelClassName="text-black"
            />
            <Select
              label="SKU/Product *"
              value={orderForm.sku_product}
              onChange={e => setOrderForm(f => ({ ...f, sku_product: e.target.value }))}
              options={[
                { value: '', label: 'Select Product' },
                ...boms.map(bom => ({
                  value: bom.finished_good_id,
                  label: `${bom.finished_good?.product_name} (v${bom.version})`
                }))
              ]}
              required
              className="text-black"
              labelClassName="text-black"
            />
            <Select
              label="Customer *"
              value={orderForm.customer_id}
              onChange={e => {
                const id = e.target.value;
                const customer = customers.find(c => c.customer_id === id);
                setOrderForm(f => ({ ...f, customer_id: id, customer_name: customer?.name || '' }));
              }}
              options={[{ value: '', label: 'Select Customer' }, ...customers.map(c => ({ value: c.customer_id, label: c.name }))]}
              required
              className="text-black"
              labelClassName="text-black"
            />
            <Input
              label="Quantity *"
              type="number"
              min="1"
              value={orderForm.quantity}
              onChange={e => setOrderForm(f => ({ ...f, quantity: e.target.value }))}
              required
              className="text-black"
              labelClassName="text-black"
            />
            <Select
              label="Priority"
              value={orderForm.priority}
              onChange={e => setOrderForm(f => ({ ...f, priority: e.target.value }))}
              options={priorityOptions}
              className="text-black"
              labelClassName="text-black"
            />
            <Input
              label="Due Date *"
              type="date"
              value={orderForm.due_date}
              onChange={e => setOrderForm(f => ({ ...f, due_date: e.target.value }))}
              required
              className="text-black"
            />
            
            {/* New fields as per data model */}
            <div>
              <label className="block text-sm font-medium text-black mb-1">
                Attachments (PDF, DOCX, XLSX)
              </label>
              <input
                type="file"
                multiple
                accept=".pdf,.docx,.xlsx,.doc,.xls"
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  setSelectedFiles(files);
                  setOrderForm(f => ({ ...f, attachments: files.map(file => file.name) }));
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
              {selectedFiles.length > 0 && (
                <div className="mt-2 text-sm text-gray-600">
                  Selected: {selectedFiles.map(f => f.name).join(', ')}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-black mb-1">
                Notes (max 250 characters)
              </label>
              <textarea
                value={orderForm.notes}
                onChange={e => setOrderForm(f => ({ ...f, notes: e.target.value.slice(0, 250) }))}
                placeholder="Optional notes about the production order..."
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-black"
              />
              <div className="text-xs text-gray-500 mt-1">
                {orderForm.notes.length}/250 characters
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-black mb-1">
                Justification for Change Request
              </label>
              <textarea
                value={orderForm.justification}
                onChange={e => setOrderForm(f => ({ ...f, justification: e.target.value }))}
                placeholder="Reason for creating this production order..."
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-black"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowOrderModal(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-green-600 hover:bg-green-700">
                Create Order
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Order Modal */}
      {showEditModal && editOrder && (
        <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Edit Production Order">
          <form onSubmit={handleEditOrder} className="space-y-4">
            <Select
              label="Status"
              value={editForm.status}
              onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))}
              options={statusOptions}
              className="text-black"
              labelClassName="text-black"
            />
            <Select
              label="Priority"
              value={editForm.priority}
              onChange={e => setEditForm(f => ({ ...f, priority: e.target.value }))}
              options={priorityOptions}
              className="text-black"
              labelClassName="text-black"
            />
            <Input
              label="Due Date"
              type="date"
              value={editForm.due_date}
              onChange={e => setEditForm(f => ({ ...f, due_date: e.target.value }))}
              className="text-black"
              labelClassName="text-black"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                Update Order
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Schedule Job Modal */}
      {showScheduleModal && scheduleOrder && (
        <Modal isOpen={showScheduleModal} onClose={() => setShowScheduleModal(false)} title="Schedule Job" size="lg">
          <form onSubmit={handleScheduleJob} className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-lg mb-4">
              <h3 className="font-semibold text-black">Order Details</h3>
              <p className="text-black">Order: {scheduleOrder.order_number}</p>
              <p className="text-black">Product: {scheduleOrder.finished_good?.product_name}</p>
              <p className="text-black">Customer: {scheduleOrder.customer_name}</p>
              <p className="text-black">Total Quantity: {scheduleOrder.quantity}</p>
            </div>
            
            <Input
              label="Production Quantity *"
              type="number"
              min="1"
              max={scheduleOrder.quantity}
              value={scheduleForm.quantity}
              onChange={e => setScheduleForm(f => ({ ...f, quantity: e.target.value, production_planned_qty: e.target.value }))}
              required
              className="text-black"
              labelClassName="text-black"
            />
            
            <MultiSelect
              label="Equipment *"
              options={equipment.map(eq => ({ value: eq.equipment_id, label: `${eq.equipment_name} (${eq.equipment_code})` }))}
              values={scheduleForm.equipment_ids}
              placeholder={scheduleForm.equipment_ids.length ? `${scheduleForm.equipment_ids.length} selected` : 'Select equipment'}
              onChange={(vals) => setScheduleForm(f => ({ ...f, equipment_ids: vals }))}
            />

            <div>
              <div className="text-sm font-medium text-black mb-1">Operators (comma-separated)</div>
              <Input
                value={scheduleForm.operators.join(', ')}
                onChange={e => setScheduleForm(f => ({ ...f, operators: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }))}
                placeholder="e.g., John, Asha, Kumar"
                className="text-black"
                labelClassName="text-black"
              />
            </div>
            
            <Input
              label="Scheduled Date *"
              type="date"
              value={scheduleForm.scheduled_date}
              onChange={e => setScheduleForm(f => ({ ...f, scheduled_date: e.target.value }))}
              required
              className="text-black"
              labelClassName="text-black"
            />
            
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Start Time *"
                type="time"
                value={scheduleForm.time_from}
                onChange={e => setScheduleForm(f => ({ ...f, time_from: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="End Time *"
                type="time"
                value={scheduleForm.time_to}
                onChange={e => setScheduleForm(f => ({ ...f, time_to: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
            </div>
            
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowScheduleModal(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-green-600 hover:bg-green-700">
                Schedule Job
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Change Requests Modal */}
      {showChangeRequestsModal && (
        <Modal 
          isOpen={showChangeRequestsModal} 
          onClose={() => setShowChangeRequestsModal(false)} 
          title="Production Order Change Requests"
        >
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {changeRequests.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No change requests found
              </div>
            ) : (
              changeRequests.map((request) => (
                <div key={request.change_id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-black">
                        {request.request_type} Request
                      </span>
                      <Badge 
                        variant={
                          request.status === 'PENDING' ? 'neutral' :
                          request.status === 'APPROVED' ? 'success' : 'error'
                        }
                      >
                        {request.status}
                      </Badge>
                    </div>
                    <span className="text-sm text-gray-500">
                      {new Date(request.requested_at).toLocaleDateString()}
                    </span>
                  </div>
                  
                  <div className="text-sm text-gray-600 mb-2">
                    Requested by: {request.requested_by}
                  </div>
                  
                  {request.justification && (
                    <div className="text-sm text-gray-700 mb-2">
                      <strong>Justification:</strong> {request.justification}
                    </div>
                  )}
                  
                  <div className="text-sm text-gray-700 mb-3">
                    <strong>Changes:</strong>
                    <pre className="bg-gray-50 p-2 rounded mt-1 text-xs overflow-x-auto">
                      {JSON.stringify(JSON.parse(request.requested_changes), null, 2)}
                    </pre>
                  </div>
                  
                  {request.status === 'PENDING' && (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleApproveChangeRequest(request.change_id)}
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const reason = prompt('Enter rejection reason:');
                          if (reason) handleRejectChangeRequest(request.change_id, reason);
                        }}
                        className="bg-red-600 hover:bg-red-700 text-white"
                      >
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ProductionOrders;

type MultiOption = { value: string; label: string };
const MultiSelect: React.FC<{ label?: string; options: MultiOption[]; values: string[]; placeholder?: string; onChange: (values: string[]) => void }>
  = ({ label, options, values, placeholder, onChange }) => {
  const [open, setOpen] = useState(false);
  const toggle = (val: string) => {
    const set = new Set(values);
    if (set.has(val)) set.delete(val); else set.add(val);
    onChange(Array.from(set));
  };
  const selectedLabels = options.filter(o => values.includes(o.value)).map(o => o.label);
  return (
    <div className="relative">
      {label && <div className="text-sm font-medium text-black mb-1">{label}</div>}
      <button type="button" className="w-full border rounded px-3 py-2 text-left" onClick={() => setOpen(o => !o)}>
        <span className="text-black">{selectedLabels.length ? selectedLabels.join(', ') : (placeholder || 'Select')}</span>
      </button>
      {open && (
        <div className="absolute z-30 mt-1 w-full bg-white border rounded shadow max-h-56 overflow-auto">
          {options.map(opt => (
            <label key={opt.value} className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50">
              <input type="checkbox" checked={values.includes(opt.value)} onChange={() => toggle(opt.value)} />
              <span className="text-black">{opt.label}</span>
            </label>
          ))}
          <div className="p-2 border-t flex justify-end">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Close</Button>
          </div>
        </div>
      )}
    </div>
  );
};
