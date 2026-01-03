import React, { useEffect, useRef, useState } from 'react';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Modal from '../ui/Modal';
import { Eye, Filter as FilterIcon, ChevronDown, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import CreateRFQModal from './CreateRFQModal';
import Input from '../ui/Input';

interface RFQ {
  rfq_id: string;
  rfq_number: string;
  title: string;
  status: string;
  supplier_invited: number;
  response_count: number;
  deadline: string;
}

interface RFQDetail {
  rfq_id: string;
  rfq_number: string;
  title: string;
  status: string;
  rfq_date: string;
  invitedSuppliers: Array<{
    supplier: {
      supplier_id: string;
      supplier_name: string;
      email?: string;
      pocs?: Array<{ name: string; email: string }>;

    };
  }>;
  responses: Array<{
    id: string;
    supplier: {
      supplier_id: string;
      supplier_name: string;
      email?: string;
      pocs?: Array<{ name: string; email: string }>;

    };
    response: {
      total_quote: number;
      delivery_timeline: string;
      payment_terms: string;
      valid_until: string;
      items?: Array<{
        item_name: string;
        quantity: number;
        unit_price: number;
        total: number;
      }>;

    };
    respondedAt: string;
  }>;
  rfq_submission_deadline: string;
}

const statusBadge = (status: string) => {
  switch (status) {
    case 'SENT':
      return <Badge variant="primary">Sent</Badge>;
    case 'RESPONSES_RECEIVED':
      return <Badge variant="warning">Responses Received</Badge>;
    case 'DRAFT':
      return <Badge variant="neutral">Draft</Badge>;
    case 'EVALUATED':
      return <Badge variant="secondary">Evaluated</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
};

const RFQTable: React.FC = () => {
  const [rfqs, setRfqs] = useState<RFQ[]>([]);
  const [allRfqs, setAllRfqs] = useState<RFQ[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [showResponsesModal, setShowResponsesModal] = useState(false);
  const [selectedRFQ, setSelectedRFQ] = useState<RFQDetail | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // View Details action
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [detailsResponse, setDetailsResponse] = useState<any>(null);

  // Convert to PO action
  const [poLoading, setPoLoading] = useState(false);
  const [convertedPOs, setConvertedPOs] = useState<{[rfqId: string]: string[]}>({});
  // Excel-like filters and sorting
  type ColumnFilter = { selectedValues: string[] };
  const [columnFilters, setColumnFilters] = useState<Record<string, ColumnFilter>>({});
  const [openFilterFor, setOpenFilterFor] = useState<string | null>(null);
  const [listSearch, setListSearch] = useState<string>('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const [sortBy, setSortBy] = useState<string>('deadline');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');


  // Pagination state
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Improved effect to track converted POs by RFQ ID
  useEffect(() => {
    if (showResponsesModal && selectedRFQ?.rfq_id) {
      const fetchRFQWithPOs = async () => {
        try {
          const res = await api.get(`/rfq/${selectedRFQ.rfq_id}`);
          if (res.data.success) {
            // Get all supplier IDs that have POs for this RFQ
            const supplierIdsWithPOs = res.data.data.purchaseOrders?.map(po => po.supplier_id) || [];
            
            // Update the convertedPOs state with this RFQ's converted POs
            setConvertedPOs(prev => ({
              ...prev,
              [selectedRFQ.rfq_id]: supplierIdsWithPOs
            }));
          }
        } catch (error) {
          console.error("Failed to fetch PO data:", error);
        }
      };
      
      fetchRFQWithPOs();
    }
  }, [showResponsesModal, selectedRFQ]);

  useEffect(() => {
    loadRFQs();
    // eslint-disable-next-line
  }, []);

  const loadRFQs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/rfq');
      if (res.data.success) {
        // Patch: For each RFQ, count unique suppliers in responses for response_count
        const data = res.data.data.map((rfq: any) => {
          // If responses exist, count unique supplier_ids
          if (rfq.responses && Array.isArray(rfq.responses)) {
            const uniqueSuppliers = new Set(rfq.responses.map((r: any) => r.supplier?.supplier_id).filter(Boolean));
            return {
              ...rfq,
              response_count: uniqueSuppliers.size
            };
          }
          return rfq;
        });
        setAllRfqs(data);
        setRfqs(applySort(applyExcelFilters(data, columnFilters), sortBy, sortOrder));
      } else {
        toast.error('Failed to load RFQs');
      }
    } catch (e: any) {
      toast.error(e?.message || 'Failed to load RFQs');
    } finally {
      setLoading(false);
    }
  };

  // Filtering/sorting helpers
  const getColumnValue = (r: RFQ, key: string): string | number | null | undefined => {
    switch (key) {
      case 'rfq_number':
        return r.rfq_number;
      case 'title':
        return r.title;
      case 'status':
        return r.status;
      case 'supplier_invited':
        return r.supplier_invited;
      case 'response_count':
        return r.response_count;
      case 'deadline':
        return r.deadline ? new Date(r.deadline).toISOString().substring(0,10) : '';
      default:
        return undefined;
    }
  };

  const applyExcelFilters = (data: RFQ[], filters: Record<string, ColumnFilter>): RFQ[] => {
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

  const applySort = (data: RFQ[], key: string, order: 'asc' | 'desc'): RFQ[] => {
    const sorted = [...data].sort((a, b) => {
      const va = getColumnValue(a, key);
      const vb = getColumnValue(b, key);
      const na = typeof va === 'number' ? va : Number(va);
      const nb = typeof vb === 'number' ? vb : Number(vb);
      const bothNumbers = !isNaN(na) && !isNaN(nb);
      if (bothNumbers) return (na as number) - (nb as number);
      const sa = va === null || va === undefined ? '' : String(va);
      const sb = vb === null || vb === undefined ? '' : String(vb);
      return sa.localeCompare(sb, undefined, { numeric: true, sensitivity: 'base' });
    });
    return order === 'asc' ? sorted : sorted.reverse();
  };

  useEffect(() => {
    const filtered = applyExcelFilters(allRfqs, columnFilters);
    const sorted = applySort(filtered, sortBy, sortOrder);
    setRfqs(sorted);
    setPage(1);
  }, [allRfqs, columnFilters, sortBy, sortOrder]);

  // Dropdown outside-close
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
    for (const r of allRfqs) {
      const v = getColumnValue(r, key);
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

  const handleViewResponses = async (rfq_id: string) => {
    setModalLoading(true);
    setShowResponsesModal(true);
    setSelectedRFQ(null);
    try {
      const res = await api.get(`/rfq/${rfq_id}`);
      if (res.data.success) {
        setSelectedRFQ(res.data.data);
      } else {
        toast.error('Failed to load RFQ details');
      }
    } catch (e: any) {
      toast.error(e?.message || 'Failed to load RFQ details');
    } finally {
      setModalLoading(false);
    }
  };

  // View Details action
  const handleViewDetails = (response: any) => {
    setDetailsResponse(response);
    setShowDetailsModal(true);
  };

  // Convert to PO action
  const handleConvertToPO = async (response: any) => {
    if (!selectedRFQ) return;
    
    setPoLoading(true);
    try {
      const res = await api.post(`/rfq/${selectedRFQ.rfq_id}/convert-to-po`, {
        supplier_id: response.supplier.supplier_id
      });
      
      // Always treat as success if the server responds with a 200 status
      toast.success(res.data.message || 'PO created successfully');
      
      // Update converted POs state to include this supplier
      setConvertedPOs(prev => ({
        ...prev,
        [selectedRFQ.rfq_id]: [
          ...(prev[selectedRFQ.rfq_id] || []),
          response.supplier.supplier_id
        ]
      }));
    } catch (error: any) {
      console.error("PO Creation Error:", error);
      
      // Try to extract a meaningful error message
      const errorMessage = 
        error.response?.data?.message || 
        error.response?.data?.error || 
        error.message ||
        'Failed to create PO. Please try again.';
      
      toast.error(errorMessage);
    } finally {
      setPoLoading(false);
    }
  };

  // Pagination logic
  const totalPages = Math.ceil(rfqs.length / pageSize) || 1;
  const paginatedRfqs = rfqs.slice((page - 1) * pageSize, page * pageSize);

  // Reset to page 1 when rfqs change
  useEffect(() => {
    setPage(1);
  }, [rfqs.length]);

  return (
    <div className="space-y-6 w-full max-w-full text-black">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">RFQ Management</h1>
          <p className="text-gray-600 text-base sm:text-sm">Manage your RFQs and track supplier responses</p>
        </div>
        <div>
          <Button className="w-full sm:w-auto" onClick={() => setShowCreateModal(true)}>
            + Create New RFQ
          </Button>
        </div>
      </div>

      <div className="bg-white shadow-sm rounded-lg overflow-x-auto w-full">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading RFQs...</p>
          </div>
        ) : (
          <div className="min-w-[900px] sm:min-w-0 w-full">
            <table className="w-full text-xs sm:text-sm text-black">
              <thead className="bg-gray-50">
                <tr>
                  {[
                    { label: 'RFQ NUMBER', key: 'rfq_number' },
                    { label: 'TITLE', key: 'title' },
                    { label: 'STATUS', key: 'status' },
                    { label: 'SUPPLIERS INVITED', key: 'supplier_invited' },
                    { label: 'RESPONSES', key: 'response_count' },
                    { label: 'DEADLINE', key: 'deadline' },
                  ].map(col => (
                    <th key={col.key} className="px-6 py-3 text-left relative">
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
                  <th className="px-6 py-3">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 text-black">
                {paginatedRfqs.map((rfq) => (
                  <tr key={rfq.rfq_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-semibold">{rfq.rfq_number}</td>
                    <td className="px-6 py-4">{rfq.title}</td>
                    <td className="px-6 py-4">{statusBadge(rfq.status)}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center justify-center px-2 py-1 rounded bg-primary-100 text-primary-700 font-bold">{rfq.supplier_invited}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center justify-center px-2 py-1 rounded bg-warning-100 text-warning-700 font-bold">
                        {rfq.response_count}
                      </span>
                    </td>
                    <td className="px-6 py-4">{rfq.deadline ? new Date(rfq.deadline).toLocaleDateString() : '-'}</td>
                    <td className="px-6 py-4">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-1"
                        onClick={() => handleViewResponses(rfq.rfq_id)}
                      >
                        <Eye className="h-4 w-4" />
                        View Responses
                      </Button>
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
            {rfqs.length === 0 && !loading && (
              <div className="text-center py-8">
                <p className="text-gray-500">No RFQs found</p>
                <Button className="mt-2">Create your first RFQ</Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* RFQ Responses Modal */}
      <Modal
        isOpen={showResponsesModal}
        onClose={() => {
          setShowResponsesModal(false);
          setSelectedRFQ(null);
        }}
        title={
          selectedRFQ
            ? `RFQ Responses - ${selectedRFQ.title}`
            : 'RFQ Responses'
        }
        size="xl"
      >
        {modalLoading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading responses...</p>
          </div>
        ) : selectedRFQ ? (
          <>
            {/* Show PO sent message if RFQ is CLOSED */}
            {selectedRFQ.status === 'CLOSED' && (
              <div className="bg-green-50 text-green-700 rounded p-4 mb-4 text-center font-semibold">
                PO has been sent to the selected supplier(s) for this RFQ.
              </div>
            )}
            {(selectedRFQ.status === 'DRAFT' || selectedRFQ.status === 'SENT') && (
              <div className="bg-blue-50 text-blue-700 rounded p-6 flex items-center justify-center">
                <span className="flex items-center gap-2">
                  <Eye className="h-5 w-5" />
                  No responses received yet for this RFQ.
                </span>
              </div>
            )}
            {(selectedRFQ.status === 'RESPONSES_RECEIVED' || selectedRFQ.status === 'EVALUATED') && (
              <>
                {selectedRFQ.responses.length === 0 ? (
                  <div className="bg-blue-50 text-blue-700 rounded p-6 flex items-center justify-center">
                    <span className="flex items-center gap-2">
                      <Eye className="h-5 w-5" />
                      No responses received yet for this RFQ.
                    </span>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    {/* Group responses by supplier_id */}
                    {Object.entries(
                      selectedRFQ.responses.reduce((acc, resp) => {
                        const sid = resp.supplier?.supplier_id || 'unknown';
                        if (!acc[sid]) acc[sid] = [];
                        acc[sid].push(resp);
                        return acc;
                      }, {})
                    ).map(([supplier_id, supplierResponses]) => {
                      const resp0 = supplierResponses[0];
                      return (
                        <div key={supplier_id} className="mb-8 border-b pb-4">
                          <div className="font-semibold text-lg mb-2">
                            {resp0.supplier?.supplier_name}
                            <span className="ml-2 text-xs text-gray-500">{resp0.supplier?.email}</span>
                          </div>
                          <table className="w-full text-sm text-black mb-2">
                            <thead className="bg-gray-50">
                              <tr>
                                <th className="px-4 py-2">SUPPLIER POC</th>
                                <th className="px-4 py-2">TOTAL QUOTE</th>
                                <th className="px-4 py-2">RFQ ISSUE DATE</th>
                                <th className="px-4 py-2">EXPECTED DELIVERY DATE</th>
                                <th className="px-4 py-2">ACTIONS</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr>
                                <td className="px-4 py-2">
                                  {resp0.supplier.pocs && resp0.supplier.pocs.length > 0
                                    ? (
                                      <div>
                                        {resp0.supplier.pocs[0].name}
                                        <div className="text-xs text-gray-500">{resp0.supplier.pocs[0].email}</div>
                                      </div>
                                    )
                                    : <span className="text-gray-400">-</span>
                                  }
                                </td>
                                <td className="px-4 py-2 font-bold text-green-700">
                                  {/* Calculate total quote using correct calc_type for each item */}
                                  {(() => {
                                    const allItems = supplierResponses.flatMap(r => r.response?.items || [r.response]);
                                    if (allItems.length > 0) {
                                      const sum = allItems.reduce((acc, item) => {
                                        const gst = Number(item.gst_percent) || 0;
                                        let itemTotal = 0;
                                        
                                        if (item.calc_type === 'rate') {
                                          const rate = Number(item.rate) || 0;
                                          const qty = Number(item.quantity) || 0;
                                          itemTotal = rate * qty + (rate * qty * gst / 100);
                                        } else if (item.calc_type === 'mrp') {
                                          const mrp = Number(item.mrp) || 0;
                                          itemTotal = mrp + (mrp * gst / 100);
                                        } else {
                                          // Fallback to old calculation
                                          itemTotal = Number(item.total) || (Number(item.rate) * Number(item.quantity)) || 0;
                                        }
                                        
                                        return acc + itemTotal;
                                      }, 0);
                                      return `₹${sum.toLocaleString()}`;
                                    }
                                    return '-';
                                  })()}
                                </td>
                                <td className="px-4 py-2">
                                  {selectedRFQ.rfq_date ? new Date(selectedRFQ.rfq_date).toLocaleDateString() : '-'}
                                </td>
                                <td className="px-4 py-2">
                                  {(() => {
                                    // Calculate expected delivery date based on supplier's estimated delivery days
                                    const allItems = supplierResponses.flatMap(r => r.response?.items || [r.response]);
                                    const itemWithDeliveryDays = allItems.find(item => item.estimated_delivery_days);
                                    
                                    if (itemWithDeliveryDays && resp0.respondedAt) {
                                      const submissionDate = new Date(resp0.respondedAt);
                                      submissionDate.setDate(submissionDate.getDate() + Number(itemWithDeliveryDays.estimated_delivery_days));
                                      return submissionDate.toLocaleDateString();
                                    }
                                    return '-';
                                  })()}
                                </td>
                                <td className="px-4 py-2 flex flex-col gap-2">
                                  {/* If RFQ is CLOSED, show only View Details button */}
                                  {selectedRFQ.status === 'CLOSED' ? (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleViewDetails({ ...resp0, allResponses: supplierResponses })}
                                    >
                                      View Details
                                    </Button>
                                  ) : (
                                    <>
                                      {(convertedPOs[selectedRFQ?.rfq_id] || []).includes(supplier_id) ? (
                                        <Button variant="success" size="sm" disabled>
                                          ✓ Converted to PO
                                        </Button>
                                      ) : (
                                        <Button
                                          variant="success"
                                          size="sm"
                                          className="mb-1"
                                          onClick={() => handleConvertToPO(resp0)}
                                          loading={poLoading}
                                          disabled={poLoading}
                                        >
                                          ✓ Convert to PO
                                        </Button>
                                      )}
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleViewDetails({ ...resp0, allResponses: supplierResponses })}
                                      >
                                        View Details
                                      </Button>
                                    </>
                                  )}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          <div className="p-8 text-center text-gray-500">No RFQ selected.</div>
        )}
      </Modal>

      {/* RFQ Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="RFQ Itemized Details"
        size="lg"
      >
        {detailsResponse ? (
          <div>
            <div className="mb-2 text-black">
              <b>Supplier:</b> {detailsResponse.supplier?.supplier_name}
            </div>
            <div className="mb-2 text-black">
              <b>Contact:</b> {detailsResponse.supplier?.email}
            </div>
            <div className="mb-2 text-black">
              <b>POC:</b> {detailsResponse.supplier?.pocs && detailsResponse.supplier.pocs.length > 0
                ? `${detailsResponse.supplier.pocs[0].name} (${detailsResponse.supplier.pocs[0].email})`
                : '-'}
            </div>
            <div className="mb-2 text-black">
              <b>Submitted At:</b> {detailsResponse.respondedAt ? new Date(detailsResponse.respondedAt).toLocaleString() : '-'}
            </div>
            <div className="mb-4 text-black">
              <b>Supplier Note:</b> {detailsResponse.response?.supplier_note || detailsResponse.response?.note || '-'}
            </div>
            <table className="w-full mb-4 border text-black">
              <thead>
                <tr>
                  <th className="px-2 py-1 border text-black">Item Name</th>
                  <th className="px-2 py-1 border text-black">Quantity</th>
                  <th className="px-2 py-1 border text-black">Calculation Type</th>
                  <th className="px-2 py-1 border text-black">Rate / MRP</th>
                  <th className="px-2 py-1 border text-black">GST (%)</th>
                  <th className="px-2 py-1 border text-black">Total</th>
                  <th className="px-2 py-1 border text-black">Supplier Note</th>
                </tr>
              </thead>
              <tbody>
                {(detailsResponse.allResponses
                  ? detailsResponse.allResponses.flatMap((r: any) => r.response?.items || [r.response])
                  : detailsResponse.response?.items || [detailsResponse.response]
                ).map((item: any, idx: number) => {
                  // Calculate total based on calc_type
                  const gst = Number(item.gst_percent) || 0;
                  let total = '';
                  let calcTypeDisplay = '';
                  let valueDisplay = '';
                  
                  if (item.calc_type === 'rate') {
                    const rate = Number(item.rate) || 0;
                    const qty = Number(item.quantity) || 0;
                    total = (rate * qty + (rate * qty * gst / 100)).toFixed(2);
                    calcTypeDisplay = 'Rate per Quantity';
                    valueDisplay = rate ? `₹${rate}` : '-';
                  } else if (item.calc_type === 'mrp') {
                    const mrp = Number(item.mrp) || 0;
                    total = (mrp + (mrp * gst / 100)).toFixed(2);
                    calcTypeDisplay = 'MRP';
                    valueDisplay = mrp ? `₹${mrp}` : '-';
                  } else {
                    // Fallback for old data
                    total = item.total !== undefined && item.total !== null
                      ? Number(item.total).toFixed(2)
                      : (item.rate && item.quantity
                        ? (Number(item.rate) * Number(item.quantity)).toFixed(2)
                        : '-');
                    calcTypeDisplay = 'Legacy';
                    valueDisplay = item.rate ? `₹${item.rate}` : '-';
                  }
                  
                  return (
                    <tr key={idx}>
                      <td className="border px-2 py-1 text-black">{item.item_name || item.raw_material_name || '-'}</td>
                      <td className="border px-2 py-1 text-black">{item.quantity !== undefined && item.quantity !== null ? item.quantity : '-'}</td>
                      <td className="border px-2 py-1 text-black font-semibold">{calcTypeDisplay}</td>
                      <td className="border px-2 py-1 text-black">{valueDisplay}</td>
                      <td className="border px-2 py-1 text-black">{item.gst_percent !== undefined && item.gst_percent !== null ? `${item.gst_percent}%` : '-'}</td>
                      <td className="border px-2 py-1 text-black">
                        {total !== '-' ? `₹${total}` : '-'}
                      </td>
                      <td className="border px-2 py-1 text-black">{item.supplier_note !== undefined && item.supplier_note !== null ? item.supplier_note : '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className='text-black'>
              <b>Total Quote:</b> {(() => {
                const items = detailsResponse.allResponses
                  ? detailsResponse.allResponses.flatMap((r: any) => r.response?.items || [r.response])
                  : detailsResponse.response?.items || [detailsResponse.response];
                // Sum using the same calculation as above
                const sum = items.reduce((acc: number, i: any) => {
                  const gst = Number(i.gst_percent) || 0;
                  if (i.calc_type === 'rate') {
                    const rate = Number(i.rate) || 0;
                    const qty = Number(i.quantity) || 0;
                    return acc + (rate * qty + (rate * qty * gst / 100));
                  } else if (i.calc_type === 'mrp') {
                    const mrp = Number(i.mrp) || 0;
                    return acc + (mrp + (mrp * gst / 100));
                  } else if (i.total !== undefined && i.total !== null) {
                    return acc + Number(i.total);
                  } else if (i.rate && i.quantity) {
                    return acc + (Number(i.rate) * Number(i.quantity));
                  }
                  return acc;
                }, 0);
                return `₹${sum.toFixed(2)}`;
              })()}
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-gray-500">No details available.</div>
        )}
      </Modal>

      {/* Create RFQ Modal */}
      <CreateRFQModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={loadRFQs}
      />
    </div>
  );
};

export default RFQTable;



