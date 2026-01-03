import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search, Plus, Filter as FilterIcon, AlertCircle, Eye, ChevronDown, X } from 'lucide-react';
import { supplierService, Supplier, SupplierFilters } from '../../services/supplierService';
import { formatCurrency, formatPercentage, formatRating } from '../../utils/format';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Badge from '../ui/Badge';
import AddSupplierModal from './AddSupplierModal';
import EditSupplierModal from './EditSupplierModal';
import SupplierViewModal from './SupplierViewModal';
import toast from 'react-hot-toast';
import DeleteSupplierModal from './DeleteSupplierModal';

const SupplierTable: React.FC = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [allSuppliers, setAllSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    blocked: 0,
    averageRating: 0,
    avgLeadTime: 0,
  });

  // Pagination state
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Excel-like Column Filters
  type TextOperator = 'contains' | 'doesNotContain' | 'beginsWith' | 'endsWith' | 'equals' | 'notEquals';
  type NumberOperator = 'equals' | 'notEquals' | 'greaterThan' | 'greaterThanOrEqual' | 'lessThan' | 'lessThanOrEqual' | 'between';
  type ColumnFilter =
    | { kind: 'text'; selectedValues: string[]; operator?: TextOperator; value?: string }
    | { kind: 'number'; selectedValues: string[]; operator?: NumberOperator; value?: string; value2?: string };
  const [columnFilters, setColumnFilters] = useState<Record<string, ColumnFilter>>({});
  const [openFilterFor, setOpenFilterFor] = useState<string | null>(null);
  const [listSearch, setListSearch] = useState<string>('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  // Debounced search effect
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadSuppliers();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, sortBy, sortOrder]);

  // Add explicit search trigger for button
  const handleSearch = () => {
    loadSuppliers();
  };

  const loadSuppliers = async () => {
    try {
      setLoading(true);
      setError(null);

      const filters: SupplierFilters = {
        search: searchTerm || undefined,
        sortBy,
        order: sortOrder,
      };

      const response = await supplierService.getSuppliers(filters);
      setAllSuppliers(response.data.suppliers);
      // Apply existing column filters on fresh data
      const filtered = applyExcelFilters(response.data.suppliers, columnFilters);
      setSuppliers(filtered);
      setSummary(response.data.summary);
    } catch (error: any) {
      console.error('Failed to load suppliers:', error);
      setError(error.message || 'Failed to load suppliers');
      toast.error(error.message || 'Failed to load suppliers');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusToggle = async (supplier: Supplier) => {
    try {
      const newStatus = supplier.status === 'ACTIVE' ? 'BLOCKED' : 'ACTIVE';
      await supplierService.updateSupplierStatus(supplier.supplier_id, newStatus);
      await loadSuppliers();
      toast.success(`Supplier ${newStatus.toLowerCase()} successfully`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update supplier status');
    }
  };

  const handleEdit = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setIsEditModalOpen(true);
  };

  const handleView = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setIsViewModalOpen(true);
  };

  const handleSupplierAdded = () => {
    loadSuppliers();
    setIsAddModalOpen(false);
  };

  const handleSupplierUpdated = () => {
    loadSuppliers();
    setIsEditModalOpen(false);
    setSelectedSupplier(null);
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 0; i < fullStars; i++) {
      stars.push(<span key={i} className="text-yellow-400">★</span>);
    }

    if (hasHalfStar) {
      stars.push(<span key="half" className="text-yellow-400">☆</span>);
    }

    const emptyStars = 5 - Math.ceil(rating);
    for (let i = 0; i < emptyStars; i++) {
      stars.push(<span key={`empty-${i}`} className="text-gray-300">☆</span>);
    }

    return stars;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return <Badge variant="success">Active</Badge>;
      case 'BLOCKED':
        return <Badge variant="error">Blocked</Badge>;
      case 'PENDING':
        return <Badge variant="warning">Pending</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  // Recompute filtered data when filters change
  useEffect(() => {
    const filtered = applyExcelFilters(allSuppliers, columnFilters);
    const sorted = applySort(filtered, sortBy, sortOrder);
    setSuppliers(sorted);
    setPage(1);
  }, [allSuppliers, columnFilters, sortBy, sortOrder]);

  // Helpers for Excel-like filtering
  const getRawMaterials = (supplier: any) => {
    if (!supplier.rawMaterials || supplier.rawMaterials.length === 0) return '-';
    return supplier.rawMaterials
      .map((rm: any) => rm.rawMaterial?.name || rm.raw_material_id)
      .filter(Boolean)
      .join(', ');
  };

  const getColumnValue = (s: Supplier, key: string): string | number | null | undefined => {
    switch (key) {
      case 'supplier_name':
        return s.supplier_name;
      case 'category':
        return s.category;
      case 'products':
        return getRawMaterials(s as any);
      case 'rating':
        return s.rating;
      case 'on_time_delivery':
        return s.on_time_delivery;
      case 'quality_score':
        return s.quality_score;
      case 'total_orders':
        return s.total_orders;
      case 'total_value':
        return s.total_value;
      case 'lead_time':
        return (s as any).lead_time;
      case 'status':
        return s.status;
      default:
        return undefined;
    }
  };

  const getColumnKind = (key: string): ColumnFilter['kind'] => {
    const numberCols = new Set([
      'rating',
      'on_time_delivery',
      'quality_score',
      'total_orders',
      'total_value',
      'lead_time',
    ]);
    return numberCols.has(key) ? 'number' : 'text';
  };

  const applyExcelFilters = (
    data: Supplier[],
    filters: Record<string, ColumnFilter>
  ): Supplier[] => {
    let result = [...data];
    for (const [key, f] of Object.entries(filters)) {
      if (!f) continue;
      const hasSelected = f.selectedValues && f.selectedValues.length > 0;
      const hasCondition = f.operator && (f.value !== undefined && f.value !== '');
      if (!hasSelected && !hasCondition) continue;

      result = result.filter((row) => {
        const rawVal = getColumnValue(row, key);
        const valStr = rawVal === null || rawVal === undefined ? '' : String(rawVal).toLowerCase();

        let passSelected = true;
        if (hasSelected) {
          passSelected = f.selectedValues.map(v => v.toLowerCase()).includes(valStr);
        }

        let passCondition = true;
        if (hasCondition) {
          if (f.kind === 'text') {
            const comp = (f.value || '').toLowerCase();
            switch (f.operator) {
              case 'contains':
                passCondition = valStr.includes(comp);
                break;
              case 'doesNotContain':
                passCondition = !valStr.includes(comp);
                break;
              case 'beginsWith':
                passCondition = valStr.startsWith(comp);
                break;
              case 'endsWith':
                passCondition = valStr.endsWith(comp);
                break;
              case 'equals':
                passCondition = valStr === comp;
                break;
              case 'notEquals':
                passCondition = valStr !== comp;
                break;
              default:
                passCondition = true;
            }
          } else {
            const num = Number(rawVal);
            const v1 = Number(f.value);
            const v2 = Number(f.value2);
            switch (f.operator) {
              case 'equals':
                passCondition = num === v1;
                break;
              case 'notEquals':
                passCondition = num !== v1;
                break;
              case 'greaterThan':
                passCondition = num > v1;
                break;
              case 'greaterThanOrEqual':
                passCondition = num >= v1;
                break;
              case 'lessThan':
                passCondition = num < v1;
                break;
              case 'lessThanOrEqual':
                passCondition = num <= v1;
                break;
              case 'between':
                if (!isNaN(v1) && !isNaN(v2)) {
                  passCondition = num >= Math.min(v1, v2) && num <= Math.max(v1, v2);
                } else {
                  passCondition = true;
                }
                break;
              default:
                passCondition = true;
            }
          }
        }
        return passSelected && passCondition;
      });
    }
    return result;
  };

  const applySort = (data: Supplier[], key: string, order: 'asc' | 'desc'): Supplier[] => {
    const sorted = [...data].sort((a, b) => {
      const va = getColumnValue(a, key);
      const vb = getColumnValue(b, key);
      const na = typeof va === 'number' ? va : Number(va);
      const nb = typeof vb === 'number' ? vb : Number(vb);
      const bothNumbers = !isNaN(na) && !isNaN(nb);
      if (bothNumbers) {
        return na - nb;
      }
      const sa = va === null || va === undefined ? '' : String(va);
      const sb = vb === null || vb === undefined ? '' : String(vb);
      return sa.localeCompare(sb, undefined, { numeric: true, sensitivity: 'base' });
    });
    return order === 'asc' ? sorted : sorted.reverse();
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
    if (openFilterFor) {
      document.addEventListener('mousedown', onClickOutside);
    }
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [openFilterFor]);

  // Reset to page 1 when search/sort change
  useEffect(() => {
    setPage(1);
  }, [searchTerm, sortBy, sortOrder]);

  // Pagination logic
  const totalPages = Math.ceil(suppliers.length / pageSize) || 1;
  const paginatedSuppliers = suppliers.slice((page - 1) * pageSize, page * pageSize);

  const getUniqueValues = (key: string): string[] => {
    const set = new Set<string>();
    for (const s of allSuppliers) {
      const v = getColumnValue(s, key);
      const str = v === null || v === undefined ? '' : String(v);
      set.add(str);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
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
    setColumnFilters(prev => ({ ...prev, [key]: { kind: getColumnKind(key), selectedValues: [] } as ColumnFilter }));
  };

  const renderFilterDropdown = (key: string) => {
    const kind = getColumnKind(key);
    const f = columnFilters[key] || { kind, selectedValues: [] } as ColumnFilter;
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
                updateColumnFilter(key, () => ({ kind, selectedValues: [...allValues] } as ColumnFilter));
              } else {
                updateColumnFilter(key, () => ({ kind, selectedValues: [] } as ColumnFilter));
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
                  updateColumnFilter(key, () => ({ kind, selectedValues: Array.from(selected) } as ColumnFilter));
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

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Supplier Management</h1>
            <p className="text-gray-600">Manage your suppliers and track their performance</p>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-error-200 p-6">
          <div className="flex items-center space-x-3">
            <AlertCircle className="h-6 w-6 text-error-600" />
            <div>
              <h3 className="text-lg font-medium text-error-900">Error Loading Suppliers</h3>
              <p className="text-error-700">{error}</p>
              <button
                onClick={loadSuppliers}
                className="mt-2 text-error-600 hover:text-error-800 font-medium"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full max-w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Supplier Management</h1>
          <p className="text-gray-600 text-base sm:text-sm">Manage your suppliers and track their performance</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 w-full sm:w-auto">
          {/* <Button variant="outline" size="sm" className="w-full sm:w-auto">
            <Filter className="h-4 w-4 mr-2" />
            Performance Report
          </Button> */}
          <Button onClick={() => setIsAddModalOpen(true)} className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            Add Supplier
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-5 gap-4 w-full">
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-primary-600">{summary.total}</div>
          <div className="text-sm text-gray-600">Total Suppliers</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-success-600">{summary.active}</div>
          <div className="text-sm text-gray-600">Active Suppliers</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-error-600">{summary.blocked}</div>
          <div className="text-sm text-gray-600">Blocked Suppliers</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-warning-600">{formatRating(summary.averageRating)}</div>
          <div className="text-sm text-gray-600">Average Rating</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-secondary-600">
            {summary.avgLeadTime !== undefined && summary.avgLeadTime !== null
              ? `${Math.round(summary.avgLeadTime) + 1} days`
              : '-'}
          </div>
          <div className="text-sm text-gray-600">Avg. Lead Time</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-lg shadow-sm w-full text-black">
        <div className="flex-1 min-w-0">
          <div className="relative flex items-center">
            <Input
              placeholder="Search suppliers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-full bg-dark-700 text-black placeholder-gray-400"
              style={{
                backgroundColor: '#334155',
                color: searchTerm ? '#fff' : undefined,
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
      </div>

      {/* Table */}
      <div className="bg-white shadow-sm rounded-lg overflow-x-auto w-full">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading suppliers...</p>
          </div>
        ) : (
          <div className="min-w-[900px] sm:min-w-0 w-full">
            <table className="w-full text-xs sm:text-sm text-black">
              <thead className="bg-gray-50">
                <tr>
                  {[
                    { label: 'Supplier', key: 'supplier_name' },
                    { label: 'Category', key: 'category' },
                    { label: 'Products', key: 'products' },
                    { label: 'Rating', key: 'rating' },
                    { label: 'On-Time Delivery', key: 'on_time_delivery' },
                    { label: 'Quality Score', key: 'quality_score' },
                    { label: 'Total Orders', key: 'total_orders' },
                    { label: 'Total Value', key: 'total_value' },
                    { label: 'Lead Time', key: 'lead_time' },
                    { label: 'Status', key: 'status' },
                  ].map(col => (
                    <th key={col.key} className="px-6 py-3 text-left relative">
                      <div className="flex items-center gap-2">
                        <span>{col.label}</span>
                        <button
                          type="button"
                          className={`ml-1 inline-flex items-center justify-center rounded border px-1 py-0.5 text-gray-600 hover:bg-gray-100 ${isFilterActive(col.key) ? 'border-primary-500 text-primary-600' : 'border-gray-300'}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenFilterFor(prev => prev === col.key ? null : col.key);
                            setListSearch('');
                          }}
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
                  <th className="px-6 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 text-black">
                {paginatedSuppliers.map((supplier) => (
                  <tr key={supplier.supplier_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-semibold">{supplier.supplier_name}</td>
                    <td className="px-6 py-4">{supplier.category}</td>
                    <td className="px-6 py-4">{getRawMaterials(supplier)}</td> {/* <-- New column */}
                    <td className="px-6 py-4">{supplier.rating?.toFixed(1)} {renderStars(supplier.rating)}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${supplier.on_time_delivery >= 90 ? 'bg-success-100 text-success-800' : supplier.on_time_delivery >= 80 ? 'bg-warning-100 text-warning-800' : 'bg-error-100 text-error-800'}`}>
                        {supplier.on_time_delivery}%
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${supplier.quality_score >= 90 ? 'bg-success-100 text-success-800' : supplier.quality_score >= 80 ? 'bg-warning-100 text-warning-800' : 'bg-error-100 text-error-800'}`}>
                        {supplier.quality_score}%
                      </span>
                    </td>
                    <td className="px-6 py-4">{supplier.total_orders}</td>
                    <td className="px-6 py-4">{formatCurrency(supplier.total_value)}</td>
                    <td className="px-6 py-4">{supplier.lead_time !== undefined && supplier.lead_time !== null ? `${supplier.lead_time.toFixed(1)} days` : '-'}</td>
                    <td className="px-6 py-4">
                      {getStatusBadge(supplier.status)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleView(supplier)}
                          className="text-primary-600 hover:text-primary-900"
                        >
                          <Eye className="h-4 w-4" />
                          <span className="ml-1">View</span>
                        </button>
                        <button
                          onClick={() => handleStatusToggle(supplier)}
                          className={`px-3 py-1 rounded-full text-xs font-medium text-black ${
                            supplier.status === 'ACTIVE'
                              ? 'bg-error-100 text-error-800 hover:bg-error-200'
                              : 'bg-success-100 text-success-800 hover:bg-success-200'
                          }`}
                        >
                          {supplier.status === 'ACTIVE' ? 'Block' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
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

            {suppliers.length === 0 && !loading && (
              <div className="text-center py-8">
                <p className="text-gray-500">No suppliers found</p>
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="mt-2 text-primary-600 hover:text-primary-800 font-medium"
                >
                  Add your first supplier
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      <AddSupplierModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSupplierAdded={handleSupplierAdded}
      />

      <EditSupplierModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        supplier={selectedSupplier}
        onSupplierUpdated={handleSupplierUpdated}
      />

      <DeleteSupplierModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        supplier={selectedSupplier}
        onSupplierDeleted={() => {
          setIsDeleteModalOpen(false);
          loadSuppliers();
        }}
      />

      <SupplierViewModal
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false);
          setSelectedSupplier(null);
        }}
        supplier={selectedSupplier}
        onEdit={() => {
          setIsViewModalOpen(false);
          setIsEditModalOpen(true);
        }}
        onStatusToggle={handleStatusToggle}
        onDelete={() => {
          setIsViewModalOpen(false);
          setIsDeleteModalOpen(true);
        }}
      />
    </div>
  );
};

export default SupplierTable;