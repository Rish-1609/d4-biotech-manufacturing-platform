import React, { useEffect, useState, useRef } from 'react';
import { stockService, StockMovement, StockMovementFilters, StockItem } from '../../services/stockService';
import procurementService from '../../services/procurementService';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Badge from '../ui/Badge';
import toast from 'react-hot-toast';
import { Plus, Trash2, Search, ChevronDown, X, Filter as FilterIcon } from 'lucide-react';

const movementTypeOptions = [
  { value: '', label: 'All Types' },
  { value: 'IN', label: 'Procured' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'OUT', label: 'Consumed' },
];

// AddStockMovementModal implementation
const AddStockMovementModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onAdded: () => void;
}> = ({ isOpen, onClose, onAdded }) => {
  const [stockOptions, setStockOptions] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    stock_id: '',
    raw_material_id: '',
    location_id: '',
    quantity: 0,
    punch_in_out: 'IN',
    referencePrefix: 'PO-',
    referenceNumber: '',
    user: '',
    from: '',
    to: '',
    image: undefined as File | undefined,
    time: '', // <-- Added
    quality_issue: '', // <-- Added
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      // Fetch stock options for dropdown
      stockService.getStockOverview().then(res => {
        setStockOptions(res.data.items || []);
      });
      setForm({
        stock_id: '',
        raw_material_id: '',
        location_id: '',
        quantity: 0,
        punch_in_out: 'IN',
        referencePrefix: 'PO-',
        referenceNumber: '',
        user: '',
        from: '',
        to: '',
        image: undefined,
        time: '', // <-- Added
        quality_issue: '',
      });
      setErrors({});
    }
  }, [isOpen]);

  // Update prefix on type change
  const handleChange = (field: string, value: any) => {
    if (field === 'punch_in_out') {
      setForm(prev => ({
        ...prev,
        punch_in_out: value,
        referencePrefix: value === 'IN' ? 'PO-' : 'JOB-',
        referenceNumber: '',
      }));
      if (errors.referenceNumber) setErrors(prev => ({ ...prev, referenceNumber: '' }));
      return;
    }
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!form.stock_id) newErrors.stock_id = 'Select a stock item';
    if (!form.quantity || form.quantity <= 0) newErrors.quantity = 'Quantity must be > 0';
    if (!form.punch_in_out) newErrors.punch_in_out = 'Select IN/OUT';
    // Reference number required if type is set
    if (!form.referenceNumber.trim()) {
      newErrors.referenceNumber = form.punch_in_out === 'IN'
        ? 'PO number is required'
        : 'Job number is required';
    }
    // Optionally: Only allow digits for the number part
    if (form.referenceNumber && !/^[0-9]+$/.test(form.referenceNumber)) {
      newErrors.referenceNumber = 'Only numbers allowed';
    }
    if (!form.time) newErrors.time = 'Time is required'; // <-- Added
    // Quality issue optional; no validation
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // When stock_id changes, update raw_material_id/location_id
  useEffect(() => {
    if (form.stock_id) {
      const stock = stockOptions.find(s => s.stock_id === form.stock_id);
      if (stock) {
        setForm(prev => ({
          ...prev,
          raw_material_id: stock.raw_material_id,
          location_id: stock.location_id,
        }));
      }
    }
  }, [form.stock_id, stockOptions]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await stockService.addStockMovement({
        raw_material_id: form.raw_material_id,
        location_id: form.location_id,
        quantity: form.quantity,
        punch_in_out: form.punch_in_out,
        reference: form.referencePrefix + form.referenceNumber,
        user: form.user,
        from: form.from,
        to: form.to,
        image: (form.image as File | undefined),
        time: form.time,
        quality_issue: form.quality_issue || undefined,
      });
      
      // Show success message
      toast.success('Stock movement added successfully');
      
      // If there's a quality issue, show additional notification
      if (form.quality_issue) {
        toast.warning('Quality issue noted - material will be flagged in QC');
      }
      
      onAdded();
      onClose();
    } catch (error: any) {
      setErrors({ form: error.response?.data?.error || 'Failed to add movement' });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30 text-black">
      <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-lg relative">
        <button
          className="absolute top-2 right-2 text-gray-400 hover:text-gray-700"
          onClick={onClose}
          aria-label="Close"
        >✕</button>
        <h2 className="text-xl font-bold mb-4 text-black">Add Stock Movement</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {errors.form && <div className="text-error-600">{errors.form}</div>}
          <div>
            <label className="block text-sm font-medium mb-1 text-black">Stock Item *</label>
            <select
              className="w-full border rounded px-3 py-2 "
              value={form.stock_id}
              onChange={e => handleChange('stock_id', e.target.value)}
            >
              <option value="">Select stock item</option>
              {stockOptions.map(s => (
                <option key={s.stock_id} value={s.stock_id}>
                  {s.item_id} - {s.raw_material?.name} ({s.warehouse?.name})
                </option>
              ))}
            </select>
            {errors.stock_id && <div className="text-error-600 text-xs">{errors.stock_id}</div>}
          </div>
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="block text-sm font-medium mb-1 text-black">Type *</label>
              <select
                className="w-full border rounded px-3 py-2"
                value={form.punch_in_out}
                onChange={e => handleChange('punch_in_out', e.target.value)}
              >
                <option value="IN">IN (Procured)</option>
                <option value="SCHEDULED">SCHEDULED (Reserved)</option>
                <option value="OUT">OUT (Consumed)</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium mb-1 text-black">Quantity *</label>
              <input
                type="number"
                min={1}
                className="w-full border rounded px-3 py-2"
                value={form.quantity}
                onChange={e => handleChange('quantity', parseInt(e.target.value) || 0)}
              />
              {errors.quantity && <div className="text-error-600 text-xs">{errors.quantity}</div>}
            </div>
          </div>
          {/* Reference field with prefix */}
          <div>
            <label className="block text-sm font-medium mb-1 text-black">
              Reference {form.punch_in_out === 'IN' ? '(PO ID)' : '(JOB ID)'} *
            </label>
            <div className="flex">
              <span className="inline-flex items-center px-3 rounded-l border border-r-0 border-gray-300 bg-gray-50 text-gray-600 text-sm select-none">
                {form.referencePrefix}
              </span>
              <input
                className="w-full border rounded-r px-3 py-2"
                value={form.referenceNumber}
                onChange={e => handleChange('referenceNumber', e.target.value.replace(/[^0-9]/g, ''))}
                 placeholder={form.punch_in_out === 'IN' ? 'Enter PO number' : 'Enter Job number'}
                maxLength={10}
              />
            </div>
            {errors.referenceNumber && <div className="text-error-600 text-xs">{errors.referenceNumber}</div>}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-black">User</label>
            <input
              className="w-full border rounded px-3 py-2"
              value={form.user}
              onChange={e => handleChange('user', e.target.value)}
              placeholder="User email or name"
            />
          </div>
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="block text-sm font-medium mb-1 text-black">From</label>
              <input
                className="w-full border rounded px-3 py-2"
                value={form.from}
                onChange={e => handleChange('from', e.target.value)}
                placeholder="From location/source"
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium mb-1 text-black">To</label>
              <input
                className="w-full border rounded px-3 py-2"
                value={form.to}
                onChange={e => handleChange('to', e.target.value)}
                placeholder="To location/destination"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-black">Image (optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={e => handleChange('image', e.target.files?.[0] || undefined)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-black">Quality Issue (optional)</label>
            <input
              className="w-full border rounded px-3 py-2"
              value={form.quality_issue}
              onChange={e => handleChange('quality_issue', e.target.value)}
              placeholder="Describe any quality issues for this delivery"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-black">Time *</label>
            <input
              type="time"
              className="w-full border rounded px-3 py-2"
              value={form.time}
              onChange={e => handleChange('time', e.target.value)}
              required
            />
            {errors.time && <div className="text-error-600 text-xs">{errors.time}</div>}
          </div>
           <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Add Movement
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

const StockMovements: React.FC = () => {
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  // Change filters to allow arrays for multi-select
  const [filters, setFilters] = useState<StockMovementFilters & {
    type?: string[]; item_id?: string[]; category?: string[];
  }>({
    // Initialize with empty arrays for multi-select
    type: [],
    item_id: [],
    category: [],
  });
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('date_of_movement');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  // Excel-like per-column value filters (add for Quantity, From, To, Date, Time, Reference, User)
  type ColumnFilter = { selectedValues: string[] };
  const [columnFilters, setColumnFilters] = useState<Record<string, ColumnFilter>>({});
  const [openFilterFor, setOpenFilterFor] = useState<string | null>(null);
  const [listSearch, setListSearch] = useState<string>('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const getColumnValue = (m: StockMovement, key: string): string | number | null | undefined => {
    switch (key) {
      case 'type':
        return m.punch_in_out;
      case 'item':
        return m.raw_material?.name;
      case 'category':
        return m.raw_material?.category;
      case 'quantity':
        return m.quantity;
      case 'from':
        return m.from;
      case 'to':
        return m.to;
      case 'date_of_movement':
        return m.date_of_movement?.substring(0, 10);
      case 'time':
        return m.time;
      case 'reference':
        return m.reference;
      case 'user':
        return m.user;
      default:
        return undefined;
    }
  };

  const getUniqueValues = (key: string): string[] => {
    const setVals = new Set<string>();
    for (const m of movements) {
      const v = getColumnValue(m, key);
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

  const applyExcelFilters = (data: StockMovement[], filters: Record<string, ColumnFilter>): StockMovement[] => {
    let result = [...data];
    for (const [key, f] of Object.entries(filters)) {
      if (!f || f.selectedValues.length === 0) continue;
      result = result.filter((row) => {
        const rawVal = getColumnValue(row, key);
        const valStr = rawVal === null || rawVal === undefined ? '' : String(rawVal);
        return f.selectedValues.includes(valStr);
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

  // After fetching movements, apply column filters client-side
  useEffect(() => {
    setMovements(prev => applyExcelFilters(prev, columnFilters));
    setPage(1);
  }, [columnFilters]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [showTypeFilter, setShowTypeFilter] = useState(false);
  const [showItemFilter, setShowItemFilter] = useState(false);
  const [showCategoryFilter, setShowCategoryFilter] = useState(false);
  const [showDateFilter, setShowDateFilter] = useState(false);
  const [fromDateTime, setFromDateTime] = useState('');
  const [toDateTime, setToDateTime] = useState('');

  // Summary metrics
  const [summary, setSummary] = useState({
    total: 0,
    procured: 0,
    consumed: 0,
    lastDate: '',
  });

  const typeFilterRef = useRef<HTMLDivElement>(null);
  const itemFilterRef = useRef<HTMLDivElement>(null);
  const categoryFilterRef = useRef<HTMLDivElement>(null);
  const dateFilterRef = useRef<HTMLDivElement>(null);

  // Store all unique items/categories from the full table, not filtered
  const [allItems, setAllItems] = useState<{ value: string; label: string }[]>([]);
  const [allCategories, setAllCategories] = useState<{ value: string; label: string }[]>([]);
  const [allItemNameToId, setAllItemNameToId] = useState<Record<string, string>>({});

  // On initial load, fetch all movements once to get all unique items/categories for filters
  useEffect(() => {
    (async () => {
      try {
        const res = await stockService.getStockMovements({});
        const allMovements = res.data || [];
        // Build unique items/categories from all data
        const itemNameToId: Record<string, string> = {};
        allMovements.forEach((m: any) => {
          if (m.raw_material?.name && m.raw_material?.item_id) {
            itemNameToId[m.raw_material.name] = m.raw_material.item_id;
          }
        });
        setAllItemNameToId(itemNameToId);
        setAllItems([
          ...Array.from(new Set(allMovements.map((m: any) => m.raw_material?.name).filter(Boolean)))
            .map((i: string) => ({ value: i, label: i }))
        ]);
        setAllCategories([
          ...Array.from(new Set(allMovements.map((m: any) => m.raw_material?.category).filter(Boolean)))
            .map((c: string) => ({ value: c, label: c }))
        ]);
      } catch (e) {
        // ignore
      }
    })();
  }, []);

  // Load on mount and when filters/search/sort change
  useEffect(() => {
    loadMovements();
    // eslint-disable-next-line
  }, [filters, sortBy, order]);

  // Also reload when search changes (debounced)
  useEffect(() => {
    const t = setTimeout(() => loadMovements(), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [search]);

  const loadMovements = async () => {
    setLoading(true);
    try {
      const res = await stockService.getStockMovements({
        ...filters,
        search,
        sortBy,
        order,
        fromDateTime: fromDateTime || undefined,
        toDateTime: toDateTime || undefined,
      });
      setMovements(applyExcelFilters(res.data, columnFilters));

      // Calculate summary
      let procured = 0, consumed = 0, lastDate = '';
      if (res.data && Array.isArray(res.data)) {
        procured = res.data.filter((m: StockMovement) => m.punch_in_out === 'IN').length;
        consumed = res.data.filter((m: StockMovement) => m.punch_in_out === 'OUT').length;
        lastDate = res.data.length > 0 ? res.data[0].date_of_movement?.substring(0, 10) : '';
      }
      setSummary({
        total: res.data.length,
        procured,
        consumed,
        lastDate,
      });
    } catch (e: any) {
      toast.error(e.message || 'Failed to load stock movements');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this movement? This will revert the stock.')) return;
    try {
      await stockService.deleteStockMovement(id);
      toast.success('Movement deleted');
      loadMovements();
    } catch (e: any) {
      toast.error(e.message || 'Failed to delete movement');
    }
  };

  const handleSort = (field: string) => {
    if (sortBy === field) setOrder(order === 'asc' ? 'desc' : 'asc');
    else {
      setSortBy(field);
      setOrder('asc');
    }
  };

  const handleSearch = () => {
    loadMovements();
  };

  // Unique values for filters
  const uniqueTypes = [
    { value: 'IN', label: 'Procured' },
    { value: 'OUT', label: 'Consumed' }
  ];

  // Helper for multi-select
  const toggleMultiSelect = (field: 'type' | 'item_id' | 'category', value: string) => {
    setFilters(f => {
      const arr = Array.isArray(f[field]) ? [...f[field] as string[]] : [];
      if (arr.includes(value)) {
        return { ...f, [field]: arr.filter(v => v !== value) };
      } else {
        return { ...f, [field]: [...arr, value] };
      }
    });
  };

  // Add effect to close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        typeFilterRef.current && !typeFilterRef.current.contains(event.target as Node) &&
        itemFilterRef.current && !itemFilterRef.current.contains(event.target as Node) &&
        categoryFilterRef.current && !categoryFilterRef.current.contains(event.target as Node) &&
        dateFilterRef.current && !dateFilterRef.current.contains(event.target as Node)
      ) {
        setShowTypeFilter(false);
        setShowItemFilter(false);
        setShowCategoryFilter(false);
        setShowDateFilter(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // For dropdowns, always use allItems/allCategories/allItemNameToId
  // Add "All" option at the top
  const dropdownItems = [{ value: '', label: 'All Items' }, ...allItems];
  const dropdownCategories = [{ value: '', label: 'All Categories' }, ...allCategories];

  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Pagination logic
  const totalPages = Math.ceil(movements.length / pageSize) || 1;
  const paginatedMovements = movements.slice((page - 1) * pageSize, page * pageSize);

  // Reset to page 1 when movements change
  useEffect(() => {
    setPage(1);
  }, [movements.length]);

  // Cache for PO details
  const [poDetailsCache, setPoDetailsCache] = useState<Record<string, any>>({});
  const [loadingPODetails, setLoadingPODetails] = useState<Set<string>>(new Set());

  // Helper to fetch PO details and cache them
  const fetchPODetails = async (reference: string) => {
    if (!reference || !reference.startsWith('PO-')) return null;
    if (poDetailsCache[reference]) return poDetailsCache[reference];
    if (loadingPODetails.has(reference)) return null; // Prevent duplicate requests
    
    setLoadingPODetails(prev => new Set(prev).add(reference));
    
    try {
      // Try to get PO details directly by PO number
      const res = await procurementService.getTrackingItems({ search: reference });
      if (res.success && Array.isArray(res.data) && res.data.length > 0) {
        const po = res.data.find((p: any) => p.po_number === reference);
        if (po) {
          // Fetch additional PO details to get RFQ and delivery address
          try {
            const poDetails = await procurementService.getPODetails(po.po_id);
            if (poDetails.success) {
              const fullPO = {
                ...po,
                ...poDetails.data,
                delivery_address: poDetails.data.rfq?.delivery_address || po.delivery_address
              };
              setPoDetailsCache(prev => ({ ...prev, [reference]: fullPO }));
              setLoadingPODetails(prev => {
                const newSet = new Set(prev);
                newSet.delete(reference);
                return newSet;
              });
              return fullPO;
            }
          } catch (e) {
            // Fallback to basic PO data
            setPoDetailsCache(prev => ({ ...prev, [reference]: po }));
            setLoadingPODetails(prev => {
              const newSet = new Set(prev);
              newSet.delete(reference);
              return newSet;
            });
            return po;
          }
        }
      }
    } catch (e) {
      console.error('Error fetching PO details:', e);
    }
    
    setPoDetailsCache(prev => ({ ...prev, [reference]: null }));
    setLoadingPODetails(prev => {
      const newSet = new Set(prev);
      newSet.delete(reference);
      return newSet;
    });
    return null;
  };

  // Preload PO details for all PO references in the current page
  useEffect(() => {
    const poRefs = paginatedMovements
      .map(m => m.reference)
      .filter(ref => ref && ref.startsWith('PO-') && !poDetailsCache[ref] && !loadingPODetails.has(ref));
    
    if (poRefs.length === 0) return;
    
    // Debounce the requests to prevent too many simultaneous calls
    const timeoutId = setTimeout(() => {
      poRefs.forEach(ref => { 
        fetchPODetails(ref); 
      });
    }, 100);
    
    return () => clearTimeout(timeoutId);
  }, [paginatedMovements.map(m => m.reference).join(',')]); // Only trigger when references actually change

  // Bind dropdown renderer to current state/handlers
  const renderFilterDropdown = renderFilterDropdownFactory({
    dropdownRef,
    listSearch,
    setListSearch,
    getUniqueValues,
    columnFilters,
    updateColumnFilter,
    clearColumnFilter,
  });

  return (
    <div className="space-y-6 w-full max-w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Stock Movements</h1>
          <p className="text-gray-600 text-base sm:text-sm">Track all stock in/out movements</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 w-full sm:w-auto">
          <Button onClick={() => setIsAddModalOpen(true)} className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            New Movement
          </Button>
        </div>
      </div>

      {/* Summary Cards
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 w-full">
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-primary-600">{summary.total}</div>
          <div className="text-sm text-gray-600">Total Movements</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-success-600">{summary.procured}</div>
          <div className="text-sm text-gray-600">Procured (IN)</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-warning-600">{summary.consumed}</div>
          <div className="text-sm text-gray-600">Consumed (OUT)</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-secondary-600">{summary.lastDate || '-'}</div>
          <div className="text-sm text-gray-600">Last Movement</div>
        </div>
      </div> */}

      {/* High-level date-time filter */}
      <div className="flex flex-col sm:flex-row items-center gap-4 bg-white p-4 rounded-lg shadow-sm w-full mb-2">
        <div className="flex flex-col sm:flex-row gap-2 items-center w-full">
          <label className="text-sm font-medium text-gray-700">From:</label>
          <input
            type="datetime-local"
            className="border rounded px-3 py-2 text-black"
            value={fromDateTime}
            onChange={e => setFromDateTime(e.target.value)}
          />
          <label className="text-sm font-medium text-gray-700">To:</label>
          <input
            type="datetime-local"
            className="border rounded px-3 py-2 text-black"
            value={toDateTime}
            onChange={e => setToDateTime(e.target.value)}
          />
          <Button
            className="ml-2"
            onClick={() => loadMovements()}
          >
            Filter
          </Button>
          <Button
            variant="outline"
            className="ml-2"
            onClick={() => {
              setFromDateTime('');
              setToDateTime('');
              setFilters({});
              setSearch('');
              loadMovements();
            }}
          >
            Clear
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-lg shadow-sm w-full">
        <div className="flex-1 min-w-0">
          <div className="relative flex items-center">
            <Input
              placeholder="Search movements..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-10 w-full bg-dark-700 text-black placeholder-gray-400"
              style={{
                backgroundColor: '#334155',
                color: search ? '#fff' : undefined,
              }}
              onKeyDown={e => {
                if (e.key === 'Enter') handleSearch();
              }}
            />
            <button
              type="button"
              className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 hover:text-primary-400 focus:outline-none"
              onClick={handleSearch}
              aria-label="Search"
            >
              <Search className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="w-full sm:w-auto sm:ml-2">
          <Select
            value={filters.type || ''}
            onChange={e => setFilters(f => ({ ...f, type: e.target.value }))}
            options={movementTypeOptions}
            className="min-w-[150px] w-full sm:w-auto text-black"
          />
        </div>
        {/* Add more filters as needed */}
      </div>

      {/* Table */}
      <div className="bg-white shadow-sm rounded-lg overflow-x-auto w-full">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading movements...</p>
          </div>
        ) : (
          <div className="min-w-[900px] sm:min-w-0 w-full">
            <table className="w-full text-xs sm:text-sm text-black">
              <thead className="bg-gray-50">
                <tr>
                  {/* Type Filter */}
                   <th className="px-6 py-3 cursor-pointer relative group" onClick={() => handleSort('punch_in_out')}>
                    <div className="flex items-center gap-1">
                      Type
                       <button
                        type="button"
                         className={`ml-1 inline-flex items-center justify-center rounded border px-1 py-0.5 text-gray-600 hover:bg-gray-100 ${isFilterActive('type') ? 'border-primary-500 text-primary-600' : 'border-gray-300'}`}
                        onClick={e => { e.stopPropagation(); setShowTypeFilter(v => !v); setShowItemFilter(false); setShowCategoryFilter(false); setShowDateFilter(false); }}
                        aria-label="Filter Type"
                        tabIndex={-1}
                      >
                         <FilterIcon className="h-3.5 w-3.5" />
                         <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {showTypeFilter && (
                      <div ref={typeFilterRef} className="absolute left-0 mt-2 z-20 bg-white border rounded shadow-lg p-2 min-w-[150px]">
                        {uniqueTypes.map(opt => (
                          <label key={opt.value} className="flex items-center px-2 py-1 hover:bg-primary-100 rounded cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Array.isArray(filters.type) && filters.type.includes(opt.value)}
                              onChange={() => toggleMultiSelect('type', opt.value)}
                              className="mr-2"
                            />
                            {opt.label}
                          </label>
                        ))}
                        {Array.isArray(filters.type) && filters.type.length > 0 && (
                          <button className="mt-2 text-xs text-error-600 hover:underline" onClick={e => { e.preventDefault(); setFilters(f => ({ ...f, type: [] })); setShowTypeFilter(false); }}>Clear</button>
                        )}
                      </div>
                    )}
                  </th>
                  {/* Item Filter */}
                   <th className="px-6 py-3 relative group">
                    <div className="flex items-center gap-1">
                      Item
                       <button
                        type="button"
                         className={`ml-1 inline-flex items-center justify-center rounded border px-1 py-0.5 text-gray-600 hover:bg-gray-100 ${isFilterActive('item') ? 'border-primary-500 text-primary-600' : 'border-gray-300'}`}
                        onClick={e => { e.stopPropagation(); setShowItemFilter(v => !v); setShowTypeFilter(false); setShowCategoryFilter(false); setShowDateFilter(false); }}
                        aria-label="Filter Item"
                        tabIndex={-1}
                      >
                         <FilterIcon className="h-3.5 w-3.5" />
                         <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {showItemFilter && (
                      <div ref={itemFilterRef} className="absolute left-0 mt-2 z-20 bg-white border rounded shadow-lg p-2 min-w-[180px] max-h-60 overflow-y-auto">
                        {dropdownItems.map(opt => (
                          <label key={opt.value} className="flex items-center px-2 py-1 hover:bg-primary-100 rounded cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Array.isArray(filters.item_id) && allItemNameToId[opt.value] && filters.item_id.includes(allItemNameToId[opt.value])}
                              onChange={() => toggleMultiSelect('item_id', allItemNameToId[opt.value])}
                              className="mr-2"
                            />
                            {opt.label}
                          </label>
                        ))}
                        {Array.isArray(filters.item_id) && filters.item_id.length > 0 && (
                          <button className="mt-2 text-xs text-error-600 hover:underline" onClick={e => { e.preventDefault(); setFilters(f => ({ ...f, item_id: [] })); setShowItemFilter(false); }}>Clear</button>
                        )}
                      </div>
                    )}
                  </th>
                  {/* Category Filter */}
                   <th className="px-6 py-3 relative group">
                    <div className="flex items-center gap-1">
                      Category
                       <button
                        type="button"
                         className={`ml-1 inline-flex items-center justify-center rounded border px-1 py-0.5 text-gray-600 hover:bg-gray-100 ${isFilterActive('category') ? 'border-primary-500 text-primary-600' : 'border-gray-300'}`}
                        onClick={e => { e.stopPropagation(); setShowCategoryFilter(v => !v); setShowTypeFilter(false); setShowItemFilter(false); setShowDateFilter(false); }}
                        aria-label="Filter Category"
                        tabIndex={-1}
                      >
                         <FilterIcon className="h-3.5 w-3.5" />
                         <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {showCategoryFilter && (
                      <div ref={categoryFilterRef} className="absolute left-0 mt-2 z-20 bg-white border rounded shadow-lg p-2 min-w-[150px] max-h-60 overflow-y-auto">
                        {dropdownCategories.map(opt => (
                          <label key={opt.value} className="flex items-center px-2 py-1 hover:bg-primary-100 rounded cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Array.isArray(filters.category) && filters.category.includes(opt.value)}
                              onChange={() => toggleMultiSelect('category', opt.value)}
                              className="mr-2"
                            />
                            {opt.label}
                          </label>
                        ))}
                        {Array.isArray(filters.category) && filters.category.length > 0 && (
                          <button className="mt-2 text-xs text-error-600 hover:underline" onClick={e => { e.preventDefault(); setFilters(f => ({ ...f, category: [] })); setShowCategoryFilter(false); }}>Clear</button>
                        )}
                      </div>
                    )}
                  </th>
                   <th className="px-6 py-3 relative">
                     <div className="flex items-center gap-2">
                       <span>Quantity</span>
                       <button
                         type="button"
                         className={`ml-1 inline-flex items-center justify-center rounded border px-1 py-0.5 text-gray-600 hover:bg-gray-100 ${isFilterActive('quantity') ? 'border-primary-500 text-primary-600' : 'border-gray-300'}`}
                         onClick={(e) => { e.stopPropagation(); setOpenFilterFor(prev => prev === 'quantity' ? null : 'quantity'); setListSearch(''); }}
                         aria-label={`Filter Quantity`}
                       >
                         <FilterIcon className="h-3.5 w-3.5" />
                         <ChevronDown className="h-3.5 w-3.5" />
                       </button>
                     </div>
                     {openFilterFor === 'quantity' && (
                       <div className="absolute left-0">
                         {renderFilterDropdown('quantity')}
                       </div>
                     )}
                   </th>
                   <th className="px-6 py-3 relative">
                     <div className="flex items-center gap-2">
                       <span>From</span>
                       <button
                         type="button"
                         className={`ml-1 inline-flex items-center justify-center rounded border px-1 py-0.5 text-gray-600 hover:bg-gray-100 ${isFilterActive('from') ? 'border-primary-500 text-primary-600' : 'border-gray-300'}`}
                         onClick={(e) => { e.stopPropagation(); setOpenFilterFor(prev => prev === 'from' ? null : 'from'); setListSearch(''); }}
                         aria-label={`Filter From`}
                       >
                         <FilterIcon className="h-3.5 w-3.5" />
                         <ChevronDown className="h-3.5 w-3.5" />
                       </button>
                     </div>
                     {openFilterFor === 'from' && (
                       <div className="absolute left-0">
                         {renderFilterDropdown('from')}
                       </div>
                     )}
                   </th>
                   <th className="px-6 py-3 relative">
                     <div className="flex items-center gap-2">
                       <span>To</span>
                       <button
                         type="button"
                         className={`ml-1 inline-flex items-center justify-center rounded border px-1 py-0.5 text-gray-600 hover:bg-gray-100 ${isFilterActive('to') ? 'border-primary-500 text-primary-600' : 'border-gray-300'}`}
                         onClick={(e) => { e.stopPropagation(); setOpenFilterFor(prev => prev === 'to' ? null : 'to'); setListSearch(''); }}
                         aria-label={`Filter To`}
                       >
                         <FilterIcon className="h-3.5 w-3.5" />
                         <ChevronDown className="h-3.5 w-3.5" />
                       </button>
                     </div>
                     {openFilterFor === 'to' && (
                       <div className="absolute left-0">
                         {renderFilterDropdown('to')}
                       </div>
                     )}
                   </th>
                  {/* Date Filter */}
                   <th className="px-6 py-3 cursor-pointer relative group" onClick={() => handleSort('date_of_movement')}>
                     <div className="flex items-center gap-2">
                       <span>Date</span>
                       <button
                         type="button"
                         className={`ml-1 inline-flex items-center justify-center rounded border px-1 py-0.5 text-gray-600 hover:bg-gray-100 ${isFilterActive('date_of_movement') ? 'border-primary-500 text-primary-600' : 'border-gray-300'}`}
                         onClick={(e) => { e.stopPropagation(); setOpenFilterFor(prev => prev === 'date_of_movement' ? null : 'date_of_movement'); setListSearch(''); }}
                         aria-label={`Filter Date`}
                       >
                         <FilterIcon className="h-3.5 w-3.5" />
                         <ChevronDown className="h-3.5 w-3.5" />
                       </button>
                     </div>
                     {openFilterFor === 'date_of_movement' && (
                       <div className="absolute left-0">
                         {renderFilterDropdown('date_of_movement')}
                       </div>
                     )}
                   </th>
                   <th className="px-6 py-3 relative">
                     <div className="flex items-center gap-2">
                       <span>Time</span>
                       <button
                         type="button"
                         className={`ml-1 inline-flex items-center justify-center rounded border px-1 py-0.5 text-gray-600 hover:bg-gray-100 ${isFilterActive('time') ? 'border-primary-500 text-primary-600' : 'border-gray-300'}`}
                         onClick={(e) => { e.stopPropagation(); setOpenFilterFor(prev => prev === 'time' ? null : 'time'); setListSearch(''); }}
                         aria-label={`Filter Time`}
                       >
                         <FilterIcon className="h-3.5 w-3.5" />
                         <ChevronDown className="h-3.5 w-3.5" />
                       </button>
                     </div>
                     {openFilterFor === 'time' && (
                       <div className="absolute left-0">
                         {renderFilterDropdown('time')}
                       </div>
                     )}
                   </th>
                   <th className="px-6 py-3 relative">
                     <div className="flex items-center gap-2">
                       <span>Reference</span>
                       <button
                         type="button"
                         className={`ml-1 inline-flex items-center justify-center rounded border px-1 py-0.5 text-gray-600 hover:bg-gray-100 ${isFilterActive('reference') ? 'border-primary-500 text-primary-600' : 'border-gray-300'}`}
                         onClick={(e) => { e.stopPropagation(); setOpenFilterFor(prev => prev === 'reference' ? null : 'reference'); setListSearch(''); }}
                         aria-label={`Filter Reference`}
                       >
                         <FilterIcon className="h-3.5 w-3.5" />
                         <ChevronDown className="h-3.5 w-3.5" />
                       </button>
                     </div>
                     {openFilterFor === 'reference' && (
                       <div className="absolute left-0">
                         {renderFilterDropdown('reference')}
                       </div>
                     )}
                   </th>
                   <th className="px-6 py-3 relative">
                     <div className="flex items-center gap-2">
                       <span>User</span>
                       <button
                         type="button"
                         className={`ml-1 inline-flex items-center justify-center rounded border px-1 py-0.5 text-gray-600 hover:bg-gray-100 ${isFilterActive('user') ? 'border-primary-500 text-primary-600' : 'border-gray-300'}`}
                         onClick={(e) => { e.stopPropagation(); setOpenFilterFor(prev => prev === 'user' ? null : 'user'); setListSearch(''); }}
                         aria-label={`Filter User`}
                       >
                         <FilterIcon className="h-3.5 w-3.5" />
                         <ChevronDown className="h-3.5 w-3.5" />
                       </button>
                     </div>
                     {openFilterFor === 'user' && (
                       <div className="absolute left-0">
                         {renderFilterDropdown('user')}
                       </div>
                     )}
                   </th>
                  <th className="px-6 py-3">Image</th>
                  <th className="px-6 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 text-black">
                {paginatedMovements.length === 0 && (
                  <tr>
                    <td colSpan={12} className="py-8 text-center text-gray-500">
                      No stock movements found.
                    </td>
                  </tr>
                )}
                {paginatedMovements.map(m => {
                  // Show supplier and delivery address for PO-based movements
                  let fromValue = m.from;
                  let toValue = m.to;
                  if (m.reference && m.reference.startsWith('PO-')) {
                    const po = poDetailsCache[m.reference];
                    if (po) {
                      fromValue = `Supplier: ${po.supplier_name || '-'}`;
                      // Use delivery_address from PO details (RFQ delivery address)
                      toValue = po.delivery_address || 
                               (po.rfq && po.rfq.delivery_address) || 
                               po.to || 
                               '-';
                    }
                  }
                  return (
                    <tr key={m.movement_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <Badge variant={m.punch_in_out === 'IN' ? 'success' : 'warning'}>
                          {m.punch_in_out === 'IN' ? 'Procured' : 'Consumed'}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">{m.raw_material?.name || '-'}</td>
                      <td className="px-6 py-4">{m.raw_material?.category || '-'}</td>
                      <td className="px-6 py-4 font-bold">{m.quantity}</td>
                      <td className="px-6 py-4">{fromValue || '-'}</td>
                      <td className="px-6 py-4">{toValue || '-'}</td>
                      <td className="px-6 py-4">{m.date_of_movement?.substring(0, 10)}</td>
                      <td className="px-6 py-4">{m.time || '-'}</td> {/* <-- Added */}
                      <td className="px-6 py-4">{m.reference}{m.po_number ? <span className="ml-1 text-xs text-primary-600">(PO)</span> : ''}</td>
                      <td className="px-6 py-4">{m.user}</td>
                      <td className="px-6 py-4">
                        {m.image ? <img src={`data:image/*;base64,${m.image}`} alt="Movement" className="w-8 h-8 object-cover rounded" /> : '-'}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => handleDelete(m.movement_id)}
                          className="flex items-center text-error-600 hover:text-error-900 px-2 py-1 rounded transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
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
            {paginatedMovements.length === 0 && !loading && (
              <div className="text-center py-8">
                <p className="text-gray-500">No stock movements found</p>
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="mt-2 text-primary-600 hover:text-primary-800 font-medium"
                >
                  Add your first movement
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {/* AddStockMovementModal */}
      <AddStockMovementModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdded={loadMovements}
      />
    </div>
  );
};

export default StockMovements;

// Shared render for value dropdown
function renderFilterDropdownFactory(
  params: {
    dropdownRef: React.MutableRefObject<HTMLDivElement | null>;
    listSearch: string;
    setListSearch: (v: string) => void;
    getUniqueValues: (key: string) => string[];
    columnFilters: Record<string, { selectedValues: string[] }>;
    updateColumnFilter: (key: string, updater: (prev?: { selectedValues: string[] }) => { selectedValues: string[] }) => void;
    clearColumnFilter: (key: string) => void;
  }
) {
  const { dropdownRef, listSearch, setListSearch, getUniqueValues, columnFilters, updateColumnFilter, clearColumnFilter } = params;
  return function renderFilterDropdown(key: string) {
    const f = columnFilters[key] || { selectedValues: [] };
    const allValues = getUniqueValues(key).filter(v => v.toLowerCase().includes(listSearch.toLowerCase()));
    const allChecked = f.selectedValues.length === 0 ? false : allValues.length > 0 && allValues.every(v => f.selectedValues.includes(v));
    return (
      <div ref={dropdownRef} className="absolute z-20 mt-2 w-72 bg-white border border-gray-200 rounded-md shadow-lg p-3 text-sm" role="menu">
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
          <Button variant="outline" size="sm" onClick={() => { /* closed by header state */ }}>Close</Button>
          <Button size="sm" onClick={() => { /* apply is instant */ }}>Apply</Button>
        </div>
      </div>
    );
  };
}

// (no-op)
