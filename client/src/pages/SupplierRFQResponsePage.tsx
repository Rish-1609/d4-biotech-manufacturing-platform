import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import toast from 'react-hot-toast';
import api from '../services/api'; // Use configured api service
import Modal from '../components/ui/Modal';

const SupplierRFQResponsePage: React.FC = () => {
  const { rfq_id } = useParams();
  const [searchParams] = useSearchParams();
  const supplier_id = searchParams.get('supplier_id');
  const [rfq, setRFQ] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [responseRecorded, setResponseRecorded] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showConfirm, setShowConfirm] = useState(false);
  const [supplier, setSupplier] = useState<any>(null);
  const [calcTypes, setCalcTypes] = useState<string[]>([]);
  const [supplierResponses, setSupplierResponses] = useState<any[]>([]);

  useEffect(() => {
    if (rfq_id && supplier_id) {
      // Fetch supplier details using supplier_id from the link
      api.get(`/suppliers/${supplier_id}`)
        .then(res => {
          setSupplier(res.data.data);
        })
        .catch(() => {
          setSupplier(null);
        });

      api.get(`/rfq/supplier-rfq/${rfq_id}?supplier_id=${supplier_id}`).then(res => {
        if (res.data.success) {
          setRFQ(res.data.data);

          if (res.data.data.status === 'CLOSED') {
            setResponseRecorded(true);
          }

          // Try to fetch supplier responses from /api/rfq/:rfq_id only if token is available
          const token = localStorage.getItem('token');
          const fetchResponses = () => {
            api.get(`/rfq/${rfq_id}`, token ? { headers: { Authorization: `Bearer ${token}` } } : {})
              .then(respRes => {
                const responses = respRes.data?.data?.responses || [];
                const filtered = responses.filter((r: any) => r.supplier?.supplier_id === supplier_id);
                setSupplierResponses(filtered); // <-- Track supplierResponses in state
                if (filtered.length > 0) {
                  // Show locked/filled values
                  const filledItems = filtered.map((r: any) => r.response?.items || [r.response]).flat();
                  setItems(filledItems.map((item: any) => ({
                    raw_material_id: item.raw_material_id,
                    raw_material_name: item.raw_material_name,
                    quantity: item.quantity,
                    rate: item.rate,
                    mrp: item.mrp,
                    gst_percent: item.gst_percent,
                    supplier_note: item.supplier_note,
                    estimated_delivery_days: item.estimated_delivery_days || ''
                  })));
                  setNote(filtered[0].response?.note || '');
                  setResponseRecorded(true);
                  setCalcTypes(filledItems.map((item: any) => item.calc_type || 'rate'));
                } else {
                  // Editable form
                  setItems(res.data.data.details.map((item: any) => ({
                    raw_material_id: item.raw_material_id,
                    raw_material_name: item.raw_material_name,
                    quantity: item.quantity,
                    rate: item.price || '',
                    mrp: '',
                    gst_percent: '',
                    supplier_note: item.buyer_note || '',
                    estimated_delivery_days: item.estimated_delivery_days || ''
                  })));
                  setResponseRecorded(false);
                  setCalcTypes(res.data.data.details.map(() => 'rate'));
                }
              })
              .catch(() => {
                setSupplierResponses([]); // <-- Reset on error
                // If 401, fallback to editable form
                setItems(res.data.data.details.map((item: any) => ({
                  raw_material_id: item.raw_material_id,
                  raw_material_name: item.raw_material_name,
                  quantity: item.quantity,
                  rate: item.price || '',
                  mrp: '',
                  gst_percent: '',
                  supplier_note: item.buyer_note || ''
                })));
                setResponseRecorded(false);
                setCalcTypes(res.data.data.details.map(() => 'rate'));
              });
          };

          fetchResponses();
        }
      });
    }
  }, [rfq_id, supplier_id]);

  const handleItemChange = (idx: number, field: string, value: any) => {
    setItems(items.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };

  const handleCalcTypeChange = (idx: number, value: string) => {
    setCalcTypes(calcTypes.map((t, i) => i === idx ? value : t));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowConfirm(true);
  };

  const handleConfirmSubmit = async () => {
    setLoading(true);
    try {
      const itemsWithCalcType = items.map((item, idx) => ({
        ...item,
        calc_type: calcTypes[idx] || 'rate'
      }));
      await api.post(`/rfq/supplier-rfq/${rfq_id}/response`, {
        supplier_id,
        items: itemsWithCalcType,
        note,
        calcTypes
      });
      toast.success('RFQ response submitted!');
      setResponseRecorded(true);
      setShowConfirm(false);
    } catch (e: any) {
      toast.error(e?.message || 'Failed to submit response');
      setShowConfirm(false);
    } finally {
      setLoading(false);
    }
  };

  if (!rfq) return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="flex-1 p-4 md:p-8 overflow-auto">
        <div className="text-center text-gray-600">Loading RFQ details...</div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="flex-1 p-4 md:p-8 overflow-auto">
        <div className="max-w-6xl mx-auto">
          {/* Show supplier info from supplier_id in the link */}
          {supplier && (
            <div className="mb-4 bg-blue-50 p-4 rounded border border-blue-200">
              <div className="text-lg font-bold text-blue-700">Supplier: {supplier.supplier_name}</div>
              <div className="text-sm text-blue-600">Email: {supplier.email}</div>
              <div className="text-sm text-blue-600">Contact: {supplier.contact_person} {supplier.phone ? `(${supplier.phone})` : ''}</div>
            </div>
          )}
          {/* Show RFQ closed message if status is CLOSED */}
          {rfq?.status === 'CLOSED' && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded text-red-700 text-center font-semibold text-lg">
              This RFQ is no longer accepting responses as a purchase order has already been issued.
            </div>
          )}
          <div className="md:hidden mb-4">
            <button 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-md bg-gray-200"
            >
              {sidebarOpen ? '◄' : '►'}
            </button>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden text-black">
            <div className="p-6 border-b border-gray-200">
              <h1 className="text-2xl font-bold text-gray-800">RFQ Response</h1>
              <p className="text-gray-600">{rfq.title}</p>
            </div>
            
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50">
              <div>
                <h3 className="font-medium text-gray-700">RFQ Number</h3>
                <p className="text-gray-900">{rfq.rfq_number}</p>
              </div>
              <div>
                <h3 className="font-medium text-gray-700">Submission Deadline</h3>
                <p className="text-gray-900">{new Date(rfq.rfq_submission_deadline).toLocaleString()}</p>
              </div>
              <div>
                <h3 className="font-medium text-gray-700">Delivery Address</h3>
                <p className="text-gray-900">{rfq.delivery_address}</p>
              </div>
              <div>
                <h3 className="font-medium text-gray-700">Contact</h3>
                <p className="text-gray-900">{rfq.rfq_contact_name} ({rfq.rfq_contact_no})</p>
              </div>
              <div className="md:col-span-2">
                <h3 className="font-medium text-gray-700">Remark</h3>
                <p className="text-gray-900">{rfq.rfq_remark}</p>
              </div>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6">
              <div className="overflow-x-auto">
                <table className="w-full mb-6 border-collapse">
                  <thead>
                    <tr className="bg-gray-100 text-left">
                      <th className="p-3 font-medium text-gray-700 border-b">Item</th>
                      <th className="p-3 font-medium text-gray-700 border-b">Quantity</th>
                      <th className="p-3 font-medium text-gray-700 border-b">Rate per Quantity / MRP</th>
                      <th className="p-3 font-medium text-gray-700 border-b">GST (%)</th>
                      <th className="p-3 font-medium text-gray-700 border-b">Estimated Delivery (Days)</th>
                      <th className="p-3 font-medium text-gray-700 border-b">Total</th>
                      <th className="p-3 font-medium text-gray-700 border-b">Supplier Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, idx) => {
                      const calcType = calcTypes[idx] || 'rate';
                      // Calculate total
                      let total = 0;
                      const gst = Number(item.gst_percent) || 0;
                      if (calcType === 'rate') {
                        const rate = Number(item.rate) || 0;
                        const qty = Number(item.quantity) || 0;
                        total = rate * qty + (rate * qty * gst / 100);
                      } else {
                        const mrp = Number(item.mrp) || 0;
                        total = mrp + (mrp * gst / 100);
                      }
                      return (
                        <tr key={item.raw_material_id} className="border-b hover:bg-gray-50">
                          <td className="p-3 text-gray-800">{item.raw_material_name}</td>
                          <td className="p-3 text-gray-800">{item.quantity}</td>
                          <td className="p-3">
                            <select
                              value={calcType}
                              onChange={e => handleCalcTypeChange(idx, e.target.value)}
                              disabled={responseRecorded || rfq.status === 'CLOSED'}
                              className="border rounded px-2 py-1 mr-2"
                            >
                              <option value="rate">Rate per Quantity</option>
                              <option value="mrp">MRP</option>
                            </select>
                            {calcType === 'rate' ? (
                              <Input
                                value={item.rate}
                                onChange={e => handleItemChange(idx, 'rate', e.target.value)}
                                type="number"
                                min="0"
                                className="w-full max-w-[100px] inline-block"
                                disabled={responseRecorded || rfq.status === 'CLOSED'}
                                placeholder="Rate"
                              />
                            ) : (
                              <Input
                                value={item.mrp}
                                onChange={e => handleItemChange(idx, 'mrp', e.target.value)}
                                type="number"
                                min="0"
                                className="w-full max-w-[100px] inline-block"
                                disabled={responseRecorded || rfq.status === 'CLOSED'}
                                placeholder="MRP"
                              />
                            )}
                          </td>
                          <td className="p-3">
                            <Input
                              value={item.gst_percent}
                              onChange={e => handleItemChange(idx, 'gst_percent', e.target.value)}
                              type="number"
                              min="0"
                              max="100"
                              className="w-full max-w-[80px]"
                              disabled={responseRecorded || rfq.status === 'CLOSED'}
                            />
                          </td>
                          <td className="p-3">
                            <Input
                              value={item.estimated_delivery_days}
                              onChange={e => handleItemChange(idx, 'estimated_delivery_days', e.target.value)}
                              type="number"
                              min="1"
                              className="w-full max-w-[80px] inline-block"
                              disabled={responseRecorded || rfq.status === 'CLOSED'}
                              placeholder="Days"
                            />
                            <span className="ml-2 text-gray-500">days</span>
                            {/* Show calculated delivery date if response is recorded */}
                            {responseRecorded && item.estimated_delivery_days && (
                              <div className="text-xs text-gray-600 mt-1">
                                Delivery Date: {
                                  (() => {
                                    // Use respondedAt from supplierResponses[0]
                                    const respondedAt = supplierResponses?.[0]?.respondedAt
                                      ? new Date(supplierResponses[0].respondedAt)
                                      : new Date();
                                    respondedAt.setDate(respondedAt.getDate() + Number(item.estimated_delivery_days));
                                    return respondedAt.toLocaleDateString();
                                  })()
                                }
                              </div>
                            )}
                          </td>
                          <td className="p-3 text-right font-semibold">
                            ₹{total.toFixed(2)}
                          </td>
                          <td className="p-3">
                            <Input
                              value={item.supplier_note}
                              onChange={e => handleItemChange(idx, 'supplier_note', e.target.value)}
                              className="w-full min-w-[120px]"
                              disabled={responseRecorded || rfq.status === 'CLOSED'}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              
              <div className="mb-6">
                <label className="block text-gray-700 font-medium mb-2">Additional Note</label>
                <textarea
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  rows={3}
                  disabled={responseRecorded || rfq.status === 'CLOSED'}
                />
              </div>
              
              {/* Block submit if RFQ is closed */}
              {rfq.status === 'CLOSED' ? (
                <div className="p-4 text-red-700 font-semibold text-center bg-red-50 rounded-lg border border-red-100">
                  This RFQ is no longer accepting responses as a purchase order has already been issued.
                </div>
              ) : !responseRecorded ? (
                <>
                  <Button type="submit" loading={loading} className="w-full md:w-auto">
                    Submit Response
                  </Button>
                  <Modal
                    isOpen={showConfirm}
                    onClose={() => setShowConfirm(false)}
                    title="Confirm Submission"
                    size="sm"
                  >
                    <div className="p-4 text-center">
                      <p className="mb-4 text-black font-medium">
                        Once submitted, your RFQ response cannot be edited.<br />
                        Do you want to proceed?
                      </p>
                      <div className="flex justify-center gap-4">
                        <Button
                          variant="outline"
                          onClick={() => setShowConfirm(false)}
                          className="w-24"
                        >
                          No
                        </Button>
                        <Button
                          variant="success"
                          loading={loading}
                          onClick={handleConfirmSubmit}
                          className="w-24 text-black border-gray-500"
                        >
                          Yes
                        </Button>
                      </div>
                    </div>
                  </Modal>
                </>
              ) : (
                <div className="p-4 text-green-700 font-semibold text-center bg-green-50 rounded-lg border border-green-100">
                  Response recorded. You cannot edit this RFQ response.
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

const Sidebar: React.FC<{ sidebarOpen: boolean, setSidebarOpen: (open: boolean) => void }> = ({ sidebarOpen, setSidebarOpen }) => {
  return (
    <div className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-blue-800 text-white transition-all duration-300 flex flex-col h-full`}>
      <div className="p-4 flex items-center justify-between border-b border-blue-700">
        {sidebarOpen ? (
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-white rounded flex items-center justify-center">
              <span className="text-blue-800 font-bold">D4</span>
            </div>
            <span className="font-bold text-lg">D4 RFQ Form</span>
          </div>
        ) : (
          <div className="w-8 h-8 bg-white rounded flex items-center justify-center mx-auto">
            <span className="text-blue-800 font-bold">D4</span>
          </div>
        )}
        <button 
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1 rounded-full hover:bg-blue-700"
        >
          {sidebarOpen ? '◄' : '►'}
        </button>
      </div>
      
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {/* <li>
            <a href="#" className={`flex items-center p-2 rounded-lg ${sidebarOpen ? 'justify-start' : 'justify-center'} hover:bg-blue-700`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              {sidebarOpen && <span className="ml-3">Dashboard</span>}
            </a>
          </li>
          <li>
            <a href="#" className={`flex items-center p-2 rounded-lg ${sidebarOpen ? 'justify-start' : 'justify-center'} hover:bg-blue-700`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              {sidebarOpen && <span className="ml-3">RFQs</span>}
            </a>
          </li>
          <li>
            <a href="#" className={`flex items-center p-2 rounded-lg ${sidebarOpen ? 'justify-start' : 'justify-center'} hover:bg-blue-700`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {sidebarOpen && <span className="ml-3">History</span>}
            </a>
          </li> */}
        </ul>
      </nav>
      
      <div className="p-4 border-t border-blue-700">
        <div className={`flex items-center ${sidebarOpen ? 'justify-start' : 'justify-center'}`}>
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
            <span className="text-white font-medium">SU</span>
          </div>
          {sidebarOpen && (
            <div className="ml-3">
              <p className="text-sm font-medium">Supplier User</p>
              <p className="text-xs text-blue-200"></p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SupplierRFQResponsePage;