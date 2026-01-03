import React, { useState, useRef, useEffect } from 'react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { Download, Upload, Database, ChevronDown, Check, FileText } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const TABLE_OPTIONS = [
  { value: 'suppliers', label: 'Suppliers' },
  { value: 'stock', label: 'Stock Inventory' },
  { value: 'stock_movements', label: 'Stock Movements' },
  { value: 'rfq', label: 'RFQ' },
  { value: 'purchase_orders', label: 'Purchase Orders' },
  { value: 'invoices', label: 'Invoices' },
  { value: 'bom', label: 'Bill of Materials' },
  { value: 'bom_items', label: 'BoM Items' },
  { value: 'production_orders', label: 'Production Orders' },
  { value: 'jobs', label: 'Production Jobs' },
  { value: 'equipment', label: 'Equipment' },
  { value: 'raw_materials', label: 'Raw Materials' },
  { value: 'warehouses', label: 'Warehouses' },
  // Master data additions from schema
  { value: 'customers', label: 'Customers' },
  { value: 'finished_goods', label: 'Finished Goods' },
  { value: 'logistics_providers', label: 'Logistics Providers' },
  { value: 'qc_instructions', label: 'QC Instructions' },
  { value: 'qc_checklists', label: 'QC Checklists' },
  { value: 'production_schedule', label: 'Production Schedule' },
  { value: 'qc_batches', label: 'QC Batches' },
];

// Subset of master data table keys for single-sheet export
const MASTER_TABLE_VALUES = [
  'suppliers',
  'raw_materials',
  'warehouses',
  'equipment',
  'customers',
  'finished_goods',
  'logistics_providers',
  'qc_instructions',
  'qc_checklists',
  'bom', 
  'bom_items', 
  'stock', 
  'production_schedule', 
  'qc_batches', 
];

const FORMAT_OPTIONS = [
  { value: 'excel', label: 'Excel (.xlsx)', icon: '📊' },
  { value: 'csv', label: 'CSV (.csv)', icon: '📄' },
];

const IMPORT_MODES = [
  { value: 'create', label: 'Create (Add new rows)' },
  { value: 'update', label: 'Update (Modify existing)' },
  { value: 'delete', label: 'Delete (Remove records)' },
];

