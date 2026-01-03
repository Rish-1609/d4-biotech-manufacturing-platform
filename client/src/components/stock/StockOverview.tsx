import React, { useEffect, useRef, useState } from 'react';
import { stockService, StockItem, StockMetrics } from '../../services/stockService';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Badge from '../ui/Badge';
import AddStockModal from './AddStockModal';
import EditStockModal from './EditStockModal';
import ViewStockModal from './ViewStockModal';
import toast from 'react-hot-toast';
import { Filter as FilterIcon, ChevronDown, X } from 'lucide-react';

const StockOverview: React.FC = () => {
  const [items, setItems] = useState<StockItem[]>([]);
  const [allItemsData, setAllItemsData] = useState<StockItem[]>([]);
  const [metrics, setMetrics] = useState<StockMetrics>({
    totalItems: 0,
    totalValue: 0,
    lowStockItems: 0,
    outOfStockItems: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<StockItem | null>(null);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [modalImageSrc, setModalImageSrc] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Excel-like column filters
  type ColumnFilter = { selectedValues: string[] };
  const [columnFilters, setColumnFilters] = useState<Record<string, ColumnFilter>>({});
  const [openFilterFor, setOpenFilterFor] = useState<string | null>(null);
  const [listSearch, setListSearch] = useState<string>('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const [sortBy, setSortBy] = useState<string>('item_id');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    loadStock();
  }, []);

  const loadStock = async () => {
    setLoading(true);
    try {
      const res = await stockService.getStockOverview();
      console.log('Stock overview response:', res);
      setAllItemsData(res.data.items);
      setItems(applySort(applyExcelFilters(res.data.items, columnFilters), sortBy, sortOrder));
      setMetrics(res.data.metrics);
    } catch (e: any) {
      console.error('Error loading stock:', e);
      toast.error(e.message || 'Failed to load stock overview');
      setAllItemsData([]);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    // Optionally implement search/filter logic
  };

  // Recompute on filter/sort change
  useEffect(() => {
    const filtered = applyExcelFilters(allItemsData, columnFilters);
    const sorted = applySort(filtered, sortBy, sortOrder);
    setItems(sorted);
    setPage(1);
  }, [allItemsData, columnFilters, sortBy, sortOrder]);

  // Pagination logic
  const totalPages = Math.ceil(items.length / pageSize) || 1;
  const paginatedItems = items.slice((page - 1) * pageSize, page * pageSize);

  // Reset to page 1 when items change
  useEffect(() => {
    setPage(1);
  }, [items.length]);

  // Helpers for Excel-like filtering
  const getStatus = (item: StockItem): string => {
    if (item.live_stock === 0) return 'OUT';
    if (item.live_stock <= item.minimum_level) return 'LOW';
    return 'IN';
  };

  const getColumnValue = (i: StockItem, key: string): string | number | null | undefined => {
    switch (key) {
      case 'item_id':
        return i.item_id;
      case 'name':
        return i.raw_material?.name;
      case 'category':
        return i.category || i.raw_material?.category;
      case 'type':
        return i.type || i.raw_material?.type;
      case 'supplier_name':
        return i.supplier_name;
      case 'live_stock':
        return i.live_stock;
      case 'moq':
        return i.moq ?? i.raw_material?.moq;
      case 'uom':
        return i.uom || i.raw_material?.uom;
      case 'lead_time':
        return i.lead_time;
      case 'specification':
        return i.specification || i.raw_material?.specification;
      case 'location':
        return i.warehouse?.name;
      case 'status':
        return getStatus(i);
      default:
        return undefined;
    }
  };

  const numberCols = new Set([ 'live_stock', 'moq', 'lead_time' ]);
  const getColumnKind = (key: string) => (numberCols.has(key) ? 'number' : 'text');

  const applyExcelFilters = (data: StockItem[], filters: Record<string, ColumnFilter>): StockItem[] => {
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

  const applySort = (data: StockItem[], key: string, order: 'asc' | 'desc'): StockItem[] => {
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

  const getUniqueValues = (key: string): string[] => {
    const setVals = new Set<string>();
    for (const i of allItemsData) {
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

  return (
    <div className="space-y-6 w-full max-w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Stock Overview</h1>
          <p className="text-gray-600 text-base sm:text-sm">Monitor your inventory in real time</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 w-full sm:w-auto">
          {/* <Button variant="outline" size="sm" className="w-full sm:w-auto">
            Export
          </Button> */}
          <Button onClick={() => setIsAddModalOpen(true)} className="w-full sm:w-auto">
            + Add Item
          </Button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 w-full">
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-primary-600">{metrics.totalItems}</div>
          <div className="text-sm text-gray-600">Total Items</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-success-600">${metrics.totalValue.toLocaleString()}</div>
          <div className="text-sm text-gray-600">Total Value</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-warning-600">{metrics.lowStockItems}</div>
          <div className="text-sm text-gray-600">Low Stock Items</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-error-600">{metrics.outOfStockItems}</div>
          <div className="text-sm text-gray-600">Out of Stock</div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white shadow-sm rounded-lg overflow-x-auto w-full">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading stock...</p>
          </div>
        ) : (
          <div className="min-w-[700px] sm:min-w-0 w-full">
            <table className="w-full text-xs sm:text-sm text-black">
              <thead className="bg-gray-50">
                <tr>
                  {[
                    { label: 'Item ID', key: 'item_id' },
                    { label: 'Item Name', key: 'name' },
                    { label: 'Category', key: 'category' },
                    { label: 'Type', key: 'type' },
                    { label: 'Supplier Name', key: 'supplier_name' },
                    { label: 'Current Stock', key: 'live_stock' },
                    { label: 'MOQ', key: 'moq' },
                    { label: 'UOM', key: 'uom' },
                    { label: 'Lead Time', key: 'lead_time' },
                    { label: 'Specification', key: 'specification' },
                    { label: 'Location', key: 'location' },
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
                  <th className="px-6 py-3">Image</th>
                  <th className="px-6 py-3">Min/Max</th>
                  <th className="px-6 py-3">Value</th>
                  <th className="px-6 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 text-black">
                {paginatedItems.map((item) => (
                  <tr key={item.stock_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-semibold">{item.item_id}</td>
                    <td className="px-6 py-4">{item.raw_material.name}</td>
                    <td className="px-6 py-4">{item.category}</td>
                    <td className="px-6 py-4">{item.type}</td>
                    <td className="px-6 py-4">{item.supplier_name}</td>
                    {/* <td className="px-6 py-4">
                      {item.supplier_pocs && item.supplier_pocs.length > 0 ? (
                        <div className="space-y-1">
                          {item.supplier_pocs.map((poc, idx) => (
                            <div key={idx} className="flex items-center space-x-2">
                              <span>{poc.name}</span>
                              <a
                                href={`mailto:${poc.email}`}
                                className="text-primary-600 underline"
                                title={`Mail to ${poc.email}`}
                              >
                                {poc.email}
                              </a>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td> */}
                    <td className="px-6 py-4">{item.live_stock}</td>
                    <td className="px-6 py-4">{item.moq}</td>
                    <td className="px-6 py-4">{item.uom}</td>
                    <td className="px-6 py-4">{item.lead_time !== undefined && item.lead_time !== null ? `${item.lead_time} days` : '-'}</td>
                    <td className="px-6 py-4">{item.specification}</td>
                    <td className="px-6 py-4">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt="Stock"
                          className="w-10 h-10 object-cover rounded cursor-pointer hover:opacity-80 transition"
                          onClick={() => {
                            setModalImageSrc(item.image || null);
                            setImageModalOpen(true);
                          }}
                        />
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4">{item.minimum_level} / {item.maximum_level}</td>
                    <td className="px-6 py-4">${(item.live_stock * item.rate).toLocaleString()}</td>
                    <td className="px-6 py-4">{item.warehouse.name}</td>
                    <td className="px-6 py-4">
                      {item.live_stock === 0 ? (
                        <Badge variant="error">Out of Stock</Badge>
                      ) : item.live_stock <= item.minimum_level ? (
                        <Badge variant="warning">Low Stock</Badge>
                      ) : (
                        <Badge variant="success">In Stock</Badge>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => { setSelectedItem(item); setIsViewModalOpen(true); }}
                          className="text-primary-600 hover:text-primary-900"
                        >
                          <span>👁️</span>
                        </button>
                        <button
                          onClick={() => { setSelectedItem(item); setIsEditModalOpen(true); }}
                          className="text-primary-600 hover:text-primary-900"
                        >
                          <span>✏️</span>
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
            {paginatedItems.length === 0 && !loading && (
              <div className="text-center py-8">
                <p className="text-gray-500">No stock items found</p>
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="mt-2 text-primary-600 hover:text-primary-800 font-medium"
                >
                  Add your first item
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Image Modal */}
      {imageModalOpen && modalImageSrc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
          <div className="relative bg-transparent">
            <button
              className="absolute top-2 right-2 bg-white rounded-full p-1 shadow hover:bg-gray-100"
              onClick={() => setImageModalOpen(false)}
              aria-label="Close"
            >
              <span className="text-xl font-bold text-gray-700">&times;</span>
            </button>
            <img
              src={modalImageSrc}
              alt="Full Stock"
              className="max-w-[90vw] max-h-[80vh] rounded shadow-lg border-2 border-white"
              onClick={() => setImageModalOpen(false)}
              style={{ cursor: 'zoom-out' }}
            />
          </div>
        </div>
      )}

      {/* Modals */}
      <AddStockModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onStockAdded={loadStock}
      />
      <EditStockModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        stockItem={selectedItem}
        onStockUpdated={loadStock}
      />
      <ViewStockModal
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        stockItem={selectedItem}
      />
    </div>
  );
};

export default StockOverview;
