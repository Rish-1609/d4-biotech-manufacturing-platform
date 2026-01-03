import React, { useEffect, useRef, useState } from 'react';
import api from '../../services/api';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import BOMForm from '../../components/bom/BOMForm';
import BOMList from '../../components/bom/BOMList';
import ChangeRequestList from '../../components/bom/ChangeRequestList';
import BOMChangeRequestForm from '../../components/bom/BOMChangeRequestForm';
import Input from '../../components/ui/Input';
import { Filter as FilterIcon, ChevronDown, X } from 'lucide-react';

const BOMManagement: React.FC = () => {
  const [boms, setBOMs] = useState<any[]>([]);
  const [allBOMs, setAllBOMs] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showChangeRequestModal, setShowChangeRequestModal] = useState(false);
  const [showEditChangeRequestModal, setShowEditChangeRequestModal] = useState(false);
  const [editBOM, setEditBOM] = useState<any>(null);
  const [rawMaterials, setRawMaterials] = useState([]);
  const [subBOMs, setSubBOMs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createLoading, setCreateLoading] = useState(false);
  const [metrics, setMetrics] = useState({
    totalBOMs: 0,
    totalBOMValue: 0
  });
  // Pagination state
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Excel-like column filters for list headers
  type ColumnFilter = { selectedValues: string[] };
  const [columnFilters, setColumnFilters] = useState<Record<string, ColumnFilter>>({});
  const [openFilterFor, setOpenFilterFor] = useState<string | null>(null);
  const [listSearch, setListSearch] = useState<string>('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const [sortBy, setSortBy] = useState<string>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    loadBOMs();
    loadRawMaterials();
    loadSubBOMs();
    loadMetrics();
  }, []);

  const loadBOMs = async () => {
    try {
      setLoading(true);
      const res = await api.get('/production/bom');
      console.log('BOM response:', res);
      const data = res.data.data || [];
      setAllBOMs(data);
      setBOMs(applySort(applyExcelFilters(data, columnFilters), sortBy, sortOrder));
    } catch (error) {
      console.error('Error loading BOMs:', error);
      setAllBOMs([]);
      setBOMs([]);
    } finally {
      setLoading(false);
    }
  };

  const loadRawMaterials = async () => {
    try {
      const res = await api.get('/stock/overview');
      setRawMaterials(res.data.data.items.map((i: any) => ({
        value: i.raw_material_id,
        label: i.raw_material.name
      })));
    } catch (error) {
      console.error('Error loading raw materials:', error);
    }
  };

  // Filtering/sorting helpers
  const getColumnValue = (b: any, key: string): string | number | null | undefined => {
    switch (key) {
      case 'bom_id':
        return b.bom_id;
      case 'product':
        return b.finished_good?.product_name;
      case 'version':
        return b.version;
      case 'status':
        return b.status;
      case 'created_by':
        return b.created_by;
      case 'approved_by':
        return b.approved_by;
      case 'created_at':
        return b.created_at?.substring?.(0,10) || new Date(b.created_at).toISOString().substring(0,10);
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

  useEffect(() => {
    const filtered = applyExcelFilters(allBOMs, columnFilters);
    const sorted = applySort(filtered, sortBy, sortOrder);
    setBOMs(sorted);
    setPage(1);
  }, [allBOMs, columnFilters, sortBy, sortOrder]);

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
    for (const b of allBOMs) {
      const v = getColumnValue(b, key);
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

  const loadSubBOMs = async () => {
    try {
      const res = await api.get('/production/bom');
      setSubBOMs(res.data.data.map((b: any) => ({
        value: b.bom_id,
        label: b.finished_good?.product_name || b.bom_id
      })));
    } catch (error) {
      console.error('Error loading sub-BOMs:', error);
    }
  };

  const loadMetrics = async () => {
    try {
      setLoading(true);
      const bomRes = await api.get('/production/bom');
      
      const boms = bomRes.data.data || [];
      
      // Calculate metrics from backend data
      const totalBOMValue = boms.reduce((sum: number, bom: any) => {
        return sum + (bom.bomitem || []).reduce((itemSum: number, item: any) => {
          return itemSum + (item.unit_cost * item.quantity || 0);
        }, 0);
      }, 0);

      setMetrics({
        totalBOMs: boms.length,
        totalBOMValue: totalBOMValue
      });
    } catch (error) {
      console.error('Error loading metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditBOM(null);
    setShowModal(true);
  };

  const handleEdit = (bom: any) => {
    setEditBOM(bom);
    setShowEditChangeRequestModal(true);
  };

  const handleSubmit = async (form: any) => {
    try {
      setCreateLoading(true);
      console.log('Submitting BOM form:', form);
      
      if (editBOM) {
        await api.put(`/production/bom/${editBOM.bom_id}`, form);
      } else {
        await api.post('/production/bom', form);
      }
      setShowModal(false);
      await loadBOMs();
      await loadMetrics(); // Refresh metrics after creating/updating BOM
    } catch (error: any) {
      console.error('BOM submission error:', error);
      console.error('Error response:', error.response?.data);
      alert(`Error: ${error.response?.data?.message || error.message}`);
    } finally {
      setCreateLoading(false);
    }
  };

  return (
    <div className="space-y-6 w-full max-w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">BOM Management</h1>
          <p className="text-gray-600 text-base sm:text-sm">Manage your Bill of Materials and sub-assemblies</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 w-full sm:w-auto">
          <Button onClick={handleCreate} className="w-full sm:w-auto bg-green-600 hover:bg-green-700">
            + Create BOM
          </Button>
          <Button onClick={() => setShowChangeRequestModal(true)} className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700">
            Change Request
          </Button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-blue-600">{loading ? '...' : metrics.totalBOMs}</div>
          <div className="text-sm text-gray-600">Total BOMs</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-cyan-600">${loading ? '...' : metrics.totalBOMValue.toLocaleString()}</div>
          <div className="text-sm text-gray-600">Total BOM Value</div>
        </div>
      </div>

      {/* BOM Search and Filter Bar */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="flex flex-col md:flex-row gap-4 items-center">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search BOMs by name, SKU, version, BOM number, or creator..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg text-black placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select className="px-4 py-2 border border-gray-300 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
          <Button className="bg-green-600 hover:bg-green-700">
            Export
          </Button>
        </div>
      </div>

      {/* BOM Header Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 mb-3">
        <div className="flex flex-wrap gap-4">
          {[
            { label: 'BOM ID', key: 'bom_id' },
            { label: 'Product', key: 'product' },
            { label: 'Version', key: 'version' },
            { label: 'Status', key: 'status' },
            { label: 'Created By', key: 'created_by' },
            { label: 'Approved By', key: 'approved_by' },
            { label: 'Created Date', key: 'created_at' },
          ].map(col => (
            <div key={col.key} className="relative">
              <button
                type="button"
                className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-sm ${isFilterActive(col.key) ? 'border-primary-500 text-primary-600' : 'border-gray-300 text-gray-700'}`}
                onClick={() => { setOpenFilterFor(prev => prev === col.key ? null : col.key); setListSearch(''); }}
              >
                <span>{col.label}</span>
                <FilterIcon className="h-3.5 w-3.5" />
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {openFilterFor === col.key && (
                <div className="absolute left-0 z-10">
                  {renderFilterDropdown(col.key)}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* BOM List Container */}
      <div className="bg-white shadow-sm rounded-lg w-full">
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-2 text-black">Loading BOMs...</p>
          </div>
        ) : boms.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-black">No BOMs found</p>
            <Button
              onClick={handleCreate}
              className="mt-2 font-medium text-black bg-primary-100 hover:bg-primary-200 border border-primary-200"
              variant="outline"
            >
              Add your first BOM
            </Button>
          </div>
        ) : (
          <div className="p-4">
            <BOMList 
              boms={boms.slice((page - 1) * pageSize, page * pageSize)} 
              onEdit={handleEdit}
              onChangeRequestCreated={() => {
                loadBOMs();
                loadMetrics();
              }}
            />
            {/* Pagination Controls */}
            <div className="flex items-center justify-between py-4 px-2">
              <div>
                <span className="text-sm text-gray-700">
                  Page{' '}
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, Math.ceil(boms.length / pageSize))}
                    value={page}
                    onChange={e => {
                      let val = parseInt(e.target.value, 10);
                      const totalPages = Math.max(1, Math.ceil(boms.length / pageSize));
                      if (isNaN(val) || val < 1) val = 1;
                      if (val > totalPages) val = totalPages;
                      setPage(val);
                    }}
                    className="w-12 px-2 py-1 border rounded text-center mx-1"
                  />
                  of {Math.max(1, Math.ceil(boms.length / pageSize))}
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
                  disabled={page >= Math.max(1, Math.ceil(boms.length / pageSize))}
                  onClick={() => setPage(p => Math.min(Math.max(1, Math.ceil(boms.length / pageSize)), p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal with Loading State */}
      {showModal && (
        <Modal 
          isOpen={showModal} 
          onClose={() => !createLoading && setShowModal(false)} 
          title={editBOM ? 'Edit BOM' : 'Create BOM'}
          size="xl"
        >
          {createLoading ? (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mb-4"></div>
              <p className="text-gray-600">Creating BOM...</p>
              <p className="text-sm text-gray-500 mt-2">Please wait while we process your BOM</p>
            </div>
          ) : (
            <BOMForm
              initialData={editBOM}
              onSubmit={handleSubmit}
              rawMaterials={rawMaterials}
              subBOMs={subBOMs}
            />
          )}
        </Modal>
      )}

      {/* Change Request Modal */}
      {showChangeRequestModal && (
        <Modal 
          isOpen={showChangeRequestModal} 
          onClose={() => setShowChangeRequestModal(false)} 
          title="BOM Change Requests"
          size="xl"
        >
          <ChangeRequestList 
            onRefresh={() => {
              loadBOMs();
              loadMetrics();
            }}
          />
        </Modal>
      )}

      {/* Edit BOM Change Request Modal */}
      {showEditChangeRequestModal && editBOM && (
        <Modal 
          isOpen={showEditChangeRequestModal} 
          onClose={() => {
            setShowEditChangeRequestModal(false);
            setEditBOM(null);
          }} 
          title={`Request Changes to BOM ${editBOM.bom_id}`}
          size="xl"
        >
          <BOMChangeRequestForm
            bom={editBOM}
            onSubmit={() => {
              setShowEditChangeRequestModal(false);
              setEditBOM(null);
              loadBOMs();
              loadMetrics();
            }}
            onCancel={() => {
              setShowEditChangeRequestModal(false);
              setEditBOM(null);
            }}
          />
        </Modal>
      )}
    </div>
  );
};

export default BOMManagement;
