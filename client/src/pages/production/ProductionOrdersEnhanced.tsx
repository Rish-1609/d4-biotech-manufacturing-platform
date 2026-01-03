import React, { useEffect, useRef, useState } from 'react';
import api from '../../services/api';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import { Edit, Calendar, Plus, Filter as FilterIcon, ChevronDown, X, Trash2, Clock } from 'lucide-react';
import { customerService } from '../../services/customerService';
import { productsService, Product } from '../../services/productsService';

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

interface OrderItem {
  id: string;
  sku_product: string;
  product_name: string;
  quantity: number;
  job_count: number;
  specifications?: string;
  uom: string;
}

interface ProductionOrder {
  order_id: string;
  order_number: string;
  customer_id: string;
  customer_name: string;
  priority: string;
  due_date: string;
  status: string;
  notes?: string;
  order_items?: any[];
  jobs?: any[];
  customer?: any;
  created_at: string;
  updated_at: string;
}

const ProductionOrdersEnhanced: React.FC = () => {
  const [orders, setOrders] = useState<ProductionOrder[]>([]);
  const [allOrders, setAllOrders] = useState<ProductionOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [equipment, setEquipment] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showChangeRequestsModal, setShowChangeRequestsModal] = useState(false);
  const [showChangeRequestModal, setShowChangeRequestModal] = useState(false);
  const [editOrder, setEditOrder] = useState<ProductionOrder | null>(null);
  const [scheduleOrder, setScheduleOrder] = useState<ProductionOrder | null>(null);
  const [selectedOrderForChange, setSelectedOrderForChange] = useState<ProductionOrder | null>(null);
  const [changeRequests, setChangeRequests] = useState<any[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  // Multi-product order form
  const [orderForm, setOrderForm] = useState({
    order_number: '',
    customer_id: '',
    customer_name: '',
    priority: 'MEDIUM',
    due_date: '',
    attachments: [] as string[],
    notes: '',
    justification: '',
    created_by: 'system'
  });

  // Order items in tabular format
  const [orderItems, setOrderItems] = useState<OrderItem[]>([
    {
      id: '1',
      sku_product: '',
      product_name: '',
      quantity: 0,
      job_count: 1,
      specifications: '',
      uom: 'PCS'
    }
  ]);

  // Change request form
  const [changeRequestForm, setChangeRequestForm] = useState({
    change_category: '',
    change_reason: '',
    change_priority: 'MEDIUM',
    justification: '',
    requested_changes: {} as any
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
    loadProducts();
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

  const loadProducts = async () => {
    try {
      const data = await productsService.getAll();
      setProducts(data);
    } catch (error) {
      console.error('Error loading products:', error);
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
      console.error('Error loading customers:', e);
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

  // Add new order item row
  const addOrderItem = () => {
    const newItem: OrderItem = {
      id: Date.now().toString(),
      sku_product: '',
      product_name: '',
      quantity: 0,
      job_count: 1,
      specifications: '',
      uom: 'PCS'
    };
    setOrderItems([...orderItems, newItem]);
  };

  // Remove order item row
  const removeOrderItem = (id: string) => {
    if (orderItems.length > 1) {
      setOrderItems(orderItems.filter(item => item.id !== id));
    }
  };

  // Update order item
  const updateOrderItem = (id: string, field: keyof OrderItem, value: any) => {
    setOrderItems(orderItems.map(item => {
      if (item.id === id) {
        const updatedItem = { ...item, [field]: value };
        
        // If product is selected, auto-fill product details
        if (field === 'sku_product' && value) {
          const product = products.find(p => p.id === value);
          if (product) {
            updatedItem.product_name = product.name;
            updatedItem.specifications = product.specification || '';
            updatedItem.uom = product.uom || 'PCS';
          }
        }
        
        return updatedItem;
      }
      return item;
    }));
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate order items
    const validItems = orderItems.filter(item => item.sku_product && item.quantity > 0);
    if (validItems.length === 0) {
      alert('Please add at least one valid product with quantity');
      return;
    }

    try {
      const payload = {
        ...orderForm,
        order_items: validItems.map(item => ({
          sku_product: item.sku_product,
          quantity: item.quantity,
          job_count: item.job_count || 1
        }))
      };

      if (!payload.order_number) {
        const { order_number, ...rest } = payload;
        Object.assign(payload, rest);
      }
      
      await api.post('/production/orders', payload);
      setShowOrderModal(false);
      resetOrderForm();
      loadOrders();
      alert('Production order created successfully and sent for approval');
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.message || error.message}`);
    }
  };

  const resetOrderForm = () => {
    setOrderForm({
      order_number: '',
      customer_id: '',
      customer_name: '',
      priority: 'MEDIUM',
      due_date: '',
      attachments: [],
      notes: '',
      justification: '',
      created_by: 'system'
    });
    setOrderItems([{
      id: '1',
      sku_product: '',
      product_name: '',
      quantity: 0,
      job_count: 1,
      specifications: '',
      uom: 'PCS'
    }]);
    setSelectedFiles([]);
  };

  const openChangeRequestModal = (order: ProductionOrder) => {
    setSelectedOrderForChange(order);
    setChangeRequestForm({
      change_category: 'ORDER_MODIFICATION',
      change_reason: '',
      change_priority: 'MEDIUM',
      justification: '',
      requested_changes: {}
    });
    setShowChangeRequestModal(true);
  };

  const handleSubmitChangeRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedOrderForChange || !changeRequestForm.change_reason) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      const payload = {
        request_type: 'UPDATE',
        entity_id: selectedOrderForChange.order_id,
        requested_changes: changeRequestForm.requested_changes,
        current_values: {
          order_number: selectedOrderForChange.order_number,
          customer_name: selectedOrderForChange.customer_name,
          priority: selectedOrderForChange.priority,
          due_date: selectedOrderForChange.due_date,
          status: selectedOrderForChange.status,
          notes: selectedOrderForChange.notes
        },
        justification: changeRequestForm.justification,
        priority: changeRequestForm.change_priority,
        change_category: changeRequestForm.change_category,
        change_reason: changeRequestForm.change_reason
      };

      await api.post('/production/change-requests', payload);
      setShowChangeRequestModal(false);
      setSelectedOrderForChange(null);
      loadChangeRequests();
      alert('Change request submitted successfully');
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.message || error.message}`);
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

  const handleEditOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put(`/production/orders/${editOrder?.order_id}`, editForm);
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
      
      // Validate required fields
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

      payload.equipment_id = payload.equipment_ids[0];
      if (!payload.operators || payload.operators.length === 0) delete payload.operators;

      await api.post(`/production/orders/${scheduleOrder?.order_id}/schedule`, payload);
      setShowScheduleModal(false);
      setScheduleOrder(null);
      resetScheduleForm();
      loadOrders();
    } catch (error: any) {
      alert(`Error: ${error.response?.data?.message || error.message}`);
    }
  };

  const resetScheduleForm = () => {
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
  };

  const openEditModal = (order: ProductionOrder) => {
    setEditOrder(order);
    setEditForm({
      status: order.status,
      due_date: order.due_date.split('T')[0],
      priority: order.priority
    });
    setShowEditModal(true);
  };

  const openScheduleModal = (order: ProductionOrder) => {
    setScheduleOrder(order);
    const totalQuantity = order.order_items?.reduce((sum, item) => sum + item.quantity, 0) || 0;
    setScheduleForm({
      quantity: totalQuantity.toString(),
      equipment_id: '',
      equipment_ids: [],
      operators: [],
      scheduled_date: '',
      time_from: '',
      time_to: '',
      production_planned_qty: totalQuantity.toString()
    });
    setShowScheduleModal(true);
  };

  // Helper functions for filtering and sorting (keeping existing logic)
  const getColumnValue = (o: ProductionOrder, key: string): string | number | null | undefined => {
    switch (key) {
      case 'order_number':
        return o.order_number;
      case 'products':
        return o.order_items?.length || 0;
      case 'customer_name':
        return o.customer_name;
      case 'jobs':
        return o.jobs?.length || 0;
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

  const applyExcelFilters = (data: ProductionOrder[], filters: Record<string, ColumnFilter>): ProductionOrder[] => {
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

  const applySort = (data: ProductionOrder[], key: string, order: 'asc' | 'desc'): ProductionOrder[] => {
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

  // Recompute on filter/sort changes
  useEffect(() => {
    const filtered = applyExcelFilters(allOrders, columnFilters);
    const sorted = applySort(filtered, sortBy, sortOrder);
    setOrders(sorted);
  }, [allOrders, columnFilters, sortBy, sortOrder]);

  // Dropdown helpers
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

  const predictNextOrderNumber = (list: ProductionOrder[]): string => {
    const last = [...list].sort((a,b)=> (a.order_number||'').localeCompare(b.order_number||'', undefined, { numeric: true })).pop();
    const m = last?.order_number?.match(/^(ORD-)(\d+)$/);
    if (m) {
      const num = String(Number(m[2]) + 1).padStart(m[2].length, '0');
      return `${m[1]}${num}`;
    }
    return 'ORD-00001';
  };

  return (
    <div className="space-y-6 w-full max-w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Production Orders</h1>
          <p className="text-gray-600 text-base sm:text-sm">Manage multi-product production orders and change requests</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 w-full sm:w-auto">
          <Button onClick={() => setShowChangeRequestsModal(true)} className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700">
            <Clock className="h-4 w-4 mr-2" />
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
          <div className="min-w-[800px] sm:min-w-0 w-full">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {[
                    { label: 'Order Number', key: 'order_number' },
                    { label: 'Products', key: 'products' },
                    { label: 'Customer Name', key: 'customer_name' },
                    { label: 'Jobs', key: 'jobs' },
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
                    <td className="px-6 py-4 text-black">
                      <div className="space-y-1">
                        {order.order_items?.length ? (
                          order.order_items.map((item, idx) => (
                            <div key={idx} className="text-xs">
                              {item.finished_good?.product_name || item.sku_product} ({item.quantity})
                            </div>
                          ))
                        ) : (
                          <span className="text-gray-500">No items</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-black">{order.customer_name}</td>
                    <td className="px-6 py-4 text-black">
                      <div className="space-y-1">
                        {order.jobs?.length ? (
                          order.jobs.slice(0, 2).map((job, idx) => (
                            <div key={idx} className="text-xs">{job.job_number}</div>
                          ))
                        ) : (
                          <span className="text-gray-500">-</span>
                        )}
                        {order.jobs && order.jobs.length > 2 && (
                          <div className="text-xs text-gray-500">+{order.jobs.length - 2} more</div>
                        )}
                      </div>
                    </td>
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
                          onClick={() => openChangeRequestModal(order)}
                          className="text-orange-600 hover:text-orange-800"
                        >
                          <Clock className="h-4 w-4" />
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
        <Modal isOpen={showOrderModal} onClose={() => setShowOrderModal(false)} title="Create Multi-Product Production Order" size="xl">
          <form onSubmit={handleCreateOrder} className="space-y-6">
            {/* Order Header Information */}
            <div className="bg-gray-50 p-4 rounded-lg space-y-4">
              <h3 className="font-semibold text-black mb-3">Order Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Order Number (optional)"
                  value={orderForm.order_number}
                  onChange={e => setOrderForm(f => ({ ...f, order_number: e.target.value }))}
                  placeholder={predictNextOrderNumber(orders)}
                  className="text-black"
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
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select
                  label="Priority"
                  value={orderForm.priority}
                  onChange={e => setOrderForm(f => ({ ...f, priority: e.target.value }))}
                  options={priorityOptions}
                  className="text-black"
                />
                <Input
                  label="Due Date *"
                  type="date"
                  value={orderForm.due_date}
                  onChange={e => setOrderForm(f => ({ ...f, due_date: e.target.value }))}
                  required
                  className="text-black"
                />
              </div>
            </div>

            {/* Product Selection Table */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-black">Products & Quantities</h3>
                <Button type="button" onClick={addOrderItem} className="bg-blue-600 hover:bg-blue-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Product
                </Button>
              </div>
              
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-4 py-3 text-left text-black font-medium">Product *</th>
                      <th className="px-4 py-3 text-left text-black font-medium">Specifications</th>
                      <th className="px-4 py-3 text-left text-black font-medium">UOM</th>
                      <th className="px-4 py-3 text-left text-black font-medium">Quantity *</th>
                      <th className="px-4 py-3 text-left text-black font-medium">Job Count</th>
                      <th className="px-4 py-3 text-left text-black font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {orderItems.map((item) => (
                      <tr key={item.id} className="bg-white">
                        <td className="px-4 py-3">
                          <Select
                            value={item.sku_product}
                            onChange={e => updateOrderItem(item.id, 'sku_product', e.target.value)}
                            options={[
                              { value: '', label: 'Select Product' },
                              ...products.map(p => ({
                                value: p.id,
                                label: `${p.name} (${p.category})`
                              }))
                            ]}
                            className="text-black min-w-48"
                            required
                          />
                        </td>
                        <td className="px-4 py-3">
                          <Input
                            value={item.specifications || ''}
                            onChange={e => updateOrderItem(item.id, 'specifications', e.target.value)}
                            placeholder="Product specifications"
                            className="text-black"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <Input
                            value={item.uom}
                            onChange={e => updateOrderItem(item.id, 'uom', e.target.value)}
                            placeholder="UOM"
                            className="text-black w-20"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <Input
                            type="number"
                            min="1"
                            value={item.quantity || ''}
                            onChange={e => updateOrderItem(item.id, 'quantity', parseInt(e.target.value) || 0)}
                            placeholder="Qty"
                            className="text-black w-24"
                            required
                          />
                        </td>
                        <td className="px-4 py-3">
                          <Input
                            type="number"
                            min="1"
                            value={item.job_count || 1}
                            onChange={e => updateOrderItem(item.id, 'job_count', parseInt(e.target.value) || 1)}
                            className="text-black w-20"
                          />
                        </td>
                        <td className="px-4 py-3">
                          {orderItems.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeOrderItem(item.id)}
                              className="text-red-600 hover:text-red-800"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Additional Information */}
            <div className="space-y-4">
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
                  Justification for Order Creation
                </label>
                <textarea
                  value={orderForm.justification}
                  onChange={e => setOrderForm(f => ({ ...f, justification: e.target.value }))}
                  placeholder="Reason for creating this production order..."
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-black"
                />
              </div>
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

      {/* Change Request Modal */}
      {showChangeRequestModal && selectedOrderForChange && (
        <Modal 
          isOpen={showChangeRequestModal} 
          onClose={() => setShowChangeRequestModal(false)} 
          title={`Change Request - ${selectedOrderForChange.order_number}`}
          size="lg"
        >
          <form onSubmit={handleSubmitChangeRequest} className="space-y-4">
            {/* Order Details Display */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-semibold text-black mb-2">Current Order Details</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Order Number:</span>
                  <span className="ml-2 text-black font-medium">{selectedOrderForChange.order_number}</span>
                </div>
                <div>
                  <span className="text-gray-600">Customer:</span>
                  <span className="ml-2 text-black">{selectedOrderForChange.customer_name}</span>
                </div>
                <div>
                  <span className="text-gray-600">Priority:</span>
                  <span className="ml-2">{getPriorityBadge(selectedOrderForChange.priority)}</span>
                </div>
                <div>
                  <span className="text-gray-600">Due Date:</span>
                  <span className="ml-2 text-black">{new Date(selectedOrderForChange.due_date).toLocaleDateString()}</span>
                </div>
                <div>
                  <span className="text-gray-600">Status:</span>
                  <span className="ml-2">{getStatusBadge(selectedOrderForChange.status)}</span>
                </div>
                <div>
                  <span className="text-gray-600">Products:</span>
                  <span className="ml-2 text-black">{selectedOrderForChange.order_items?.length || 0}</span>
                </div>
              </div>
            </div>

            {/* Change Request Form */}
            <div className="space-y-4">
              <Select
                label="Change Category *"
                value={changeRequestForm.change_category}
                onChange={e => setChangeRequestForm(f => ({ ...f, change_category: e.target.value }))}
                options={[
                  { value: '', label: 'Select Change Category' },
                  { value: 'ORDER_MODIFICATION', label: 'Order Modification' },
                  { value: 'QUANTITY_CHANGE', label: 'Quantity Change' },
                  { value: 'SCHEDULE_CHANGE', label: 'Schedule Change' },
                  { value: 'PRIORITY_CHANGE', label: 'Priority Change' },
                  { value: 'PRODUCT_CHANGE', label: 'Product Change' },
                  { value: 'CANCELLATION', label: 'Order Cancellation' }
                ]}
                required
                className="text-black"
              />

              <div>
                <label className="block text-sm font-medium text-black mb-1">
                  Change Reason *
                </label>
                <textarea
                  value={changeRequestForm.change_reason}
                  onChange={e => setChangeRequestForm(f => ({ ...f, change_reason: e.target.value }))}
                  placeholder="Describe the reason for this change..."
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-black"
                  required
                />
              </div>

              <Select
                label="Change Priority"
                value={changeRequestForm.change_priority}
                onChange={e => setChangeRequestForm(f => ({ ...f, change_priority: e.target.value }))}
                options={priorityOptions}
                className="text-black"
              />

              {/* Requested Changes */}
              <div>
                <label className="block text-sm font-medium text-black mb-1">
                  Requested Changes
                </label>
                <div className="space-y-3 border border-gray-200 rounded-lg p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <Select
                      label="New Priority"
                      value={changeRequestForm.requested_changes.priority || ''}
                      onChange={e => setChangeRequestForm(f => ({ 
                        ...f, 
                        requested_changes: { ...f.requested_changes, priority: e.target.value }
                      }))}
                      options={[{ value: '', label: 'No Change' }, ...priorityOptions]}
                      className="text-black"
                    />
                    <Input
                      label="New Due Date"
                      type="date"
                      value={changeRequestForm.requested_changes.due_date || ''}
                      onChange={e => setChangeRequestForm(f => ({ 
                        ...f, 
                        requested_changes: { ...f.requested_changes, due_date: e.target.value }
                      }))}
                      className="text-black"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <Select
                      label="New Status"
                      value={changeRequestForm.requested_changes.status || ''}
                      onChange={e => setChangeRequestForm(f => ({ 
                        ...f, 
                        requested_changes: { ...f.requested_changes, status: e.target.value }
                      }))}
                      options={[
                        { value: '', label: 'No Change' },
                        ...statusOptions
                      ]}
                      className="text-black"
                    />
                    <Input
                      label="New Customer"
                      value={changeRequestForm.requested_changes.customer_name || ''}
                      onChange={e => setChangeRequestForm(f => ({ 
                        ...f, 
                        requested_changes: { ...f.requested_changes, customer_name: e.target.value }
                      }))}
                      placeholder="New customer name (optional)"
                      className="text-black"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-black mb-1">
                      Additional Notes
                    </label>
                    <textarea
                      value={changeRequestForm.requested_changes.notes || ''}
                      onChange={e => setChangeRequestForm(f => ({ 
                        ...f, 
                        requested_changes: { ...f.requested_changes, notes: e.target.value }
                      }))}
                      placeholder="Describe additional changes needed..."
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-black"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-black mb-1">
                  Justification
                </label>
                <textarea
                  value={changeRequestForm.justification}
                  onChange={e => setChangeRequestForm(f => ({ ...f, justification: e.target.value }))}
                  placeholder="Detailed justification for this change request..."
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-black"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowChangeRequestModal(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-orange-600 hover:bg-orange-700">
                Submit Change Request
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Order Modal (keeping existing functionality) */}
      {showEditModal && editOrder && (
        <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Edit Production Order">
          <form onSubmit={handleEditOrder} className="space-y-4">
            <Select
              label="Status"
              value={editForm.status}
              onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))}
              options={statusOptions}
              className="text-black"
            />
            <Select
              label="Priority"
              value={editForm.priority}
              onChange={e => setEditForm(f => ({ ...f, priority: e.target.value }))}
              options={priorityOptions}
              className="text-black"
            />
            <Input
              label="Due Date"
              type="date"
              value={editForm.due_date}
              onChange={e => setEditForm(f => ({ ...f, due_date: e.target.value }))}
              className="text-black"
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
              <p className="text-black">Customer: {scheduleOrder.customer_name}</p>
              <p className="text-black">Total Products: {scheduleOrder.order_items?.length || 0}</p>
              <div className="mt-2">
                {scheduleOrder.order_items?.map((item, idx) => (
                  <div key={idx} className="text-sm text-gray-700">
                    {item.finished_good?.product_name || item.sku_product}: {item.quantity} units
                  </div>
                ))}
              </div>
            </div>
            
            <Input
              label="Production Quantity *"
              type="number"
              min="1"
              value={scheduleForm.quantity}
              onChange={e => setScheduleForm(f => ({ ...f, quantity: e.target.value, production_planned_qty: e.target.value }))}
              required
              className="text-black"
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
              />
            </div>
            
            <Input
              label="Scheduled Date *"
              type="date"
              value={scheduleForm.scheduled_date}
              onChange={e => setScheduleForm(f => ({ ...f, scheduled_date: e.target.value }))}
              required
              className="text-black"
            />
            
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Start Time *"
                type="time"
                value={scheduleForm.time_from}
                onChange={e => setScheduleForm(f => ({ ...f, time_from: e.target.value }))}
                required
                className="text-black"
              />
              <Input
                label="End Time *"
                type="time"
                value={scheduleForm.time_to}
                onChange={e => setScheduleForm(f => ({ ...f, time_to: e.target.value }))}
                required
                className="text-black"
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
          size="xl"
        >
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {changeRequests.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No change requests found
              </div>
            ) : (
              changeRequests.map((request) => {
                // Parse enhanced justification
                let enhancedJustification = null;
                try {
                  enhancedJustification = request.justification ? JSON.parse(request.justification) : null;
                } catch (e) {
                  // Fallback for plain text justification
                  enhancedJustification = { justification: request.justification };
                }

                return (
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
                      {enhancedJustification?.change_category && (
                        <Badge variant="primary">
                          {enhancedJustification.change_category}
                        </Badge>
                      )}
                    </div>
                    <span className="text-sm text-gray-500">
                      {new Date(request.requested_at).toLocaleDateString()}
                    </span>
                  </div>
                  
                  <div className="text-sm text-gray-600 mb-2">
                    Requested by: {request.requested_by}
                    {request.priority && (
                      <span className="ml-4">Priority: {getPriorityBadge(request.priority)}</span>
                    )}
                  </div>
                  
                  {enhancedJustification?.change_reason && (
                    <div className="text-sm text-gray-700 mb-2">
                      <strong>Reason:</strong> {enhancedJustification.change_reason}
                    </div>
                  )}
                  
                  {enhancedJustification?.justification && (
                    <div className="text-sm text-gray-700 mb-2">
                      <strong>Justification:</strong> {enhancedJustification.justification}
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

                  {request.reviewed_by && (
                    <div className="text-xs text-gray-500 mt-2">
                      Reviewed by: {request.reviewed_by} on {new Date(request.reviewed_at).toLocaleDateString()}
                    </div>
                  )}
                </div>
                )
              })
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ProductionOrdersEnhanced;

// Multi-Select Component
type MultiOption = { value: string; label: string };
const MultiSelect: React.FC<{ 
  label?: string; 
  options: MultiOption[]; 
  values: string[]; 
  placeholder?: string; 
  onChange: (values: string[]) => void 
}> = ({ label, options, values, placeholder, onChange }) => {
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
