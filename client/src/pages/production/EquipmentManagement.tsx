import React, { useEffect, useRef, useState } from 'react';
import EquipmentService from '../../services/equipmentService';
import api from '../../services/api';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import { Filter as FilterIcon, ChevronDown, X } from 'lucide-react';

type Equipment = any;
// eslint-disable-next-line @typescript-eslint/no-unused-vars
// type Maintenance = any;

const defaultEquipment = {
  equipment_name: '',
  equipment_code: '',
  type: 'CNC MACHINE',
  status: 'AVAILABLE',
  manufacturer: '',
  model: '',
  location_id: '',
  department: '',
  capacity_per_hour: '',
  operating_cost_per_hour: '',
  power_consumption_kw: '',
  installation_date: '',
  warranty_expiry_date: '',
  efficiency: '',
  image: undefined as File | undefined,
};

const EquipmentManagement: React.FC = () => {
  const [metrics, setMetrics] = useState({ total: 0, active: 0, underMaintenance: 0, avgEfficiency: 0 });
  const [items, setItems] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...defaultEquipment });
  const [showSchedule, setShowSchedule] = useState(false);
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; name: string } | null>(null);
  const [scheduleForm, setScheduleForm] = useState<any>({
    maintenance_type: 'Preventive',
    category: 'Mechanical',
    priority: 'Medium',
    scheduled_date: '',
    assigned_to: '',
    description: '',
    parts_cost: '',
    labor_cost: '',
    external_service_cost: '',
  });
  const [warehouses, setWarehouses] = useState<{ value: string; label: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'equipment' | 'maintenance'>('equipment');
  const [maintenanceList, setMaintenanceList] = useState<any[]>([]);
  const [scheduleSaving, setScheduleSaving] = useState(false);

  // Excel-like filters (equipment tab only and maintenance tab)
  type ColumnFilter = { selectedValues: string[] };
  const [columnFilters, setColumnFilters] = useState<Record<string, ColumnFilter>>({});
  const [openFilterFor, setOpenFilterFor] = useState<string | null>(null);
  const [listSearch, setListSearch] = useState<string>('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const statusColor = (status: string) => {
    switch (status) {
      case 'RUNNING': return 'success';
      case 'AVAILABLE': return 'primary';
      case 'MAINTENANCE': return 'warning';
      case 'OFFLINE': return 'error';
      default: return 'gray';
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await EquipmentService.list();
      console.log('Equipment response:', res);
      setItems(res.items || res);
      setMetrics(res.metrics || (await EquipmentService.getMetrics()));
      setLoading(false);
    } catch (error) {
      console.error('Error fetching equipment:', error);
      setLoading(false);
      setItems([]);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const loadMaintenance = async () => {
    try {
      const list = await EquipmentService.listMaintenance();
      setMaintenanceList(list || []);
    } catch {
      setMaintenanceList([]);
    }
  };
  useEffect(() => { loadMaintenance(); }, []);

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

  const getEquipColumnValue = (e: any, key: string) => {
    switch (key) {
      case 'equipment_code': return e.equipment_code;
      case 'equipment_name': return e.equipment_name;
      case 'type': return e.type;
      case 'location': return e.location?.name || '-';
      case 'status': return e.status;
      case 'efficiency': return e.efficiency;
      case 'manufacturer': return e.manufacturer || '-';
      case 'model': return e.model || '-';
      default: return undefined;
    }
  };
  const getMaintColumnValue = (m: any, key: string) => {
    switch (key) {
      case 'equipment': return m.equipment?.equipment_name || '-';
      case 'type': return m.maintenance_type;
      case 'scheduled_date': return new Date(m.scheduled_date).toISOString().substring(0,10);
      case 'priority': return m.priority;
      case 'status': return m.status;
      case 'assigned_to': return m.assigned_to || '-';
      default: return undefined;
    }
  };
  const getUniqueValues = (dataset: any[], getter: (row:any, key:string)=>any, key: string): string[] => {
    const setVals = new Set<string>();
    for (const row of dataset) {
      const v = getter(row, key);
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
  const clearColumnFilter = (key: string) => { setColumnFilters(prev => ({ ...prev, [key]: { selectedValues: [] } })); };
  const renderFilterDropdown = (dataset: any[], getter: (row:any, key:string)=>any) => (key: string) => {
    const f = columnFilters[key] || { selectedValues: [] };
    const allValues = getUniqueValues(dataset, getter, key).filter(v => v.toLowerCase().includes(listSearch.toLowerCase()));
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
          <Input placeholder="Search values" value={listSearch} onChange={e => setListSearch(e.target.value)} />
        </div>
        <div className="max-h-44 overflow-auto border rounded">
          <label className="flex items-center gap-2 px-2 py-1 border-b">
            <input type="checkbox" checked={allChecked} onChange={(e) => {
              if (e.target.checked) updateColumnFilter(key, () => ({ selectedValues: [...allValues] })); else updateColumnFilter(key, () => ({ selectedValues: [] }));
            }} />
            <span>Select All</span>
          </label>
          {allValues.map(v => (
            <label key={v} className="flex items-center gap-2 px-2 py-1">
              <input type="checkbox" checked={f.selectedValues?.includes(v) || false} onChange={(e) => {
                const selected = new Set(f.selectedValues || []);
                if (e.target.checked) selected.add(v); else selected.delete(v);
                updateColumnFilter(key, () => ({ selectedValues: Array.from(selected) }));
              }} />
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

  const handleCreate = async () => {
    if (!form.equipment_code || !form.equipment_name || !form.type || !form.location_id) {
      alert('Please fill Equipment Code, Equipment Name, Type, and Location.');
      return;
    }
    const payload: any = { ...form };
    if (form.image) payload.image = form.image;
    try {
      setSaving(true);
      await EquipmentService.create(payload);
      setShowAdd(false);
      setForm({ ...defaultEquipment });
      fetchData();
    } catch (e: any) {
      console.error(e);
      const msg = e?.response?.data?.message || e?.response?.data?.error || e?.message || 'Failed to create equipment';
      alert(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleSchedule = async () => {
    if (!selectedEquipmentId) {
      alert('Please choose an equipment from the table to schedule maintenance.');
      return;
    }
    if (!scheduleForm.maintenance_type || !scheduleForm.scheduled_date || !scheduleForm.description) {
      alert('Please fill Maintenance Type, Scheduled Date and Description.');
      return;
    }
    try {
      setScheduleSaving(true);
      await EquipmentService.scheduleMaintenance(selectedEquipmentId, scheduleForm);
      setShowSchedule(false);
      setActiveTab('maintenance');
      await loadMaintenance();
      // reset
      setScheduleForm({
        maintenance_type: 'Preventive',
        category: 'Mechanical',
        priority: 'Medium',
        scheduled_date: '',
        assigned_to: '',
        description: '',
        parts_cost: '',
        labor_cost: '',
        external_service_cost: '',
      });
      setSelectedEquipmentId(null);
    } catch (e: any) {
      console.error(e);
      alert(e?.response?.data?.message || e?.response?.data?.error || 'Failed to schedule maintenance');
    } finally {
      setScheduleSaving(false);
    }
  };

  const typeOptions = ['CNC MACHINE', 'PRESS', 'WELDING', 'CONVEYOR', 'TESTING', 'PACKAGING'];
  const statusOptions = ['AVAILABLE', 'RUNNING', 'MAINTENANCE', 'OFFLINE'];

  // Load warehouses when Add modal opens
  useEffect(() => {
    const loadWh = async () => {
      try {
        const res = await api.get('/warehouses');
        setWarehouses([{ value: '', label: 'Select Location' }, ...res.data.data.map((w: any) => ({ value: w.location_id, label: w.name }))]);
      } catch {
        setWarehouses([{ value: '', label: 'Select Location' }]);
      }
    };
    if (showAdd || showEdit) loadWh();
  }, [showAdd, showEdit]);

  return (
    <div className="space-y-6 text-black">
      {/* Tabs */}
      <div className="flex items-center gap-4">
        <button onClick={() => setActiveTab('equipment')} className={`px-3 py-2 rounded-md text-sm ${activeTab==='equipment' ? 'bg-primary-600 text-white' : 'bg-white text-gray-700 border'}`}>
          Equipment ({items.length})
        </button>
        <button onClick={() => setActiveTab('maintenance')} className={`px-3 py-2 rounded-md text-sm ${activeTab==='maintenance' ? 'bg-primary-600 text-white' : 'bg-white text-gray-700 border'}`}>
          Maintenance ({maintenanceList.filter(m => m.status !== 'COMPLETED').length})
        </button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg p-4 shadow"><div className="text-sm text-gray-500">Total Equipment</div><div className="text-2xl font-semibold">{metrics.total}</div></div>
        <div className="bg-white rounded-lg p-4 shadow"><div className="text-sm text-gray-500">Active Equipment</div><div className="text-2xl font-semibold">{metrics.active}</div></div>
        <div className="bg-white rounded-lg p-4 shadow"><div className="text-sm text-gray-500">Under Maintenance</div><div className="text-2xl font-semibold">{metrics.underMaintenance}</div></div>
        <div className="bg-white rounded-lg p-4 shadow"><div className="text-sm text-gray-500">Avg Efficiency</div><div className="text-2xl font-semibold">{metrics.avgEfficiency}%</div></div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg p-4 shadow flex items-center gap-4">
        <Button variant="primary" onClick={() => setShowAdd(true)}>+ Add Equipment</Button>
        {/* <Button variant="secondary" onClick={() => { setActiveTab('maintenance'); setShowSchedule(true); }}>Schedule Maintenance</Button> */}
      </div>

      {/* Search/Filters placeholder (equipment tab only) */}
      {activeTab === 'equipment' && (
        <div className="flex items-center gap-3">
          <Input placeholder="Global search across all equipment..." className="flex-1" onChange={() => {}} />
        </div>
      )}

      {/* Equipment Table */}
      {activeTab === 'equipment' && (
        <div className="bg-white rounded-lg shadow overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                {[
                  { label: 'Code', key: 'equipment_code' },
                  { label: 'Name', key: 'equipment_name' },
                  { label: 'Type', key: 'type' },
                  { label: 'Location', key: 'location' },
                  { label: 'Status', key: 'status' },
                  { label: 'Efficiency', key: 'efficiency' },
                  { label: 'Manufacturer', key: 'manufacturer' },
                  { label: 'Model', key: 'model' },
                ].map(col => (
                  <th key={col.key} className="px-4 py-3 text-left relative">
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
                        {renderFilterDropdown(items, getEquipColumnValue)(col.key)}
                      </div>
                    )}
                  </th>
                ))}
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((e: any) => (
                <tr key={e.equipment_id} className="border-t">
                  <td className="px-4 py-3">{e.equipment_code}</td>
                  <td className="px-4 py-3">{e.equipment_name}</td>
                  <td className="px-4 py-3"><Badge variant="primary">{e.type}</Badge></td>
                  <td className="px-4 py-3">{e.location?.name || '-'}</td>
                  <td className="px-4 py-3"><Badge variant={statusColor(e.status) as any}>{e.status}</Badge></td>
                  <td className="px-4 py-3">{e.efficiency ? `${e.efficiency}%` : '-'}</td>
                  <td className="px-4 py-3">{e.manufacturer || '-'}</td>
                  <td className="px-4 py-3">{e.model || '-'}</td>
                  <td className="px-4 py-3 space-x-2">
                    <Button size="sm" variant="secondary" onClick={() => { setSelectedEquipmentId(e.equipment_id); setShowSchedule(true); }}>🗓</Button>
                    <Button size="sm" variant="outline" onClick={() => { setEditId(e.equipment_id); setForm({
                      equipment_name: e.equipment_name,
                      equipment_code: e.equipment_code,
                      type: e.type,
                      status: e.status,
                      manufacturer: e.manufacturer || '',
                      model: e.model || '',
                      location_id: e.location_id || '',
                      department: e.department || '',
                      capacity_per_hour: e.capacity_per_hour ?? '',
                      operating_cost_per_hour: e.operating_cost_per_hour ?? '',
                      power_consumption_kw: e.power_consumption_kw ?? '',
                      installation_date: e.installation_date ? String(e.installation_date).slice(0,10) : '',
                      warranty_expiry_date: e.warranty_expiry_date ? String(e.warranty_expiry_date).slice(0,10) : '',
                      efficiency: e.efficiency ?? '',
                      image: undefined,
                    }); setShowEdit(true); }}>✏️ Edit</Button>
                    <Button size="sm" variant="danger" onClick={() => setConfirmDelete({ id: e.equipment_id, name: e.equipment_name })}>🗑</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Maintenance Table */}
      {activeTab === 'maintenance' && (
        <div className="bg-white rounded-lg shadow overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                {[
                  { label: 'Equipment', key: 'equipment' },
                  { label: 'Type', key: 'type' },
                  { label: 'Scheduled Date', key: 'scheduled_date' },
                  { label: 'Priority', key: 'priority' },
                  { label: 'Status', key: 'status' },
                  { label: 'Assigned To', key: 'assigned_to' },
                ].map(col => (
                  <th key={col.key} className="px-4 py-3 text-left relative">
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
                        {renderFilterDropdown(maintenanceList, getMaintColumnValue)(col.key)}
                      </div>
                    )}
                  </th>
                ))}
                <th className="px-4 py-3 text-left">Cost</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {maintenanceList
                .filter(m => m.status !== 'COMPLETED')
                .map((m) => (
                <tr key={m.maintenance_id} className="border-t">
                  <td className="px-4 py-3">{m.equipment?.equipment_name || '-'}</td>
                  <td className="px-4 py-3"><Badge variant="neutral">{m.maintenance_type}</Badge></td>
                  <td className="px-4 py-3">{new Date(m.scheduled_date).toLocaleDateString()}</td>
                  <td className="px-4 py-3"><Badge variant={m.priority === 'High' || m.priority === 'HIGH' ? 'warning' : 'primary'}>{m.priority}</Badge></td>
                  <td className="px-4 py-3"><Badge variant={m.status === 'IN_PROGRESS' ? 'primary' : 'neutral'}>{m.status}</Badge></td>
                  <td className="px-4 py-3">{m.assigned_to || '-'}</td>
                  <td className="px-4 py-3">${(m.parts_cost||0)+(m.labor_cost||0)+(m.external_service_cost||0)}</td>
                  <td className="px-4 py-3 space-x-2">
                    <Button size="sm" variant="outline" onClick={async ()=>{ await EquipmentService.updateMaintenance(m.maintenance_id, { status: 'COMPLETED' }); loadMaintenance(); }}>✔</Button>
                    <Button size="sm" variant="danger" onClick={async ()=>{ await EquipmentService.deleteMaintenance(m.maintenance_id); loadMaintenance(); }}>🗑</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Equipment Modal */}
      <Modal isOpen={showAdd} onClose={() => setShowAdd(false)} title="Add New Equipment">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Equipment Code" value={form.equipment_code} onChange={(e:any)=>setForm({...form, equipment_code:e.target.value})} />
          <Input label="Equipment Name" value={form.equipment_name} onChange={(e:any)=>setForm({...form, equipment_name:e.target.value})} />
          <Select label="Type" value={form.type} onChange={(e:any)=>setForm({...form, type: e.target.value})} options={typeOptions.map(v=>({label:v,value:v}))} />
          <Select label="Status" value={form.status} onChange={(e:any)=>setForm({...form, status: e.target.value})} options={statusOptions.map(v=>({label:v,value:v}))} />
          <Input label="Manufacturer" value={form.manufacturer} onChange={(e:any)=>setForm({...form, manufacturer:e.target.value})} />
          <Input label="Model" value={form.model} onChange={(e:any)=>setForm({...form, model:e.target.value})} />
          <Select label="Location" value={form.location_id} onChange={(e:any)=>setForm({...form, location_id:e.target.value})} options={warehouses} />
          <Input label="Department" value={form.department} onChange={(e:any)=>setForm({...form, department:e.target.value})} />
          <Input label="Capacity/Hour" value={form.capacity_per_hour} onChange={(e:any)=>setForm({...form, capacity_per_hour:e.target.value})} />
          <Input label="Operating Cost/Hour ($)" value={form.operating_cost_per_hour} onChange={(e:any)=>setForm({...form, operating_cost_per_hour:e.target.value})} />
          <Input label="Power Consumption (kW)" value={form.power_consumption_kw} onChange={(e:any)=>setForm({...form, power_consumption_kw:e.target.value})} />
          <Input type="date" label="Installation Date" value={form.installation_date} onChange={(e:any)=>setForm({...form, installation_date:e.target.value})} />
          <Input type="date" label="Warranty Expiry Date" value={form.warranty_expiry_date} onChange={(e:any)=>setForm({...form, warranty_expiry_date:e.target.value})} />
          <Input label="Efficiency (%)" value={form.efficiency} onChange={(e:any)=>setForm({...form, efficiency:e.target.value})} />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Image</label>
            <input type="file" accept="image/*" onChange={(e:any)=>setForm({...form, image:e.target.files?.[0]})} />
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={()=>setShowAdd(false)}>Cancel</Button>
          <Button variant="primary" onClick={handleCreate} loading={saving}>Save</Button>
        </div>
      </Modal>

      {/* Edit Equipment Modal */}
      <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit Equipment">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Equipment Code" value={form.equipment_code} onChange={(e:any)=>setForm({...form, equipment_code:e.target.value})} />
          <Input label="Equipment Name" value={form.equipment_name} onChange={(e:any)=>setForm({...form, equipment_name:e.target.value})} />
          <Select label="Type" value={form.type} onChange={(e:any)=>setForm({...form, type: e.target.value})} options={typeOptions.map(v=>({label:v,value:v}))} />
          <Select label="Status" value={form.status} onChange={(e:any)=>setForm({...form, status: e.target.value})} options={statusOptions.map(v=>({label:v,value:v}))} />
          <Input label="Manufacturer" value={form.manufacturer} onChange={(e:any)=>setForm({...form, manufacturer:e.target.value})} />
          <Input label="Model" value={form.model} onChange={(e:any)=>setForm({...form, model:e.target.value})} />
          <Select label="Location" value={form.location_id} onChange={(e:any)=>setForm({...form, location_id:e.target.value})} options={warehouses} />
          <Input label="Department" value={form.department} onChange={(e:any)=>setForm({...form, department:e.target.value})} />
          <Input label="Capacity/Hour" value={form.capacity_per_hour} onChange={(e:any)=>setForm({...form, capacity_per_hour:e.target.value})} />
          <Input label="Operating Cost/Hour ($)" value={form.operating_cost_per_hour} onChange={(e:any)=>setForm({...form, operating_cost_per_hour:e.target.value})} />
          <Input label="Power Consumption (kW)" value={form.power_consumption_kw} onChange={(e:any)=>setForm({...form, power_consumption_kw:e.target.value})} />
          <Input type="date" label="Installation Date" value={form.installation_date} onChange={(e:any)=>setForm({...form, installation_date:e.target.value})} />
          <Input type="date" label="Warranty Expiry Date" value={form.warranty_expiry_date} onChange={(e:any)=>setForm({...form, warranty_expiry_date:e.target.value})} />
          <Input label="Efficiency (%)" value={form.efficiency} onChange={(e:any)=>setForm({...form, efficiency:e.target.value})} />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Image</label>
            <input type="file" accept="image/*" onChange={(e:any)=>setForm({...form, image:e.target.files?.[0]})} />
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={()=>setShowEdit(false)}>Cancel</Button>
          <Button variant="primary" loading={saving} onClick={async ()=>{
            if (!editId) return; 
            try {
              setSaving(true);
              await EquipmentService.update(editId, form);
              setShowEdit(false);
              setEditId(null);
              setForm({ ...defaultEquipment });
              fetchData();
            } finally { setSaving(false); }
          }}>Save Changes</Button>
        </div>
      </Modal>

      {/* Schedule Maintenance Modal */}
      <Modal isOpen={showSchedule} onClose={()=>setShowSchedule(false)} title="Schedule Maintenance">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select label="Maintenance Type" value={scheduleForm.maintenance_type} onChange={(e:any)=>setScheduleForm({...scheduleForm, maintenance_type:e.target.value})} options={["Preventive","Corrective"].map(v=>({label:v,value:v}))} />
          <Select label="Category" value={scheduleForm.category} onChange={(e:any)=>setScheduleForm({...scheduleForm, category:e.target.value})} options={["Mechanical","Electrical","Other"].map(v=>({label:v,value:v}))} />
          <Select label="Priority" value={scheduleForm.priority} onChange={(e:any)=>setScheduleForm({...scheduleForm, priority:e.target.value})} options={["Low","Medium","High","Critical"].map(v=>({label:v,value:v}))} />
          <Input type="date" label="Scheduled Date" value={scheduleForm.scheduled_date} onChange={(e:any)=>setScheduleForm({...scheduleForm, scheduled_date:e.target.value})} />
          <Input label="Assigned To" value={scheduleForm.assigned_to} onChange={(e:any)=>setScheduleForm({...scheduleForm, assigned_to:e.target.value})} />
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea className="w-full rounded-md border border-gray-300 p-2" rows={4} value={scheduleForm.description} onChange={(e)=>setScheduleForm({...scheduleForm, description:e.target.value})} />
          </div>
          <Input label="Parts Cost ($)" value={scheduleForm.parts_cost} onChange={(e:any)=>setScheduleForm({...scheduleForm, parts_cost:e.target.value})} />
          <Input label="Labor Cost ($)" value={scheduleForm.labor_cost} onChange={(e:any)=>setScheduleForm({...scheduleForm, labor_cost:e.target.value})} />
          <Input label="External Service Cost ($)" value={scheduleForm.external_service_cost} onChange={(e:any)=>setScheduleForm({...scheduleForm, external_service_cost:e.target.value})} />
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={()=>setShowSchedule(false)}>Cancel</Button>
          <Button variant="primary" onClick={handleSchedule} loading={scheduleSaving}>Schedule</Button>
        </div>
      </Modal>

      {/* Confirm Delete Modal */}
      <Modal isOpen={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Delete Equipment" size="sm">
        <div className="space-y-4">
          <p className="text-gray-700">Are you sure you want to delete equipment
            <span className="font-semibold"> {confirmDelete?.name}</span>? This action cannot be undone.</p>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setConfirmDelete(null)}>Cancel</Button>
            <Button variant="danger" onClick={async () => { if (confirmDelete) { await EquipmentService.remove(confirmDelete.id); setConfirmDelete(null); fetchData(); } }}>Delete</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default EquipmentManagement;


