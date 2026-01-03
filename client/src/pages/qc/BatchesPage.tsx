import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import { Plus, Eye, CheckSquare, AlertTriangle, Filter as FilterIcon, ChevronDown, X } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const BatchesPage: React.FC = () => {
  const navigate = useNavigate();
  const [batches, setBatches] = useState<any[]>([]);
  const [checklists, setChecklists] = useState<any[]>([]);
  const [instructions, setInstructions] = useState<any[]>([]); // Add instructions state
  const [jobs, setJobs] = useState<any[]>([]); // Jobs for Job ID dropdown
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showResultsModal, setShowResultsModal] = useState(false);
  const [showInspectionModal, setShowInspectionModal] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<any>(null);
  // Excel-like filters
  type ColumnFilter = { selectedValues: string[] };
  const [columnFilters, setColumnFilters] = useState<Record<string, ColumnFilter>>({});
  const [openFilterFor, setOpenFilterFor] = useState<string | null>(null);
  const [listSearch, setListSearch] = useState<string>('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const [batchForm, setBatchForm] = useState({
    batch_number: '',
    job_id: '',
    product_name: '',
    sku_code: '',
    size: '',
    submitted: '',
    priority: 'MEDIUM',
    linked_checklist: '',
    assignment: '',
    supervisor: ''
  });

  const [resultsForm, setResultsForm] = useState({
    overall_result: 'PASS',
    inspector: 'Current User',
    tested_quantity: '',
    passed_quantity: '',
    test_results_details: '',
    defects_found: '',
    corrective_actions: ''
  });

  const [inspectionForm, setInspectionForm] = useState({
    inspection_type: 'INCOMING',
    inspector_name: '',
    inspection_date: new Date().toISOString().split('T')[0],
    overall_result: 'PASS',
    test_results: '',
    defects_found: '',
    comments: ''
  });

  const [createLoading, setCreateLoading] = useState(false); // Loader for batch creation
  const [inspectionLoading, setInspectionLoading] = useState(false); // Add inspection loader

  useEffect(() => {
    loadBatches();
    loadChecklists();
    loadInstructions(); // Load instructions as well
    loadJobs();
  }, []);

  // When opening the Create modal, prefill next batch number if empty
  useEffect(() => {
    const prefillNextBatchNo = async () => {
      if (showCreateModal && !batchForm.batch_number) {
        try {
          const res = await api.get('/qc/batches/next-number');
          const nextNo = res.data?.data?.batch_number;
          if (nextNo) setBatchForm(f => ({ ...f, batch_number: nextNo }));
        } catch (e) {
          // silently ignore; user can proceed and backend will generate
        }
      }
    };
    prefillNextBatchNo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCreateModal]);

  const loadBatches = async () => {
    try {
      const res = await api.get('/qc/batches');
      const data = res.data.data || [];
      setBatches(applyExcelFilters(data, columnFilters));
    } catch (error) {
      console.error('Error loading batches:', error);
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
    }
  };

  const loadJobs = async () => {
    try {
      // Use production jobs endpoint; include finished_good for product name
      const res = await api.get('/production/jobs');
      setJobs(res.data.data || []);
    } catch (error) {
      console.error('Error loading jobs:', error);
    }
  };

  const getColumnValue = (b: any, key: string): string | number | null | undefined => {
    switch (key) {
      case 'batch_number':
        return b.batch_number;
      case 'job_id':
        return b.job_id;
      case 'product_name':
        return b.product_name;
      case 'sku_code':
        return b.sku_code;
      case 'status':
        return b.status;
      case 'priority':
        return b.priority;
      case 'qc_date_time':
        return new Date(b.qc_date_time).toLocaleString();
      case 'linked_checklist':
        return b.qc_checklist?.checklist_name || 'Not linked';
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
    setBatches(prev => applyExcelFilters(prev, columnFilters));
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
    for (const b of batches) {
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

  const loadInstructions = async () => {
    try {
      const res = await api.get('/qc/instructions');
      setInstructions(res.data.data || []);
    } catch (error) {
      console.error('Error loading instructions:', error);
    }
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true); // Start loader
    try {
      // If batch_number is blank, backend will auto-generate
      await api.post('/qc/batches', batchForm);
      toast.success('QC batch created successfully');
      setShowCreateModal(false);
      setBatchForm({
        batch_number: '',
        job_id: '',
        product_name: '',
        sku_code: '',
        size: '',
        submitted: '',
        priority: 'MEDIUM',
        linked_checklist: '',
        assignment: '',
        supervisor: ''
      });
      loadBatches();
    } catch (error: any) {
      // Show error message from backend if available
      toast.error(error.response?.data?.message || error.message || 'Failed to create batch');
    } finally {
      setCreateLoading(false); // Stop loader
    }
  };

  const handleSaveResults = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/qc/results', {
        ...resultsForm,
        batch_id: selectedBatch.batch_id
      });
      toast.success('QC results saved successfully');
      setShowResultsModal(false);
      setSelectedBatch(null);
      loadBatches();
      // Redirect to Logistics Dispatch when batch is completed
      if (resultsForm.overall_result === 'PASS') {
        navigate('/dashboard/production/logistics?tab=dispatch');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to save results');
    }
  };

  const handleCreateInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    setInspectionLoading(true); // Start loader
    try {
      await api.post('/qc/inspections', {
        ...inspectionForm,
        batch_id: selectedBatch?.batch_id
      });
      toast.success('Quality inspection created successfully');
      setShowInspectionModal(false);
      setSelectedBatch(null);
      loadBatches();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create inspection');
    } finally {
      setInspectionLoading(false); // Stop loader
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'COMPLETED': return <Badge variant="success">COMPLETED</Badge>;
      case 'FAILED': return <Badge variant="error">FAILED</Badge>;
      case 'IN_PROGRESS': return <Badge variant="primary">IN PROGRESS</Badge>;
      case 'PENDING': return <Badge variant="neutral">PENDING</Badge>;
      default: return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'CRITICAL': return <Badge variant="error">CRITICAL</Badge>;
      case 'HIGH': return <Badge variant="warning">HIGH</Badge>;
      case 'MEDIUM': return <Badge variant="primary">MEDIUM</Badge>;
      case 'LOW': return <Badge variant="neutral">LOW</Badge>;
      default: return <Badge variant="neutral">{priority}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-gray-900">Quality Control Batches</h2>
        <Button onClick={() => setShowCreateModal(true)} className="bg-blue-600 hover:bg-blue-700">
          <Plus className="h-4 w-4 mr-2" />
          Create Batch
        </Button>
      </div>

      {/* Batches Table */}
      <div className="bg-white shadow-sm rounded-lg overflow-x-auto">
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-2 text-black">Loading batches...</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {[
                  { label: 'Batch & Job Details', key: 'batch_number' },
                  { label: 'Product Information', key: 'product_name' },
                  { label: 'Status & Priority', key: 'status' },
                  { label: 'QC Date/Time', key: 'qc_date_time' },
                  { label: 'Linked Checklist', key: 'linked_checklist' },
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
              {batches.map((batch) => (
                <tr key={batch.batch_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="font-medium text-black">{batch.batch_number}</div>
                    <div className="text-sm text-gray-500">Job ID: {batch.job_id}</div>
                    <div className="text-sm text-gray-500">Size: {batch.size} | Submitted: {batch.submitted}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-medium text-black">{batch.product_name}</div>
                    <div className="text-sm text-gray-500">SKU: {batch.sku_code}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="mb-1">{getStatusBadge(batch.status)}</div>
                    <div>{getPriorityBadge(batch.priority)}</div>
                  </td>
                  <td className="px-6 py-4 text-black">
                    {new Date(batch.qc_date_time).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-black">
                    {batch.qc_checklist?.checklist_name || 'Not linked'}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedBatch(batch);
                          setShowResultsModal(true);
                        }}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        <CheckSquare className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedBatch(batch);
                          setShowInspectionModal(true);
                        }}
                        className="text-green-600 hover:text-green-800"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Create Batch Modal */}
      {showCreateModal && (
        <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create Quality Control Batch">
          <form onSubmit={handleCreateBatch} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Batch Number"
                value={batchForm.batch_number}
                onChange={e => setBatchForm(f => ({ ...f, batch_number: e.target.value }))}
                placeholder="Leave blank to auto-generate"
                className="text-black"
                labelClassName="text-black"
                onFocus={async () => {
                  try {
                    if (!batchForm.batch_number) {
                      const res = await api.get('/qc/batches/next-number');
                      const nextNo = res.data?.data?.batch_number;
                      if (nextNo) setBatchForm(f => ({ ...f, batch_number: nextNo }));
                    }
                  } catch {}
                }}
              />
              <Select
                label="Job ID *"
                value={batchForm.job_id}
                onChange={e => {
                  const jobId = e.target.value;
                  const job = jobs.find(j => j.job_id === jobId);
                  setBatchForm(f => ({
                    ...f,
                    job_id: jobId,
                    // Auto-fill from job's finished_good
                    product_name: job?.finished_good?.product_name || f.product_name,
                    sku_code: job?.finished_good?.finished_good_id || f.sku_code,
                  }));
                }}
                options={[
                  { value: '', label: 'Select a job' },
                  ...jobs.map((j: any) => ({
                    value: j.job_id,
                    label: `${j.job_number} - ${j.finished_good?.product_name || 'Unknown Product'}`,
                  }))
                ]}
                required
                className="text-black"
                labelClassName="text-black"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Product Name *"
                value={batchForm.product_name}
                onChange={e => setBatchForm(f => ({ ...f, product_name: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="SKU Code *"
                value={batchForm.sku_code}
                onChange={e => setBatchForm(f => ({ ...f, sku_code: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Batch Size *"
                type="number"
                value={batchForm.size}
                onChange={e => setBatchForm(f => ({ ...f, size: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="Quantity Submitted *"
                type="number"
                value={batchForm.submitted}
                onChange={e => setBatchForm(f => ({ ...f, submitted: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
            </div>
            <Select
              label="Priority"
              value={batchForm.priority}
              onChange={e => setBatchForm(f => ({ ...f, priority: e.target.value }))}
              options={[
                { value: 'LOW', label: 'Low' },
                { value: 'MEDIUM', label: 'Medium' },
                { value: 'HIGH', label: 'High' },
                { value: 'CRITICAL', label: 'Critical' }
              ]}
              className="text-black"
              labelClassName="text-black"
            />
            <Select
              label="Linked Checklist or Instruction"
              value={batchForm.linked_checklist}
              onChange={e => setBatchForm(f => ({ ...f, linked_checklist: e.target.value }))}
              options={[
                { value: '', label: 'Select a checklist or instruction' },
                ...checklists.map(c => ({
                  value: c.checklist_id,
                  label: `[Checklist] ${c.checklist_name}`
                })),
                ...instructions.map(i => ({
                  value: i.instruction_id,
                  label: `[Instruction] ${i.instruction_title}`
                }))
              ]}
              className="text-black"
              labelClassName="text-black"
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Assigned Inspector"
                value={batchForm.assignment}
                onChange={e => setBatchForm(f => ({ ...f, assignment: e.target.value }))}
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="Supervisor"
                value={batchForm.supervisor}
                onChange={e => setBatchForm(f => ({ ...f, supervisor: e.target.value }))}
                className="text-black"
                labelClassName="text-black"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700" loading={createLoading}>
                Create Batch
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Results Modal */}
      {showResultsModal && selectedBatch && (
        <Modal isOpen={showResultsModal} onClose={() => setShowResultsModal(false)} title="Add QC Results" size="lg">
          <form onSubmit={handleSaveResults} className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-lg mb-4">
              <h3 className="font-semibold text-black">Batch: {selectedBatch.batch_number}</h3>
              <p className="text-black">Product: {selectedBatch.product_name}</p>
              <p className="text-black">SKU: {selectedBatch.sku_code}</p>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Select
                label="Overall Result *"
                value={resultsForm.overall_result}
                onChange={e => setResultsForm(f => ({ ...f, overall_result: e.target.value }))}
                options={[
                  { value: 'PASS', label: 'Pass' },
                  { value: 'FAIL', label: 'Fail' }
                ]}
                required
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="Inspector *"
                value={resultsForm.inspector}
                onChange={e => setResultsForm(f => ({ ...f, inspector: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="Tested Quantity *"
                type="number"
                value={resultsForm.tested_quantity}
                onChange={e => setResultsForm(f => ({ ...f, tested_quantity: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
            </div>
            <Input
              label="Passed Quantity *"
              type="number"
              value={resultsForm.passed_quantity}
              onChange={e => setResultsForm(f => ({ ...f, passed_quantity: e.target.value }))}
              required
              className="text-black"
              labelClassName="text-black"
            />
            <Input
              label="Test Results Details"
              value={resultsForm.test_results_details}
              onChange={e => setResultsForm(f => ({ ...f, test_results_details: e.target.value }))}
              textarea
              className="text-black"
              labelClassName="text-black"
            />
            <Input
              label="Defects Found (if any)"
              value={resultsForm.defects_found}
              onChange={e => setResultsForm(f => ({ ...f, defects_found: e.target.value }))}
              textarea
              className="text-black"
              labelClassName="text-black"
            />
            <Input
              label="Corrective Actions"
              value={resultsForm.corrective_actions}
              onChange={e => setResultsForm(f => ({ ...f, corrective_actions: e.target.value }))}
              textarea
              className="text-black"
              labelClassName="text-black"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowResultsModal(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-green-600 hover:bg-green-700">
                Save Results
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Inspection Modal */}
      {showInspectionModal && (
        <Modal isOpen={showInspectionModal} onClose={() => setShowInspectionModal(false)} title="Create Quality Inspection">
          <form onSubmit={handleCreateInspection} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Inspection Type *"
                value={inspectionForm.inspection_type}
                onChange={e => setInspectionForm(f => ({ ...f, inspection_type: e.target.value }))}
                options={[
                  { value: 'INCOMING', label: 'Incoming Inspection' },
                  { value: 'IN_PROCESS', label: 'In Process Inspection' },
                  { value: 'FINAL', label: 'Final Inspection' }
                ]}
                required
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="Inspector Name *"
                value={inspectionForm.inspector_name}
                onChange={e => setInspectionForm(f => ({ ...f, inspector_name: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Inspection Date *"
                type="date"
                value={inspectionForm.inspection_date}
                onChange={e => setInspectionForm(f => ({ ...f, inspection_date: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
              <Select
                label="Overall Result *"
                value={inspectionForm.overall_result}
                onChange={e => setInspectionForm(f => ({ ...f, overall_result: e.target.value }))}
                options={[
                  { value: 'PASS', label: 'Pass' },
                  { value: 'FAIL', label: 'Fail' }
                ]}
                required
                className="text-black"
                labelClassName="text-black"
              />
            </div>
            <Input
              label="Test Results"
              value={inspectionForm.test_results}
              onChange={e => setInspectionForm(f => ({ ...f, test_results: e.target.value }))}
              textarea
              className="text-black"
              labelClassName="text-black"
            />
            <Input
              label="Defects Found (leave empty if none)"
              value={inspectionForm.defects_found}
              onChange={e => setInspectionForm(f => ({ ...f, defects_found: e.target.value }))}
              textarea
              className="text-black"
              labelClassName="text-black"
            />
            <Input
              label="Additional Comments or Recommendations"
              value={inspectionForm.comments}
              onChange={e => setInspectionForm(f => ({ ...f, comments: e.target.value }))}
              textarea
              className="text-black"
              labelClassName="text-black"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowInspectionModal(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-green-600 hover:bg-green-700" loading={inspectionLoading}>
                Submit Inspection
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default BatchesPage;
