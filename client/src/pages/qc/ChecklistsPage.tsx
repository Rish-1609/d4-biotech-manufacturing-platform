import React, { useState, useEffect, useRef } from 'react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import { Plus, Eye, Edit, Clock, Filter as FilterIcon, ChevronDown, X } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const ChecklistsPage: React.FC = () => {
  const [checklists, setChecklists] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedChecklist, setSelectedChecklist] = useState<any>(null);
  const [formLoading, setFormLoading] = useState(false);
  // Excel-like filters
  type ColumnFilter = { selectedValues: string[] };
  const [columnFilters, setColumnFilters] = useState<Record<string, ColumnFilter>>({});
  const [openFilterFor, setOpenFilterFor] = useState<string | null>(null);
  const [listSearch, setListSearch] = useState<string>('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const [checklistForm, setChecklistForm] = useState({
    sku_code: '',
    checklist_name: '',
    checklist_type: 'FINAL',
    priority: 'MEDIUM',
    estimated_time: '',
    checklist_description: '',
    applicable_stages: ''
  });

  useEffect(() => {
    loadChecklists();
  }, []);

  const loadChecklists = async () => {
    try {
      const res = await api.get('/qc/checklists');
      const data = res.data.data || [];
      setChecklists(applyExcelFilters(data, columnFilters));
    } catch (error) {
      console.error('Error loading checklists:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      await api.post('/qc/checklists', checklistForm);
      toast.success('QC checklist created successfully');
      setShowCreateModal(false);
      resetForm();
      loadChecklists();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create checklist');
    } finally {
      setFormLoading(false);
    }
  };

  const getColumnValue = (c: any, key: string): string | number | null | undefined => {
    switch (key) {
      case 'checklist_name':
        return c.checklist_name;
      case 'sku_code':
        return c.sku_code;
      case 'checklist_type':
        return c.checklist_type;
      case 'priority':
        return c.priority;
      case 'estimated_time':
        return c.estimated_time;
      case 'applicable_stages':
        return c.applicable_stages || '-';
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

  useEffect(() => {
    setChecklists(prev => applyExcelFilters(prev, columnFilters));
  }, [columnFilters]);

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
    for (const c of checklists) {
      const v = getColumnValue(c, key);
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

  const handleEditChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      await api.put(`/qc/checklists/${selectedChecklist.checklist_id}`, checklistForm);
      toast.success('QC checklist updated successfully');
      setShowEditModal(false);
      resetForm();
      loadChecklists();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update checklist');
    } finally {
      setFormLoading(false);
    }
  };

  const resetForm = () => {
    setChecklistForm({
      sku_code: '',
      checklist_name: '',
      checklist_type: 'FINAL',
      priority: 'MEDIUM',
      estimated_time: '',
      checklist_description: '',
      applicable_stages: ''
    });
    setSelectedChecklist(null);
  };

  const openViewModal = (checklist: any) => {
    setSelectedChecklist(checklist);
    setShowViewModal(true);
  };

  const openEditModal = (checklist: any) => {
    setSelectedChecklist(checklist);
    setChecklistForm({ ...checklist, estimated_time: checklist.estimated_time.toString() });
    setShowEditModal(true);
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'FINAL': return <Badge variant="success">FINAL</Badge>;
      case 'RECEIVING': return <Badge variant="warning">RECEIVING</Badge>;
      case 'IN_PROCESS': return <Badge variant="primary">IN PROCESS</Badge>;
      default: return <Badge variant="neutral">{type}</Badge>;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'HIGH': return <Badge variant="error">HIGH</Badge>;
      case 'MEDIUM': return <Badge variant="warning">MEDIUM</Badge>;
      case 'LOW': return <Badge variant="neutral">LOW</Badge>;
      default: return <Badge variant="neutral">{priority}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-gray-900">QC Checklists</h2>
        <Button onClick={() => setShowCreateModal(true)} className="bg-blue-600 hover:bg-blue-700">
          <Plus className="h-4 w-4 mr-2" />
          Create Checklist
        </Button>
      </div>

      {/* Checklists Table */}
      <div className="bg-white shadow-sm rounded-lg overflow-x-auto">
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-2 text-black">Loading checklists...</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {[
                  { label: 'Checklist & SKU', key: 'checklist_name' },
                  { label: 'Type', key: 'checklist_type' },
                  { label: 'Priority', key: 'priority' },
                  { label: 'Est. Time', key: 'estimated_time' },
                  { label: 'Applicable Stages', key: 'applicable_stages' },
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
              {checklists.map((checklist) => (
                <tr key={checklist.checklist_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="font-medium text-black">{checklist.checklist_name}</div>
                    <div className="text-sm text-gray-500">SKU: {checklist.sku_code}</div>
                  </td>
                  <td className="px-6 py-4">
                    {getTypeBadge(checklist.checklist_type)}
                  </td>
                  <td className="px-6 py-4">
                    {getPriorityBadge(checklist.priority)}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center text-black">
                      <Clock className="h-4 w-4 mr-1 text-gray-400" />
                      {checklist.estimated_time} min
                    </div>
                  </td>
                  <td className="px-6 py-4 text-black">{checklist.applicable_stages || '-'}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-blue-600 hover:text-blue-800"
                        onClick={() => openViewModal(checklist)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-green-600 hover:text-green-800"
                        onClick={() => openEditModal(checklist)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Create Checklist Modal */}
      {showCreateModal && (
        <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create QC Checklist" size="lg">
          <form onSubmit={handleCreateChecklist} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="SKU Code *"
                value={checklistForm.sku_code}
                onChange={e => setChecklistForm(f => ({ ...f, sku_code: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="Checklist Name *"
                value={checklistForm.checklist_name}
                onChange={e => setChecklistForm(f => ({ ...f, checklist_name: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Select
                label="Checklist Type *"
                value={checklistForm.checklist_type}
                onChange={e => setChecklistForm(f => ({ ...f, checklist_type: e.target.value }))}
                options={[
                  { value: 'FINAL', label: 'Final Inspection' },
                  { value: 'RECEIVING', label: 'Receiving Inspection' },
                  { value: 'IN_PROCESS', label: 'In-Process Inspection' }
                ]}
                required
                className="text-black"
                labelClassName="text-black"
              />
              <Select
                label="Priority *"
                value={checklistForm.priority}
                onChange={e => setChecklistForm(f => ({ ...f, priority: e.target.value }))}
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
                label="Estimated Time (minutes) *"
                type="number"
                value={checklistForm.estimated_time}
                onChange={e => setChecklistForm(f => ({ ...f, estimated_time: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
            </div>
            <Input
              label="Checklist Description"
              value={checklistForm.checklist_description}
              onChange={e => setChecklistForm(f => ({ ...f, checklist_description: e.target.value }))}
              textarea
              className="text-black"
              labelClassName="text-black"
            />
            <Input
              label="Applicable Stages"
              value={checklistForm.applicable_stages}
              onChange={e => setChecklistForm(f => ({ ...f, applicable_stages: e.target.value }))}
              placeholder="e.g., Raw Material Inspection, Final Assembly"
              className="text-black"
              labelClassName="text-black"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                Create Checklist
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* View Checklist Modal */}
      {showViewModal && selectedChecklist && (
        <Modal isOpen={showViewModal} onClose={() => setShowViewModal(false)} title="View QC Checklist" size="lg">
          <div className="space-y-4">
            <div><strong>SKU Code:</strong> {selectedChecklist.sku_code}</div>
            <div><strong>Checklist Name:</strong> {selectedChecklist.checklist_name}</div>
            <div><strong>Type:</strong> {selectedChecklist.checklist_type}</div>
            <div><strong>Priority:</strong> {selectedChecklist.priority}</div>
            <div><strong>Estimated Time:</strong> {selectedChecklist.estimated_time} minutes</div>
            <div><strong>Description:</strong> {selectedChecklist.checklist_description}</div>
            <div><strong>Applicable Stages:</strong> {selectedChecklist.applicable_stages}</div>
          </div>
        </Modal>
      )}

      {/* Edit Checklist Modal */}
      {showEditModal && selectedChecklist && (
        <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Edit QC Checklist" size="lg">
          <form onSubmit={handleEditChecklist} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="SKU Code *"
                value={checklistForm.sku_code}
                onChange={e => setChecklistForm(f => ({ ...f, sku_code: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="Checklist Name *"
                value={checklistForm.checklist_name}
                onChange={e => setChecklistForm(f => ({ ...f, checklist_name: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Select
                label="Checklist Type *"
                value={checklistForm.checklist_type}
                onChange={e => setChecklistForm(f => ({ ...f, checklist_type: e.target.value }))}
                options={[
                  { value: 'FINAL', label: 'Final Inspection' },
                  { value: 'RECEIVING', label: 'Receiving Inspection' },
                  { value: 'IN_PROCESS', label: 'In-Process Inspection' }
                ]}
                required
                className="text-black"
                labelClassName="text-black"
              />
              <Select
                label="Priority *"
                value={checklistForm.priority}
                onChange={e => setChecklistForm(f => ({ ...f, priority: e.target.value }))}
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
                label="Estimated Time (minutes) *"
                type="number"
                value={checklistForm.estimated_time}
                onChange={e => setChecklistForm(f => ({ ...f, estimated_time: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
            </div>
            <Input
              label="Checklist Description"
              value={checklistForm.checklist_description}
              onChange={e => setChecklistForm(f => ({ ...f, checklist_description: e.target.value }))}
              textarea
              className="text-black"
              labelClassName="text-black"
            />
            <Input
              label="Applicable Stages"
              value={checklistForm.applicable_stages}
              onChange={e => setChecklistForm(f => ({ ...f, applicable_stages: e.target.value }))}
              placeholder="e.g., Raw Material Inspection, Final Assembly"
              className="text-black"
              labelClassName="text-black"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-green-600 hover:bg-green-700" loading={formLoading}>
                Save Changes
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default ChecklistsPage;
