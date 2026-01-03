import React, { useEffect, useRef, useState } from 'react';
import { 
  procurementService, 
  ProcurementItem, 
  ProcurementFilters
} from '../../services/procurementService';
import { supplierService } from '../../services/supplierService';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Badge from '../ui/Badge';
import EditableCell from './EditableCell';
import AddInvoiceModal from './AddInvoiceModal';
import ViewPOModal from './ViewPOModal';
import ViewInvoiceModal from './ViewInvoiceModal';
import SendReminderModal from './SendReminderModal';
import toast from 'react-hot-toast';
import { FileSearch, Mail, FileText, RefreshCw, FileCheck, Filter as FilterIcon, ChevronDown, X } from 'lucide-react';
import EmptyState from '../ui/EmptyState';

const ProcurementTracker: React.FC = () => {
  // State management
  const [items, setItems] = useState<ProcurementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [filters, setFilters] = useState<ProcurementFilters>({});
  const [search, setSearch] = useState('');
  
  // Modals state
  const [showAddInvoice, setShowAddInvoice] = useState(false);
  const [showViewPO, setShowViewPO] = useState(false);
  const [showViewInvoice, setShowViewInvoice] = useState(false);
  const [showSendReminder, setShowSendReminder] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ProcurementItem | null>(null);

  // Pagination state
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Excel-like value filters
  type ColumnFilter = { selectedValues: string[] };
  const [columnFilters, setColumnFilters] = useState<Record<string, ColumnFilter>>({});
  const [openFilterFor, setOpenFilterFor] = useState<string | null>(null);
  const [listSearch, setListSearch] = useState<string>('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  // Load data
  useEffect(() => {
    loadItems();
    loadSuppliers();
  }, []);

  // Load items with filters when filters change
  useEffect(() => {
    loadItems();
  }, [filters]);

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

  // Load procurement items
  const loadItems = async () => {
    setLoading(true);
    try {
      const res = await procurementService.getTrackingItems(filters);
      if (res.success) {
        setItems(applyExcelFilters(res.data, columnFilters));
      } else {
        toast.error('Failed to load procurement data');
      }
    } catch (error: any) {
      if (error?.response?.status === 429 || error?.message?.includes('Rate limit exceeded')) {
        toast.error('Rate limit exceeded. Please wait before making more requests.');
      } else {
        toast.error(error.message || 'Failed to load procurement data');
      }
    } finally {
      setLoading(false);
    }
  };

  const getColumnValue = (i: ProcurementItem, key: string): string | number | null | undefined => {
    switch (key) {
      case 'po_number': return i.po_number;
      case 'invoice_number': return i.invoice_number;
      case 'supplier_name': return i.supplier_name;
      case 'item_name': return i.item_name;
      case 'qty_ordered': return i.qty_ordered;
      case 'qty_delivered': return i.qty_delivered;
      case 'unit_price': return i.unit_price;
      case 'po_amount': return i.po_amount;
      case 'invoice_amount': return i.invoice_amount;
      case 'delivery_date': return new Date(i.delivery_date).toISOString().substring(0,10);
      case 'status': return i.status;
      default: return undefined;
    }
  };

  const applyExcelFilters = (data: ProcurementItem[], filters: Record<string, ColumnFilter>): ProcurementItem[] => {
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

  useEffect(() => {
    setItems(prev => applyExcelFilters(prev, columnFilters));
    setPage(1);
  }, [columnFilters]);

  const getUniqueValues = (key: string): string[] => {
    const setVals = new Set<string>();
    for (const i of items) {
      const v = getColumnValue(i, key);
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

  // Load suppliers for filter dropdown
  const loadSuppliers = async () => {
    try {
      const res = await supplierService.getSuppliers();
      if (res.success) {
        setSuppliers(res.data.suppliers);
      }
    } catch (error) {
      console.error('Failed to load suppliers');
    }
  };

  // Handle search input
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  // Apply search filter
  const handleSearch = () => {
    setFilters(prev => ({ ...prev, search }));
  };

  // Handle filter changes
  const handleFilterChange = (name: string, value: string) => {
    setFilters(prev => ({ ...prev, [name]: value || undefined }));
  };

  // Handle edit of qty_delivered
  const handleQtyDeliveredChange = async (item: ProcurementItem, newValue: number) => {
    try {
      const res = await procurementService.updatePO(item.po_id, {
        qty_delivered: newValue
      });
      
      if (res.success) {
        // Update local state
        setItems(prev => prev.map(i => 
          i.po_id === item.po_id 
            ? { ...i, qty_delivered: newValue, status: newValue >= item.qty_ordered ? 'DELIVERED' : newValue > 0 ? 'PARTIAL' : 'PENDING' }
            : i
        ));
        toast.success('Delivery quantity updated');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to update delivery quantity');
    }
  };

  // Handle status change
  const handleStatusChange = async (item: ProcurementItem, newStatus: string) => {
    try {
      await procurementService.updatePO(item.po_id, {
        status: newStatus
      });
      
      // Update local state
      setItems(prev => prev.map(i => 
        i.po_id === item.po_id ? { ...i, status: newStatus } : i
      ));
      
      toast.success('Status updated');
    } catch (error: any) {
      toast.error(error.message || 'Failed to update status');
    }
  };

  // Open modal helpers
  const openAddInvoice = (item: ProcurementItem) => {
    setSelectedItem(item);
    setShowAddInvoice(true);
  };

  const openViewPO = (item: ProcurementItem) => {
    setSelectedItem(item);
    setShowViewPO(true);
  };

  const openViewInvoice = (item: ProcurementItem) => {
    setSelectedItem(item);
    setShowViewInvoice(true);
  };

  const openSendReminder = (item: ProcurementItem) => {
    setSelectedItem(item);
    setShowSendReminder(true);
  };

  // Get status badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DELIVERED':
        return <Badge variant="success">Delivered</Badge>;
      case 'PARTIAL':
        return <Badge variant="warning">Partial</Badge>;
      case 'PENDING':
      default:
        return <Badge variant="neutral">Pending</Badge>;
    }
  };

  // Pagination logic
  const totalPages = Math.ceil(items.length / pageSize) || 1;
  const paginatedItems = items.slice((page - 1) * pageSize, page * pageSize);

  // Reset to page 1 when items change
  useEffect(() => {
    setPage(1);
  }, [items.length]);

  return (
    <div className="space-y-6 w-full max-w-full text-black">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Procurement Tracker</h1>
          <p className="text-gray-600 text-base sm:text-sm">Track and manage purchase orders and invoices</p>
        </div>
        <div>
          <Button 
            onClick={loadItems} 
            variant="outline" 
            className="w-full sm:w-auto flex items-center gap-1"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white shadow-sm rounded-lg p-4" >
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <div className="col-span-2">
            <Input
              label="Search"
              value={search}
              onChange={handleSearchChange}
              onKeyUp={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search PO number, item, supplier..."
              className="w-full"
            />
          </div>
          <div>
            <Select
              label="Status"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="w-full"
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'PENDING', label: 'Pending' },
                { value: 'PARTIAL', label: 'Partial' },
                { value: 'DELIVERED', label: 'Delivered' }
              ]}
            />
          </div>
          <div>
            <Select
              label="Supplier"
              value={filters.supplier_id || ''}
              onChange={(e) => handleFilterChange('supplier_id', e.target.value)}
              className="w-full"
              options={[
                { value: '', label: 'All Suppliers' },
                ...suppliers.map(s => ({ value: s.supplier_id, label: s.supplier_name }))
              ]}
            />
          </div>
          <div>
            <Button 
              onClick={handleSearch} 
              className="w-full mt-7"
            >
              Apply Filters
            </Button>
          </div>
        </div>
      </div>

      {/* Data Table */} 
      <div className="bg-white shadow-sm rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading procurement data...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs sm:text-sm text-gray-900">
              <thead className="bg-gray-50">
                <tr>
                  {[
                    { label: 'PO No.', key: 'po_number' },
                    { label: 'Invoice No.', key: 'invoice_number' },
                    { label: 'Supplier', key: 'supplier_name' },
                    { label: 'Item', key: 'item_name' },
                    { label: 'Qty Ordered', key: 'qty_ordered' },
                    { label: 'Qty Delivered', key: 'qty_delivered' },
                    { label: 'Unit Price (₹)', key: 'unit_price' },
                    { label: 'PO Amount (₹)', key: 'po_amount' },
                    { label: 'Invoice Amount (₹)', key: 'invoice_amount' },
                    { label: 'Delivery Date', key: 'delivery_date' },
                    { label: 'Status', key: 'status' },
                  ].map(col => (
                    <th key={col.key} className="px-3 py-3 text-left relative">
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
                  <th className="px-3 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={12}>
                      <EmptyState 
                        title="No procurement data found"
                        description="No purchase orders or invoices matching your filters."
                        icon={<FileSearch className="h-10 w-10" />}
                      />
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item) => (
                    <tr key={`${item.po_id}-${item.po_number}`} className="hover:bg-gray-50">
                      <td className="px-3 py-3 font-medium">
                        <Button 
                          variant="ghost" 
                          className="p-0 underline text-primary-600 hover:text-primary-800"
                          onClick={() => openViewPO(item)}
                        >
                          {item.po_number}
                        </Button>
                      </td>
                      <td className="px-3 py-3">
                        {item.invoice_number ? (
                          <Button 
                            variant="ghost" 
                            className="p-0 underline text-primary-600 hover:text-primary-800"
                            onClick={() => openViewInvoice(item)}
                          >
                            {item.invoice_number}
                          </Button>
                        ) : (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-xs py-1 px-2"
                            onClick={() => openAddInvoice(item)}
                          >
                            + Add Invoice
                          </Button>
                        )}
                      </td>
                      <td className="px-3 py-3">{item.supplier_name}</td>
                      <td className="px-3 py-3">
                        {item.item_name}
                        {item.items_count > 1 && (
                          <span className="text-xs text-gray-500 ml-1">({item.items_count} items)</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center">{item.qty_ordered}</td>
                      <td className="px-3 py-3">
                        <EditableCell 
                          value={item.qty_delivered} 
                          onChange={(value) => handleQtyDeliveredChange(item, value)}
                          type="number"
                          min={0}
                          max={item.qty_ordered}
                        />
                      </td>
                      <td className="px-3 py-3 text-right">
                        {item.unit_price ? item.unit_price.toLocaleString() : '-'}
                      </td>
                      <td className="px-3 py-3 text-right">{item.po_amount.toLocaleString()}</td>
                      <td className="px-3 py-3 text-right">
                        {item.invoice_amount ? (
                          <span>
                            {item.invoice_amount.toLocaleString()}
                            {item.has_gst && <span className="text-xs text-gray-500"> (GST)</span>}
                          </span>
                        ) : '-'}
                      </td>
                      <td className="px-3 py-3">
                        {new Date(item.delivery_date).toLocaleDateString()}
                      </td>
                      <td className="px-3 py-3 text-center">
                        {getStatusBadge(item.status)}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-center space-x-1">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="p-1"
                            title="View PO"
                            onClick={() => openViewPO(item)}
                          >
                            <FileText className="h-4 w-4" />
                          </Button>
                          
                          {item.invoice_id ? (
                            <Button 
                              variant="ghost" 
                              size="sm"
                              className="p-1"
                              title="View Invoice"
                              onClick={() => openViewInvoice(item)}
                            >
                              <FileCheck className="h-4 w-4" />
                            </Button>
                          ) : null}
                          
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="p-1"
                            title="Send Reminder"
                            onClick={() => openSendReminder(item)}
                          >
                            <Mail className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {/* Pagination Controls */}
            <div className="flex items-center justify-between py-4 px-2">
              <div>
                <span className="text-sm text-gray-700">
                  Page{' '}
                  <input
                    type="number"
                    min={1}
                    max={totalPages}
                    value={page}
                    onChange={e => {
                      let val = parseInt(e.target.value, 10);
                      if (isNaN(val) || val < 1) val = 1;
                      if (val > totalPages) val = totalPages;
                      setPage(val);
                    }}
                    className="w-12 px-2 py-1 border rounded text-center mx-1"
                  />
                  of {totalPages}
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
                  disabled={page >= totalPages}
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <AddInvoiceModal
        isOpen={showAddInvoice}
        onClose={() => setShowAddInvoice(false)}
        poItem={selectedItem}
        onInvoiceAdded={loadItems}
      />
      
      <ViewPOModal
        isOpen={showViewPO}
        onClose={() => setShowViewPO(false)}
        poId={selectedItem?.po_id}
      />
      
      <ViewInvoiceModal
        isOpen={showViewInvoice}
        onClose={() => setShowViewInvoice(false)}
        invoiceId={selectedItem?.invoice_id}
      />
      
      <SendReminderModal
        isOpen={showSendReminder}
        onClose={() => setShowSendReminder(false)}
        poItem={selectedItem}
      />
    </div>
  );
};

export default ProcurementTracker;
