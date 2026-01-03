import React, { useState, useEffect, useRef } from 'react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import { Plus, Eye, Edit, Clock, Filter as FilterIcon, ChevronDown, X } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const InstructionsPage: React.FC = () => {
  const [instructions, setInstructions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedInstruction, setSelectedInstruction] = useState<any>(null);
  const [formLoading, setFormLoading] = useState(false); // Loader for form actions

  const [instructionForm, setInstructionForm] = useState({
    sku_code: '',
    sku_name: '',
    instruction_title: '',
    instruction_type: 'VISUAL',
    instruction_description: '',
    acceptance_criteria: '',
    required_tools: '',
    sample_size: '',
    inspection_frequency: '100%',
    reference_standards: ''
  });

  const [activeTab, setActiveTab] = useState<'instructions' | 'checklists'>('instructions');
  const [checklists, setChecklists] = useState<any[]>([]);
  const [checklistLoading, setChecklistLoading] = useState(true);
  const [showChecklistCreateModal, setShowChecklistCreateModal] = useState(false);
  const [showChecklistViewModal, setShowChecklistViewModal] = useState(false);
  const [showChecklistEditModal, setShowChecklistEditModal] = useState(false);
  const [selectedChecklist, setSelectedChecklist] = useState<any>(null);
  const [checklistForm, setChecklistForm] = useState({
    sku_code: '',
    checklist_name: '',
    checklist_type: 'FINAL',
    priority: 'MEDIUM',
    estimated_time: '',
    checklist_description: '',
    applicable_stages: ''
  });

  // Excel-like filters for instructions table
  type ColumnFilter = { selectedValues: string[] };
  const [columnFilters, setColumnFilters] = useState<Record<string, ColumnFilter>>({});
  const [openFilterFor, setOpenFilterFor] = useState<string | null>(null);
  const [listSearch, setListSearch] = useState<string>('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    loadInstructions();
    loadChecklists();
  }, []);

  const loadInstructions = async () => {
    try {
      const res = await api.get('/qc/instructions');
      const data = res.data.data || [];
      setInstructions(applyExcelFilters(data, columnFilters));
    } catch (error) {
      console.error('Error loading instructions:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadChecklists = async () => {
    try {
      const res = await api.get('/qc/checklists');
      setChecklists(res.data.data || []);
    } catch (error) {
      console.error('Error loading checklists:', error);
    } finally {
      setChecklistLoading(false);
    }
  };

  const getColumnValue = (i: any, key: string): string | number | null | undefined => {
    switch (key) {
      case 'sku':
        return i.sku_code;
      case 'instruction_title':
        return i.instruction_title;
      case 'instruction_type':
        return i.instruction_type;
      case 'sample_size':
        return i.sample_size;
      case 'inspection_frequency':
        return i.inspection_frequency;
      case 'required_tools':
        return i.required_tools;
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
    setInstructions(prev => applyExcelFilters(prev, columnFilters));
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
    for (const i of instructions) {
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

  const handleCreateInstruction = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true); // Start loader
    try {
      await api.post('/qc/instructions', instructionForm);
      toast.success('QC instruction created successfully');
      setShowCreateModal(false);
      resetForm();
      loadInstructions();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create instruction');
    } finally {
      setFormLoading(false); // Stop loader
    }
  };

  const handleEditInstruction = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true); // Start loader
    try {
      await api.put(`/qc/instructions/${selectedInstruction.instruction_id}`, instructionForm);
      toast.success('QC instruction updated successfully');
      setShowEditModal(false);
      resetForm();
      loadInstructions();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update instruction');
    } finally {
      setFormLoading(false); // Stop loader
    }
  };

  const handleCreateChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      await api.post('/qc/checklists', checklistForm);
      toast.success('QC checklist created successfully');
      setShowChecklistCreateModal(false);
      resetChecklistForm();
      loadChecklists();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create checklist');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEditChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      await api.put(`/qc/checklists/${selectedChecklist.checklist_id}`, checklistForm);
      toast.success('QC checklist updated successfully');
      setShowChecklistEditModal(false);
      resetChecklistForm();
      loadChecklists();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update checklist');
    } finally {
      setFormLoading(false);
    }
  };

  const resetForm = () => {
    setInstructionForm({
      sku_code: '',
      sku_name: '',
      instruction_title: '',
      instruction_type: 'VISUAL',
      instruction_description: '',
      acceptance_criteria: '',
      required_tools: '',
      sample_size: '',
      inspection_frequency: '100%',
      reference_standards: ''
    });
    setSelectedInstruction(null);
  };

  const resetChecklistForm = () => {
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

  const openViewModal = (instruction: any) => {
    setSelectedInstruction(instruction);
    setShowViewModal(true);
  };

  const openEditModal = (instruction: any) => {
    setSelectedInstruction(instruction);
    setInstructionForm({ ...instruction });
    setShowEditModal(true);
  };

  const openChecklistViewModal = (checklist: any) => {
    setSelectedChecklist(checklist);
    setShowChecklistViewModal(true);
  };

  const openChecklistEditModal = (checklist: any) => {
    setSelectedChecklist(checklist);
    setChecklistForm({ ...checklist, estimated_time: checklist.estimated_time?.toString() || '' });
    setShowChecklistEditModal(true);
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'VISUAL': return <Badge variant="primary">VISUAL</Badge>;
      case 'DIMENSIONAL': return <Badge variant="warning">DIMENSIONAL</Badge>;
      case 'ELECTRICAL': return <Badge variant="success">ELECTRICAL</Badge>;
      default: return <Badge variant="neutral">{type}</Badge>;
    }
  };

  const getChecklistTypeBadge = (type: string) => {
    switch (type) {
      case 'FINAL': return <Badge variant="success">FINAL</Badge>;
      case 'RECEIVING': return <Badge variant="warning">RECEIVING</Badge>;
      case 'IN_PROCESS': return <Badge variant="primary">IN PROCESS</Badge>;
      default: return <Badge variant="neutral">{type}</Badge>;
    }
  };

  const getChecklistPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'HIGH': return <Badge variant="error">HIGH</Badge>;
      case 'MEDIUM': return <Badge variant="warning">MEDIUM</Badge>;
      case 'LOW': return <Badge variant="neutral">LOW</Badge>;
      default: return <Badge variant="neutral">{priority}</Badge>;
    }
  };

  return (
    <div className="space-y-6 text-black">
      {/* Tabs */}
      <div className="flex gap-4 mb-4">
        <button
          className={`px-4 py-2 rounded-t font-semibold ${activeTab === 'instructions' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-black'}`}
          onClick={() => setActiveTab('instructions')}
        >
          QC Instructions
        </button>
        <button
          className={`px-4 py-2 rounded-t font-semibold ${activeTab === 'checklists' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-black'}`}
          onClick={() => setActiveTab('checklists')}
        >
          QC Checklists
        </button>
      </div>

      {/* Instructions Tab */}
      {activeTab === 'instructions' && (
        <>
          {/* Header */}
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-gray-900">QC Instructions</h2>
            <Button onClick={() => setShowCreateModal(true)} className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" />
              Create Instruction
            </Button>
          </div>

          {/* Instructions Table */}
          <div className="bg-white shadow-sm rounded-lg overflow-x-auto">
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                <p className="mt-2 text-black">Loading instructions...</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {[
                      { label: 'SKU & Instruction', key: 'instruction_title' },
                      { label: 'Type', key: 'instruction_type' },
                      { label: 'Sample Size', key: 'sample_size' },
                      { label: 'Frequency', key: 'inspection_frequency' },
                      { label: 'Required Tools', key: 'required_tools' },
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
                  {instructions.map((instruction) => (
                    <tr key={instruction.instruction_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="font-medium text-black">{instruction.instruction_title}</div>
                        <div className="text-sm text-gray-500">SKU: {instruction.sku_code}</div>
                        <div className="text-sm text-gray-500">{instruction.sku_name}</div>
                      </td>
                      <td className="px-6 py-4">
                        {getTypeBadge(instruction.instruction_type)}
                      </td>
                      <td className="px-6 py-4 text-black">{instruction.sample_size}</td>
                      <td className="px-6 py-4 text-black">{instruction.inspection_frequency}</td>
                      <td className="px-6 py-4 text-black">{instruction.required_tools}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-blue-600 hover:text-blue-800"
                            onClick={() => openViewModal(instruction)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-green-600 hover:text-green-800"
                            onClick={() => openEditModal(instruction)}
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

          {/* Create Instruction Modal */}
          {showCreateModal && (
            <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create QC Instruction" size="lg">
              <form onSubmit={handleCreateInstruction} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="SKU Code *"
                    value={instructionForm.sku_code}
                    onChange={e => setInstructionForm(f => ({ ...f, sku_code: e.target.value }))}
                    required
                    className="text-black"
                    labelClassName="text-black"
                  />
                  <Input
                    label="SKU Name *"
                    value={instructionForm.sku_name}
                    onChange={e => setInstructionForm(f => ({ ...f, sku_name: e.target.value }))}
                    required
                    className="text-black"
                    labelClassName="text-black"
                  />
                </div>
                <Input
                  label="Instruction Title *"
                  value={instructionForm.instruction_title}
                  onChange={e => setInstructionForm(f => ({ ...f, instruction_title: e.target.value }))}
                  required
                  className="text-black"
                  labelClassName="text-black"
                />
                <Select
                  label="Instruction Type *"
                  value={instructionForm.instruction_type}
                  onChange={e => setInstructionForm(f => ({ ...f, instruction_type: e.target.value }))}
                  options={[
                    { value: 'VISUAL', label: 'Visual' },
                    { value: 'DIMENSIONAL', label: 'Dimensional' },
                    { value: 'ELECTRICAL', label: 'Electrical' }
                  ]}
                  required
                  className="text-black"
                  labelClassName="text-black"
                />
                <Input
                  label="Instruction Description"
                  value={instructionForm.instruction_description}
                  onChange={e => setInstructionForm(f => ({ ...f, instruction_description: e.target.value }))}
                  textarea
                  className="text-black"
                  labelClassName="text-black"
                />
                <Input
                  label="Acceptance Criteria"
                  value={instructionForm.acceptance_criteria}
                  onChange={e => setInstructionForm(f => ({ ...f, acceptance_criteria: e.target.value }))}
                  textarea
                  className="text-black"
                  labelClassName="text-black"
                />
                <Input
                  label="Required Tools"
                  value={instructionForm.required_tools}
                  onChange={e => setInstructionForm(f => ({ ...f, required_tools: e.target.value }))}
                  className="text-black"
                  labelClassName="text-black"
                />
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Sample Size"
                    value={instructionForm.sample_size}
                    onChange={e => setInstructionForm(f => ({ ...f, sample_size: e.target.value }))}
                    className="text-black"
                    labelClassName="text-black"
                  />
                  <Select
                    label="Inspection Frequency"
                    value={instructionForm.inspection_frequency}
                    onChange={e => setInstructionForm(f => ({ ...f, inspection_frequency: e.target.value }))}
                    options={[
                      { value: '100%', label: '100%' },
                      { value: 'SAMPLE', label: 'Sample' },
                      { value: 'RANDOM', label: 'Random' }
                    ]}
                    className="text-black"
                    labelClassName="text-black"
                  />
                </div>
                <Input
                  label="Reference Standards (e.g., ISO 9001:2015)"
                  value={instructionForm.reference_standards}
                  onChange={e => setInstructionForm(f => ({ ...f, reference_standards: e.target.value }))}
                  className="text-black"
                  labelClassName="text-black"
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-blue-600 hover:bg-blue-700" loading={formLoading}>
                    Create Instruction
                  </Button>
                </div>
              </form>
            </Modal>
          )}

          {/* View Instruction Modal */}
          {showViewModal && selectedInstruction && (
            <Modal isOpen={showViewModal} onClose={() => setShowViewModal(false)} title="View QC Instruction" size="lg">
              <div className="space-y-4">
                <div><strong>SKU Code:</strong> {selectedInstruction.sku_code}</div>
                <div><strong>SKU Name:</strong> {selectedInstruction.sku_name}</div>
                <div><strong>Title:</strong> {selectedInstruction.instruction_title}</div>
                <div><strong>Type:</strong> {selectedInstruction.instruction_type}</div>
                <div><strong>Description:</strong> {selectedInstruction.instruction_description}</div>
                <div><strong>Acceptance Criteria:</strong> {selectedInstruction.acceptance_criteria}</div>
                <div><strong>Required Tools:</strong> {selectedInstruction.required_tools}</div>
                <div><strong>Sample Size:</strong> {selectedInstruction.sample_size}</div>
                <div><strong>Frequency:</strong> {selectedInstruction.inspection_frequency}</div>
                <div><strong>Reference Standards:</strong> {selectedInstruction.reference_standards}</div>
              </div>
            </Modal>
          )}

          {/* Edit Instruction Modal */}
          {showEditModal && selectedInstruction && (
            <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Edit QC Instruction" size="lg">
              <form onSubmit={handleEditInstruction} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="SKU Code *"
                    value={instructionForm.sku_code}
                    onChange={e => setInstructionForm(f => ({ ...f, sku_code: e.target.value }))}
                    required
                    className="text-black"
                    labelClassName="text-black"
                  />
                  <Input
                    label="SKU Name *"
                    value={instructionForm.sku_name}
                    onChange={e => setInstructionForm(f => ({ ...f, sku_name: e.target.value }))}
                    required
                    className="text-black"
                    labelClassName="text-black"
                  />
                </div>
                <Input
                  label="Instruction Title *"
                  value={instructionForm.instruction_title}
                  onChange={e => setInstructionForm(f => ({ ...f, instruction_title: e.target.value }))}
                  required
                  className="text-black"
                  labelClassName="text-black"
                />
                <Select
                  label="Instruction Type *"
                  value={instructionForm.instruction_type}
                  onChange={e => setInstructionForm(f => ({ ...f, instruction_type: e.target.value }))}
                  options={[
                    { value: 'VISUAL', label: 'Visual' },
                    { value: 'DIMENSIONAL', label: 'Dimensional' },
                    { value: 'ELECTRICAL', label: 'Electrical' }
                  ]}
                  required
                  className="text-black"
                  labelClassName="text-black"
                />
                <Input
                  label="Instruction Description"
                  value={instructionForm.instruction_description}
                  onChange={e => setInstructionForm(f => ({ ...f, instruction_description: e.target.value }))}
                  textarea
                  className="text-black"
                  labelClassName="text-black"
                />
                <Input
                  label="Acceptance Criteria"
                  value={instructionForm.acceptance_criteria}
                  onChange={e => setInstructionForm(f => ({ ...f, acceptance_criteria: e.target.value }))}
                  textarea
                  className="text-black"
                  labelClassName="text-black"
                />
                <Input
                  label="Required Tools"
                  value={instructionForm.required_tools}
                  onChange={e => setInstructionForm(f => ({ ...f, required_tools: e.target.value }))}
                  className="text-black"
                  labelClassName="text-black"
                />
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Sample Size"
                    value={instructionForm.sample_size}
                    onChange={e => setInstructionForm(f => ({ ...f, sample_size: e.target.value }))}
                    className="text-black"
                    labelClassName="text-black"
                  />
                  <Select
                    label="Inspection Frequency"
                    value={instructionForm.inspection_frequency}
                    onChange={e => setInstructionForm(f => ({ ...f, inspection_frequency: e.target.value }))}
                    options={[
                      { value: '100%', label: '100%' },
                      { value: 'SAMPLE', label: 'Sample' },
                      { value: 'RANDOM', label: 'Random' }
                    ]}
                    className="text-black"
                    labelClassName="text-black"
                  />
                </div>
                <Input
                  label="Reference Standards (e.g., ISO 9001:2015)"
                  value={instructionForm.reference_standards}
                  onChange={e => setInstructionForm(f => ({ ...f, reference_standards: e.target.value }))}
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
        </>
      )}

      {/* Checklists Tab */}
      {activeTab === 'checklists' && (
        <>
          {/* Header */}
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-gray-900">QC Checklists</h2>
            <Button onClick={() => setShowChecklistCreateModal(true)} className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" />
              Create Checklist
            </Button>
          </div>
          {/* Table */}
          <div className="bg-white shadow-sm rounded-lg overflow-x-auto">
            {checklistLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                <p className="mt-2 text-black">Loading checklists...</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left font-medium text-black">Checklist & SKU</th>
                    <th className="px-6 py-3 text-left font-medium text-black">Type</th>
                    <th className="px-6 py-3 text-left font-medium text-black">Priority</th>
                    <th className="px-6 py-3 text-left font-medium text-black">Est. Time</th>
                    <th className="px-6 py-3 text-left font-medium text-black">Applicable Stages</th>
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
                      <td className="px-6 py-4">{getChecklistTypeBadge(checklist.checklist_type)}</td>
                      <td className="px-6 py-4">{getChecklistPriorityBadge(checklist.priority)}</td>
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
                            onClick={() => openChecklistViewModal(checklist)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-green-600 hover:text-green-800"
                            onClick={() => openChecklistEditModal(checklist)}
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
          {showChecklistCreateModal && (
            <Modal isOpen={showChecklistCreateModal} onClose={() => setShowChecklistCreateModal(false)} title="Create QC Checklist" size="lg">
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
                  <Button type="button" variant="outline" onClick={() => setShowChecklistCreateModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-blue-600 hover:bg-blue-700" loading={formLoading}>
                    Create Checklist
                  </Button>
                </div>
              </form>
            </Modal>
          )}
          {/* View Checklist Modal */}
          {showChecklistViewModal && selectedChecklist && (
            <Modal isOpen={showChecklistViewModal} onClose={() => setShowChecklistViewModal(false)} title="View QC Checklist" size="lg">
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
          {showChecklistEditModal && selectedChecklist && (
            <Modal isOpen={showChecklistEditModal} onClose={() => setShowChecklistEditModal(false)} title="Edit QC Checklist" size="lg">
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
                  <Button type="button" variant="outline" onClick={() => setShowChecklistEditModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-green-600 hover:bg-green-700" loading={formLoading}>
                    Save Changes
                  </Button>
                </div>
              </form>
            </Modal>
          )}
        </>
      )}
    </div>
  );
};

export default InstructionsPage;