const ManageDataPage: React.FC = () => {
  // Tab state
  const [activeTab, setActiveTab] = useState<'export' | 'import'>('export');

  // Export state
  const [selectedTables, setSelectedTables] = useState<string[]>([]);
  const [selectedFormats, setSelectedFormats] = useState<string[]>(['excel']);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [downloading, setDownloading] = useState(false);

  // Import state
  const [importTable, setImportTable] = useState('');
  const [importMode, setImportMode] = useState('create');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);

  // Dropdown state for tables
  const [showTableDropdown, setShowTableDropdown] = useState(false);
  const tableDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (tableDropdownRef.current && !tableDropdownRef.current.contains(event.target as Node)) {
        setShowTableDropdown(false);
      }
    }
    if (showTableDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showTableDropdown]);

  // Export handlers
  const handleTableMultiSelect = (value: string) => {
    setSelectedTables(prev => {
      if (prev.includes(value)) return prev.filter(v => v !== value);
      return [...prev, value];
    });
  };

  const handleFormatChange = (value: string) => {
    setSelectedFormats(prev => {
      if (prev.includes(value)) return prev.filter(v => v !== value);
      return [...prev, value];
    });
  };

  const handleDownload = async () => {
    if (selectedTables.length === 0 || selectedFormats.length === 0) {
      toast.error('Please select at least one table and one format');
      return;
    }
    if (fromDate && toDate && new Date(fromDate) > new Date(toDate)) {
      toast.error('From date cannot be later than to date');
      return;
    }
    setDownloading(true);
    try {
      for (const format of selectedFormats) {
        const payload = {
          tables: selectedTables,
          format,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
        };
        // Use correct API endpoint and responseType
        const res = await api.post('/export', payload, { responseType: 'blob' });
        const blob = new Blob([res.data], {
          type: format === 'excel'
            ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            : 'text/csv'
        });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        const timestamp = new Date().toISOString().split('T')[0];
        link.download = `d4_export_${selectedTables.join('_')}_${timestamp}.${format === 'excel' ? 'xlsx' : 'csv'}`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      }
      toast.success('Export completed!');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || e?.message || 'Failed to export data');
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadAllMasterMultiSheet = async () => {
    if (selectedFormats.length === 0) {
      toast.error('Please select at least one format');
      return;
    }
    if (fromDate && toDate && new Date(fromDate) > new Date(toDate)) {
      toast.error('From date cannot be later than to date');
      return;
    }
    setDownloading(true);
    try {
      for (const format of selectedFormats) {
        const payload = {
          tables: MASTER_TABLE_VALUES,
          format,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
        } as const;
        const res = await api.post('/export', payload, { responseType: 'blob' });
        const blob = new Blob([res.data], {
          type: format === 'excel'
            ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            : 'text/csv'
        });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        const timestamp = new Date().toISOString().split('T')[0];
        link.download = `d4_export_all_master_multisheet_${timestamp}.${format === 'excel' ? 'xlsx' : 'csv'}`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      }
      toast.success('All master tables exported (multiple sheets)!');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || e?.message || 'Failed to export all master tables');
    } finally {
      setDownloading(false);
      setShowTableDropdown(false);
    }
  };

  // Import handlers
  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportFile(e.target.files?.[0] || null);
  };

  const handleImport = async () => {
    if (!importTable || !importMode || !importFile) {
      toast.error('Please select table, mode, and file');
      return;
    }
    setImporting(true);
    try {
      const formData = new FormData();
      formData.append('table', importTable);
      formData.append('mode', importMode);
      formData.append('file', importFile);
      await api.post('/import', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Import completed successfully!');
      setImportFile(null);
      setImportTable('');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || e?.message || 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadTemplate = async (table: string) => {
    try {
      // Use correct API endpoint and responseType
      const res = await api.get(`/import/template?table=${table}`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${table}_template.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`Template downloaded for ${table}`);
    } catch (e: any) {
      toast.error('Failed to download template');
    }
  };

  return (
    <div className="space-y-6 w-full max-w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 flex items-center gap-2">
            <Database className="h-7 w-7 text-primary-600" />
            Manage Data
          </h1>
          <p className="text-gray-600 text-base sm:text-sm">
            Export data, download templates, and import data with validation
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-2">
        <Button
          variant={activeTab === 'export' ? 'primary' : 'outline'}
          onClick={() => setActiveTab('export')}
          className="flex items-center gap-2"
        >
          <Download className="h-4 w-4" />
          Export & Templates
        </Button>
        <Button
          variant={activeTab === 'import' ? 'primary' : 'outline'}
          onClick={() => setActiveTab('import')}
          className="flex items-center gap-2"
        >
          <Upload className="h-4 w-4" />
          Import Data
        </Button>
      </div>

      {/* Export Section */}
      {activeTab === 'export' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden text-black">
          <div className="p-6 space-y-8">
            {/* Table Selection */}
            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Choose Tables ({selectedTables.length} selected)
              </label>
              <div className="relative" ref={tableDropdownRef}>
                <button
                  type="button"
                  className="w-full border border-gray-300 rounded-lg p-3 flex justify-between items-center bg-white hover:bg-gray-50 focus:ring-2 focus:ring-primary-500"
                  onClick={() => setShowTableDropdown(v => !v)}
                >
                  <span className="text-gray-700">
                    {selectedTables.length === 0
                      ? 'Select tables...'
                      : selectedTables.map(t => TABLE_OPTIONS.find(opt => opt.value === t)?.label).join(', ')
                    }
                  </span>
                  <ChevronDown className="h-4 w-4 text-gray-400" />
                </button>
                {showTableDropdown && (
                  <div className="absolute z-20 mt-2 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-72 overflow-y-auto">
                    <button
                      type="button"
                      className="w-full text-left px-3 py-2 bg-primary-50 hover:bg-primary-100 text-primary-800 font-semibold flex items-center gap-2 border-b border-gray-200"
                      onClick={handleDownloadAllMasterMultiSheet}
                    >
                      <FileText className="h-4 w-4" />
                      All Master Tables (Multiple Sheets)
                    </button>
                    {TABLE_OPTIONS.map(opt => (
                      <label
                        key={opt.value}
                        className={`flex items-center px-3 py-2 cursor-pointer hover:bg-primary-50 transition-colors ${
                          selectedTables.includes(opt.value) ? 'bg-primary-50' : ''
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selectedTables.includes(opt.value)}
                          onChange={() => handleTableMultiSelect(opt.value)}
                          className="mr-2 accent-primary-600"
                        />
                        <span className="flex-1 text-gray-900 font-medium">{opt.label}</span>
                        {selectedTables.includes(opt.value) && (
                          <Check className="h-4 w-4 text-primary-600 ml-2" />
                        )}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Format Selection */}
            <div>
              <label className="block text-gray-700 font-medium mb-4">
                Select Format(s)
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {FORMAT_OPTIONS.map(opt => (
                  <div
                    key={opt.value}
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all hover:border-green-300 ${
                      selectedFormats.includes(opt.value) 
                        ? 'border-green-500 bg-green-50' 
                        : 'border-gray-200 bg-white hover:bg-gray-50'
                    }`}
                    onClick={() => handleFormatChange(opt.value)}
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                        selectedFormats.includes(opt.value)
                          ? 'bg-green-600 border-green-600'
                          : 'border-gray-300'
                      }`}>
                        {selectedFormats.includes(opt.value) && (
                          <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        )}
                      </div>
                      <span className="text-2xl">{opt.icon}</span>
                      <div className="font-medium text-gray-900">{opt.label}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Date Range Filter */}
            <div>
              <label className="block text-gray-700 font-medium mb-4">
                Date Range (Optional)
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">From Date</label>
                  <Input
                    type="date"
                    value={fromDate}
                    onChange={e => setFromDate(e.target.value)}
                    className="w-full"
                    max={toDate || new Date().toISOString().split('T')[0]}
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">To Date</label>
                  <Input
                    type="date"
                    value={toDate}
                    onChange={e => setToDate(e.target.value)}
                    className="w-full"
                    min={fromDate}
                    max={new Date().toISOString().split('T')[0]}
                  />
                </div>
              </div>
            </div>

            {/* Download Button */}
            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4 border-t border-gray-200">
              <Button
                onClick={handleDownloadAllMasterMultiSheet}
                loading={downloading}
                className="bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-2 px-6 py-3"
              >
                <FileText className="h-4 w-4" />
                {downloading ? 'Exporting...' : 'All Master Tables (Multiple Sheets)'}
              </Button>
              <Button
                onClick={handleDownload}
                loading={downloading}
                disabled={selectedTables.length === 0 || selectedFormats.length === 0}
                className="bg-primary-600 hover:bg-primary-700 text-white flex items-center gap-2 px-6 py-3"
              >
                <Download className="h-4 w-4" />
                {downloading ? 'Exporting...' : 'Download Export'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Import Section */}
      {activeTab === 'import' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden text-black">
          <div className="p-6 space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                <Upload className="h-5 w-5 text-primary-600" />
                Import Data
              </h3>
              <p className="text-gray-600 text-sm mb-6">
                Upload CSV, Excel, or JSON files to update your tables. Choose the target table and import mode.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div>
                  <label className="block text-gray-700 font-medium mb-2">Target Table</label>
                  <select
                    className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-primary-500"
                    value={importTable}
                    onChange={e => setImportTable(e.target.value)}
                  >
                    <option value="">Select table...</option>
                    {TABLE_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">Import Mode</label>
                  <select
                    className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-primary-500"
                    value={importMode}
                    onChange={e => setImportMode(e.target.value)}
                  >
                    {IMPORT_MODES.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">Select File</label>
                  <div className="relative w-full">
                    <input
                      id="import-file"
                      type="file"
                      accept=".csv,.xlsx,.xls,.json"
                      onChange={handleImportFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      style={{ height: '48px' }}
                    />
                    <label
                      htmlFor="import-file"
                      className={`flex items-center justify-between border border-gray-300 rounded-lg px-4 py-3 bg-white cursor-pointer hover:bg-gray-50 transition-colors w-full`}
                      style={{ minHeight: '48px' }}
                    >
                      <span className="text-gray-700">
                        {importFile ? importFile.name : 'Choose file'}
                      </span>
                      <span className="text-xs text-gray-500 ml-2">Supports CSV, Excel, and JSON files</span>
                    </label>
                  </div>
                </div>
              </div>

              

              <div className="flex justify-end pt-4 border-t border-gray-200">
                <Button
                  onClick={handleImport}
                  loading={importing}
                  disabled={!importTable || !importMode || !importFile}
                  className="bg-primary-600 hover:bg-primary-700 text-white flex items-center gap-2 px-6 py-3"
                >
                  <Upload className="h-4 w-4" />
                  {importing ? 'Importing...' : 'Import Data'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageDataPage;
