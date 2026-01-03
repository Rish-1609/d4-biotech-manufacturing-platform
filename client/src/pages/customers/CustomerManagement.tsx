import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Edit, Trash2, Plus, Search, Filter as FilterIcon, ChevronDown, X } from 'lucide-react';
import { customerService } from '../../services/customerService';
import { formatCurrencyINR } from '../../utils/format';
import Tabs from '../../components/ui/Tabs';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';

type Customer = any;

const statusBadge = (status?: string) => {
  const map: Record<string, string> = {
    ACTIVE: 'bg-green-100 text-green-700',
    PROSPECT: 'bg-yellow-100 text-yellow-700',
    BLOCKED: 'bg-red-100 text-red-700',
  };
  return map[status || 'ACTIVE'] || 'bg-gray-100 text-gray-700';
};

const CustomerManagement: React.FC = () => {
  const [stats, setStats] = useState<any>();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('updated_at');
  const [sortOrder, setSortOrder] = useState<'asc'|'desc'>('desc');
  const [showCreate, setShowCreate] = useState(false);
  const [viewCustomer, setViewCustomer] = useState<Customer | null>(null);

  // Add row selection state for highlight
  const [selectedRow, setSelectedRow] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      // Avoid sending empty search param; only include when non-empty
      const params = search && search.trim() !== '' ? { search } : {};
      // Run both requests in parallel but handle each result independently
      const [statsRes, listRes] = await Promise.allSettled([
        customerService.getStats(),
        customerService.list(params),
      ]);

      if (statsRes.status === 'fulfilled') {
        setStats(statsRes.value);
      } else {
        console.error('Failed to load customer stats:', statsRes.reason);
        setStats(undefined);
      }

      if (listRes.status === 'fulfilled') {
        setCustomers(listRes.value);
      } else {
        console.error('Failed to load customers:', listRes.reason);
        setCustomers([]); // show empty instead of leaving UI in error state
      }
    } catch (e) {
      console.error('Unexpected load error:', e);
      setCustomers([]);
      setStats(undefined);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => load(), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  // Excel-like filters
  type TextOperator = 'contains' | 'doesNotContain' | 'beginsWith' | 'endsWith' | 'equals' | 'notEquals';
  type NumberOperator = 'equals' | 'notEquals' | 'greaterThan' | 'greaterThanOrEqual' | 'lessThan' | 'lessThanOrEqual' | 'between';
  type ColumnFilter =
    | { kind: 'text'; selectedValues: string[]; operator?: TextOperator; value?: string }
    | { kind: 'number'; selectedValues: string[]; operator?: NumberOperator; value?: string; value2?: string };
  const [columnFilters, setColumnFilters] = useState<Record<string, ColumnFilter>>({});
  const [openFilterFor, setOpenFilterFor] = useState<string | null>(null);
  const [listSearch, setListSearch] = useState<string>('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const getColumnKind = (key: string): ColumnFilter['kind'] => {
    const numberCols = new Set(['rating', 'credit_score', 'total_orders', 'lifetime_value']);
    return numberCols.has(key) ? 'number' : 'text';
  };

  const getColumnValue = (c: any, key: string): string | number | null | undefined => {
    switch (key) {
      case 'name': return c.name;
      case 'type': return c.type;
      case 'industry': return c.industry;
      case 'rating': return c.rating;
      case 'credit_score': return c.credit_score;
      case 'total_orders': return c.total_orders;
      case 'lifetime_value': return c.lifetime_value;
      case 'status': return c.status;
      default: return undefined;
    }
  };

  const updateColumnFilter = (key: string, updater: (prev?: ColumnFilter) => ColumnFilter) => {
    setColumnFilters(prev => ({ ...prev, [key]: updater(prev[key]) }));
  };

  const clearColumnFilter = (key: string) => {
    setColumnFilters(prev => ({ ...prev, [key]: { kind: getColumnKind(key), selectedValues: [] } as ColumnFilter }));
  };

  const isFilterActive = (key: string) => {
    const f = columnFilters[key];
    if (!f) return false;
    return (f.selectedValues?.length || 0) > 0 || !!f.operator;
  };

  const getUniqueValues = (key: string): string[] => {
    const setVals = new Set<string>();
    customers.forEach(c => {
      const v = getColumnValue(c, key);
      const s = v === null || v === undefined ? '' : String(v);
      setVals.add(s);
    });
    return Array.from(setVals).sort((a,b)=>a.localeCompare(b, undefined, { numeric: true }));
  };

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

  const applyExcelFilters = (rows: any[], filters: Record<string, ColumnFilter>): any[] => {
    let result = [...rows];
    for (const [key, f] of Object.entries(filters)) {
      if (!f) continue;
      const hasSelected = f.selectedValues && f.selectedValues.length > 0;
      const hasCondition = f.operator && (f as any).value !== undefined && (f as any).value !== '';
      if (!hasSelected && !hasCondition) continue;
      result = result.filter((row) => {
        const rawVal = getColumnValue(row, key);
        const valStr = rawVal === null || rawVal === undefined ? '' : String(rawVal).toLowerCase();
        let passSelected = true;
        if (hasSelected) passSelected = f.selectedValues.map(v=>v.toLowerCase()).includes(valStr);
        let passCondition = true;
        if (hasCondition) {
          if (f.kind === 'text') {
            const comp = (f as any).value.toLowerCase();
            switch (f.operator) {
              case 'contains': passCondition = valStr.includes(comp); break;
              case 'doesNotContain': passCondition = !valStr.includes(comp); break;
              case 'beginsWith': passCondition = valStr.startsWith(comp); break;
              case 'endsWith': passCondition = valStr.endsWith(comp); break;
              case 'equals': passCondition = valStr === comp; break;
              case 'notEquals': passCondition = valStr !== comp; break;
              default: passCondition = true;
            }
          } else {
            const num = Number(rawVal);
            const v1 = Number((f as any).value);
            const v2 = Number((f as any).value2);
            switch (f.operator) {
              case 'equals': passCondition = num === v1; break;
              case 'notEquals': passCondition = num !== v1; break;
              case 'greaterThan': passCondition = num > v1; break;
              case 'greaterThanOrEqual': passCondition = num >= v1; break;
              case 'lessThan': passCondition = num < v1; break;
              case 'lessThanOrEqual': passCondition = num <= v1; break;
              case 'between': passCondition = !isNaN(v1) && !isNaN(v2) ? (num >= Math.min(v1, v2) && num <= Math.max(v1, v2)) : true; break;
              default: passCondition = true;
            }
          }
        }
        return passSelected && passCondition;
      });
    }
    return result;
  };

  const applySort = (rows: any[], key: string, order: 'asc'|'desc') => {
    const sorted = [...rows].sort((a,b)=>{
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

  const filteredSorted = useMemo(()=>{
    const filtered = applyExcelFilters(customers, columnFilters);
    return applySort(filtered, sortBy, sortOrder);
  }, [customers, columnFilters, sortBy, sortOrder]);

  const getColumns = () => ([
    { label: 'Customer', key: 'name' },
    { label: 'Type', key: 'type' },
    { label: 'Industry', key: 'industry' },
    { label: 'Rating', key: 'rating' },
    { label: 'Credit Score', key: 'credit_score' },
    { label: 'Total Orders', key: 'total_orders' },
    { label: 'Lifetime Value', key: 'lifetime_value' },
    { label: 'Status', key: 'status' },
  ]);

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
            <input type="checkbox" checked={allChecked} onChange={(e)=>{
              if (e.target.checked) updateColumnFilter(key, () => ({ kind, selectedValues: [...allValues] } as ColumnFilter));
              else updateColumnFilter(key, () => ({ kind, selectedValues: [] } as ColumnFilter));
            }} />
            <span>Select All</span>
          </label>
          {allValues.map(v => (
            <label key={v} className="flex items-center gap-2 px-2 py-1">
              <input type="checkbox" checked={f.selectedValues?.includes(v) || false} onChange={(e)=>{
                const selected = new Set(f.selectedValues || []);
                if (e.target.checked) selected.add(v); else selected.delete(v);
                updateColumnFilter(key, () => ({ kind, selectedValues: Array.from(selected) } as ColumnFilter));
              }} />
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
    <div className="p-6 space-y-6 text-black">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Customer Management</h1>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4 mr-2" /> Add Customer
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <CardStat title="Total Customers" value={stats?.totalCustomers ?? 0} />
        <CardStat title="Active Customers" value={stats?.activeCustomers ?? 0} />
        <CardStat title="Prospects" value={stats?.prospects ?? 0} />
        <CardStat title="Blocked" value={stats?.blocked ?? 0} />
        <CardStat title="Avg Rating" value={(stats?.avgRating ?? 0).toFixed(1)} />
        <CardStat title="Avg LTV" value={formatCurrencyINR(stats?.avgLTV ?? 0)} />
        <CardStat title="Avg Credit Score" value={stats?.avgCreditScore ?? 0} />
      </div>

      {/* Search */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex-1 min-w-[240px] relative">
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search customers..." className="pl-9" />
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow border overflow-x-auto">
        <table className="min-w-full text-sm border-separate border-spacing-0">
          <thead className="sticky top-0 bg-gray-50 text-gray-600 z-10">
            <tr>
              {getColumns().map(col => (
                <th key={col.key} className="px-4 py-3 text-left font-semibold border-b border-gray-200 relative">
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
              <th className="px-4 py-3 text-left font-semibold border-b border-gray-200">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredSorted.map((c, idx) => (
              <tr
                key={c.customer_id}
                className={`transition-colors border-t border-gray-100 hover:bg-blue-50 cursor-pointer ${selectedRow === c.customer_id ? 'bg-blue-100' : idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
                onClick={() => setSelectedRow(selectedRow === c.customer_id ? null : c.customer_id)}
              >
                <td className="px-4 py-2.5 whitespace-nowrap">
                  <div className="font-medium text-gray-900">{c.name}</div>
                  <div className="text-xs text-gray-500">{c.email || c.phone}</div>
                </td>
                <td className="px-4 py-2.5">{c.type}</td>
                <td className="px-4 py-2.5">{c.industry || '-'}</td>
                <td className="px-4 py-2.5">{(c.rating ?? 0).toFixed(1)}</td>
                <td className="px-4 py-2.5">
                  <span className={`px-2 py-1 rounded text-xs ${c.credit_score < 650 ? 'bg-red-50 text-red-700' : c.credit_score < 720 ? 'bg-yellow-50 text-yellow-700' : 'bg-emerald-50 text-emerald-700'}`}>{c.credit_score ?? '-'}</span>
                </td>
                <td className="px-4 py-2.5">{c.total_orders ?? 0}</td>
                <td className="px-4 py-2.5">{formatCurrencyINR(c.lifetime_value ?? 0)}</td>
                <td className="px-4 py-2.5">
                  <span className={`px-2 py-1 rounded-full text-xs ${statusBadge(c.status)}`}>{c.status}</span>
                </td>
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); setViewCustomer(c); }} title="View">
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); setViewCustomer({ ...c, __edit: true }); }} title="Edit">
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" color="danger" onClick={(e) => { e.stopPropagation(); customerService.remove(c.customer_id).then(load); }} title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && customers.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-6 text-center text-gray-500">No customers found</td>
              </tr>
            )}
            {loading && (
              <tr>
                <td colSpan={9} className="px-4 py-6 text-center text-gray-400">Loading...</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <CreateCustomerModal isOpen={showCreate} onClose={() => setShowCreate(false)} onCreated={load} />
      <ViewCustomerModal customer={viewCustomer} onClose={() => setViewCustomer(null)} onUpdated={load} />
    </div>
  );
};

const CardStat: React.FC<{ title: string; value: any }> = ({ title, value }) => (
  <div className="p-4 bg-white rounded-lg border shadow-sm">
    <div className="text-xs text-gray-500">{title}</div>
    <div className="text-xl font-semibold mt-1">{value}</div>
  </div>
);

// Minimal create modal implementing the 5 tabs (basic, contact, business, poc, docs)
const CreateCustomerModal: React.FC<{ isOpen: boolean; onClose: () => void; onCreated: () => void }> = ({ isOpen, onClose, onCreated }) => {
  const [tab, setTab] = useState('basic');
  const [payload, setPayload] = useState<any>({ type: 'B2B', status: 'ACTIVE', rating: 3, credit_score: 700, payment_terms: 'NET30' });

  const tabs = [
    { id: 'basic', label: 'Basic Info' },
    { id: 'contact', label: 'Contact & Address' },
    { id: 'business', label: 'Business Details' },
    { id: 'poc', label: 'Points of Contact' },
    { id: 'docs', label: 'Documents' },
  ];

  const addPoc = () => setPayload((p: any) => ({ ...p, pocs: [...(p.pocs || []), { name: '', email: '', phone: '' }] }));

  const save = async () => {
    await customerService.create(payload);
    onCreated();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add New Customer" footer={
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button onClick={save}>Create Customer</Button>
      </div>
    }>
      <Tabs tabs={tabs} activeId={tab} onChange={setTab} />
      <div className="pt-4 space-y-4">
        {tab === 'basic' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Customer Name" value={payload.name || ''} onChange={(e) => setPayload({ ...payload, name: e.target.value })} />
            <Select label="Customer Type" value={payload.type} onChange={(e) => setPayload({ ...payload, type: e.target.value })} options={[{label:'B2B',value:'B2B'},{label:'B2C',value:'B2C'},{label:'SME',value:'SME'},{label:'Enterprise',value:'Enterprise'}]} />
            <Select label="Status" value={payload.status} onChange={(e) => setPayload({ ...payload, status: e.target.value })} options={[{label:'Active',value:'ACTIVE'},{label:'Prospect',value:'PROSPECT'},{label:'Blocked',value:'BLOCKED'}]} />
            <Input label="Industry" value={payload.industry || ''} onChange={(e) => setPayload({ ...payload, industry: e.target.value })} />
            <Input label="Rating (0-5)" type="number" value={payload.rating} onChange={(e) => setPayload({ ...payload, rating: Number(e.target.value) })} />
            <Input label="Credit Score" type="number" value={payload.credit_score} onChange={(e) => setPayload({ ...payload, credit_score: Number(e.target.value) })} />
            <Input label="Credit Limit" type="number" value={payload.credit_limit || ''} onChange={(e) => setPayload({ ...payload, credit_limit: Number(e.target.value) })} />
            <Select label="Payment Terms" value={payload.payment_terms} onChange={(e) => setPayload({ ...payload, payment_terms: e.target.value })} options={[{label:'NET30',value:'NET30'},{label:'NET45',value:'NET45'},{label:'NET60',value:'NET60'}]} />
            <Select label="Payment Method" value={payload.payment_method || ''} onChange={(e) => setPayload({ ...payload, payment_method: e.target.value })} options={[{label:'Bank Transfer',value:'BANK_TRANSFER'},{label:'Card',value:'CARD'},{label:'Cash',value:'CASH'}]} />
          </div>
        )}
        {tab === 'contact' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Email" value={payload.email || ''} onChange={(e) => setPayload({ ...payload, email: e.target.value })} />
            <Input label="Phone" value={payload.phone || ''} onChange={(e) => setPayload({ ...payload, phone: e.target.value })} />
            <Input label="Website" value={payload.website || ''} onChange={(e) => setPayload({ ...payload, website: e.target.value })} />
            <Input label="Primary Contact" value={payload.primary_contact || ''} onChange={(e) => setPayload({ ...payload, primary_contact: e.target.value })} />
            <div className="md:col-span-2"><Input label="Address" value={payload.address || ''} onChange={(e) => setPayload({ ...payload, address: e.target.value })} /></div>
            <Input label="City" value={payload.city || ''} onChange={(e) => setPayload({ ...payload, city: e.target.value })} />
            <Input label="State" value={payload.state || ''} onChange={(e) => setPayload({ ...payload, state: e.target.value })} />
            <Input label="Pincode" value={payload.pincode || ''} onChange={(e) => setPayload({ ...payload, pincode: e.target.value })} />
            <Input label="Country" value={payload.country || ''} onChange={(e) => setPayload({ ...payload, country: e.target.value })} />
          </div>
        )}
        {tab === 'business' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="GST Number" value={payload.gst_number || ''} onChange={(e) => setPayload({ ...payload, gst_number: e.target.value })} />
            <Input label="PAN Number" value={payload.pan_number || ''} onChange={(e) => setPayload({ ...payload, pan_number: e.target.value })} />
            <div className="md:col-span-2"><Input label="Registration Number" value={payload.registration_number || ''} onChange={(e) => setPayload({ ...payload, registration_number: e.target.value })} /></div>
            <Input label="Bank Name" value={payload.bank_name || ''} onChange={(e) => setPayload({ ...payload, bank_name: e.target.value })} />
            <Input label="Account Number" value={payload.account_number || ''} onChange={(e) => setPayload({ ...payload, account_number: e.target.value })} />
            <div className="md:col-span-2"><Input label="IFSC Code" value={payload.ifsc_code || ''} onChange={(e) => setPayload({ ...payload, ifsc_code: e.target.value })} /></div>
            <Input label="Acquisition Source" value={payload.acquisition_source || ''} onChange={(e) => setPayload({ ...payload, acquisition_source: e.target.value })} />
            <Input label="Assigned Sales Rep" value={payload.assigned_sales_rep || ''} onChange={(e) => setPayload({ ...payload, assigned_sales_rep: e.target.value })} />
            <div className="md:col-span-2"><Input label="Notes" value={payload.notes || ''} onChange={(e) => setPayload({ ...payload, notes: e.target.value })} /></div>
          </div>
        )}
        {tab === 'poc' && (
          <div className="space-y-3">
            <Button variant="secondary" onClick={addPoc}><Plus className="w-4 h-4 mr-2" />Add POC</Button>
            {(payload.pocs || []).map((p: any, idx: number) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-gray-50 p-3 rounded">
                <Input label="Name" value={p.name} onChange={(e) => setPayload((pl: any) => { const arr=[...(pl.pocs||[])]; arr[idx] = { ...arr[idx], name: e.target.value }; return { ...pl, pocs: arr }; })} />
                <Input label="Email" value={p.email} onChange={(e) => setPayload((pl: any) => { const arr=[...(pl.pocs||[])]; arr[idx] = { ...arr[idx], email: e.target.value }; return { ...pl, pocs: arr }; })} />
                <Input label="Phone" value={p.phone} onChange={(e) => setPayload((pl: any) => { const arr=[...(pl.pocs||[])]; arr[idx] = { ...arr[idx], phone: e.target.value }; return { ...pl, pocs: arr }; })} />
                <Input label="Designation" value={p.designation || ''} onChange={(e) => setPayload((pl: any) => { const arr=[...(pl.pocs||[])]; arr[idx] = { ...arr[idx], designation: e.target.value }; return { ...pl, pocs: arr }; })} />
              </div>
            ))}
          </div>
        )}
        {tab === 'docs' && (
          <div className="space-y-4">
            <div>
              <div className="text-sm font-medium">Contract Document</div>
              <Input type="text" placeholder="File path or URL" onChange={(e) => setPayload((p:any)=> ({...p, documents:[{doc_type:'CONTRACT', file_url: e.target.value}] }))} />
            </div>
            <div>
              <div className="text-sm font-medium">Registration Certificate</div>
              <Input type="text" placeholder="File path or URL" onChange={(e) => setPayload((p:any)=> ({...p, documents:[...(p.documents||[]), {doc_type:'REGISTRATION', file_url: e.target.value}] }))} />
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

const ViewCustomerModal: React.FC<{ customer: any, onClose: () => void, onUpdated: () => void }> = ({ customer, onClose, onUpdated }) => {
  const [tab, setTab] = useState('info');
  const [data, setData] = useState<any>(customer ?? {});
  useEffect(()=> setData(customer), [customer]);
  if (!customer) return null;

  const save = async () => {
    await customerService.update(customer.customer_id, data);
    onUpdated();
    onClose();
  };

  const editable = (customer as any).__edit;
  return (
    <Modal isOpen={!!customer} onClose={onClose} title="Customer Details" footer={
      <div className="flex justify-between w-full">
        <div className="space-x-2">
          {data?.status !== 'ACTIVE' && <Button onClick={()=> setData((d:any)=> ({...d, status:'ACTIVE'}))}>Activate</Button>}
          {data?.status === 'ACTIVE' && <Button variant="secondary" onClick={()=> setData((d:any)=> ({...d, status:'BLOCKED'}))}>Block</Button>}
        </div>
        <div className="space-x-2">
          <Button variant="ghost" onClick={onClose}>Close</Button>
          {editable && <Button onClick={save}>Save</Button>}
        </div>
      </div>
    }>
      <Tabs tabs={[{id:'info',label:'Info'},{id:'poc',label:'POCs'},{id:'docs',label:'Documents'}]} activeId={tab} onChange={setTab} />
      <div className="pt-4 space-y-4">
        {tab==='info' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Customer Name" value={data?.name ?? ''} disabled={!editable} onChange={(e)=> setData({...data, name: e.target.value})} />
            <Input label="Customer Type" value={data?.type ?? ''} disabled={!editable} onChange={(e)=> setData({...data, type: e.target.value})} />
            <Select label="Status" value={data?.status ?? 'ACTIVE'} disabled={!editable} onChange={(e)=> setData({...data, status: e.target.value})} options={[{label:'Active',value:'ACTIVE'},{label:'Prospect',value:'PROSPECT'},{label:'Blocked',value:'BLOCKED'}]} />
            <Input label="Industry" value={data?.industry ?? ''} disabled={!editable} onChange={(e)=> setData({...data, industry: e.target.value})} />
            <Input label="Rating (0-5)" type="number" value={data?.rating ?? 0} disabled={!editable} onChange={(e)=> setData({...data, rating: Number(e.target.value)})} />
            <Input label="Credit Score" type="number" value={data?.credit_score ?? 0} disabled={!editable} onChange={(e)=> setData({...data, credit_score: Number(e.target.value)})} />
            <Input label="Credit Limit" type="number" value={data?.credit_limit ?? 0} disabled={!editable} onChange={(e)=> setData({...data, credit_limit: Number(e.target.value)})} />
            <Select label="Payment Terms" value={data?.payment_terms ?? ''} disabled={!editable} onChange={(e)=> setData({...data, payment_terms: e.target.value})} options={[{label:'NET30',value:'NET30'},{label:'NET45',value:'NET45'},{label:'NET60',value:'NET60'}]} />
            <Select label="Payment Method" value={data?.payment_method ?? ''} disabled={!editable} onChange={(e)=> setData({...data, payment_method: e.target.value})} options={[{label:'Bank Transfer',value:'BANK_TRANSFER'},{label:'Card',value:'CARD'},{label:'Cash',value:'CASH'}]} />

            <Input label="Email" value={data?.email ?? ''} disabled={!editable} onChange={(e)=> setData({...data, email: e.target.value})} />
            <Input label="Phone" value={data?.phone ?? ''} disabled={!editable} onChange={(e)=> setData({...data, phone: e.target.value})} />
            <Input label="Website" value={data?.website ?? ''} disabled={!editable} onChange={(e)=> setData({...data, website: e.target.value})} />
            <Input label="Primary Contact" value={data?.primary_contact ?? ''} disabled={!editable} onChange={(e)=> setData({...data, primary_contact: e.target.value})} />
            <div className="md:col-span-2"><Input label="Address" value={data?.address ?? ''} disabled={!editable} onChange={(e)=> setData({...data, address: e.target.value})} /></div>
            <Input label="City" value={data?.city ?? ''} disabled={!editable} onChange={(e)=> setData({...data, city: e.target.value})} />
            <Input label="State" value={data?.state ?? ''} disabled={!editable} onChange={(e)=> setData({...data, state: e.target.value})} />
            <Input label="Pincode" value={data?.pincode ?? ''} disabled={!editable} onChange={(e)=> setData({...data, pincode: e.target.value})} />
            <Input label="Country" value={data?.country ?? ''} disabled={!editable} onChange={(e)=> setData({...data, country: e.target.value})} />

            <Input label="GST Number" value={data?.gst_number ?? ''} disabled={!editable} onChange={(e)=> setData({...data, gst_number: e.target.value})} />
            <Input label="PAN Number" value={data?.pan_number ?? ''} disabled={!editable} onChange={(e)=> setData({...data, pan_number: e.target.value})} />
            <div className="md:col-span-2"><Input label="Registration Number" value={data?.registration_number ?? ''} disabled={!editable} onChange={(e)=> setData({...data, registration_number: e.target.value})} /></div>
            <Input label="Bank Name" value={data?.bank_name ?? ''} disabled={!editable} onChange={(e)=> setData({...data, bank_name: e.target.value})} />
            <Input label="Account Number" value={data?.account_number ?? ''} disabled={!editable} onChange={(e)=> setData({...data, account_number: e.target.value})} />
            <div className="md:col-span-2"><Input label="IFSC Code" value={data?.ifsc_code ?? ''} disabled={!editable} onChange={(e)=> setData({...data, ifsc_code: e.target.value})} /></div>
            <Input label="Acquisition Source" value={data?.acquisition_source ?? ''} disabled={!editable} onChange={(e)=> setData({...data, acquisition_source: e.target.value})} />
            <Input label="Assigned Sales Rep" value={data?.assigned_sales_rep ?? ''} disabled={!editable} onChange={(e)=> setData({...data, assigned_sales_rep: e.target.value})} />
            <div className="md:col-span-2"><Input label="Notes" value={data?.notes ?? ''} disabled={!editable} onChange={(e)=> setData({...data, notes: e.target.value})} /></div>
          </div>
        )}
        {tab==='poc' && (
          <div className="space-y-2">
            {(data?.pocs||[]).map((p:any)=> (
              <div key={p.id} className="p-3 bg-gray-50 rounded flex justify-between">
                <div>
                  <div className="font-medium">{p.name}</div>
                  <div className="text-xs text-gray-500">{p.email} • {p.phone}</div>
                </div>
                <div className="text-xs text-gray-500">{p.designation||'-'}</div>
              </div>
            ))}
            {(data?.pocs||[]).length===0 && <div className="text-gray-500 text-sm">No points of contact added yet.</div>}
          </div>
        )}
        {tab==='docs' && (
          <div className="space-y-2">
            {(data?.documents||[]).map((d:any)=> (
              <div key={d.id} className="p-3 bg-gray-50 rounded">
                <div className="font-medium">{d.doc_type}</div>
                <div className="text-xs text-gray-500">{d.file_name || d.file_url || '—'}</div>
              </div>
            ))}
            {(data?.documents||[]).length===0 && <div className="text-gray-500 text-sm">No documents uploaded.</div>}
          </div>
        )}
      </div>
    </Modal>
  );
};

export default CustomerManagement;


