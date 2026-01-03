import React, { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';
import toast from 'react-hot-toast';
import api from '../../services/api'; // Use configured api service

const TABS = [
  'Basic Information',
  'Technical Specifications',
  'Terms & Contact',
  'Select Suppliers'
];

const CreateRFQModal = ({ isOpen, onClose, onCreated }) => {
  const [step, setStep] = useState(0);

  // Helper to get ISO string for datetime-local input, current time (no 10 min ahead)
  const getDefaultDeadline = () => {
    const d = new Date();
    d.setSeconds(0, 0);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  // Form state
  const [basic, setBasic] = useState({
    rfq_title: '',
    submission_deadline: getDefaultDeadline(),
    description: '',
    org_background: '',
    requirements: '',
    delivery_address: '', // <-- Add delivery address field
  });
  const [orderItems, setOrderItems] = useState([
    { raw_material_id: '', raw_material_name: '', quantity: 1, specification: '', note: '', price: '' }
  ]);
  const [terms, setTerms] = useState({
    terms: '',
    contact_person: '',
    contact_email: '',
    contact_phone: ''
  });
  const [suppliers, setSuppliers] = useState([]);
  const [selectedSuppliers, setSelectedSuppliers] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [focusedNoteIdx, setFocusedNoteIdx] = useState<number | null>(null);

  // Fetch suppliers for selection
  useEffect(() => {
    if (isOpen) {
      const token = localStorage.getItem('token');
      api.get('/suppliers', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }).then(res => {
        if (res.data.success) setSuppliers(res.data.data.suppliers);
      }).catch(() => {
        setSuppliers([]);
      });
    }
  }, [isOpen]);

  // Fetch raw materials for order info
  const [rawMaterials, setRawMaterials] = useState([]);
  useEffect(() => {
    if (isOpen) {
      const token = localStorage.getItem('token');
      api.get('/stock/overview', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }).then(res => {
        if (res.data.success) {
          setRawMaterials(res.data.data.items.map(i => ({
            value: i.raw_material_id,
            label: i.raw_material.name // Use item name only
          })));
        }
      }).catch(() => {
        setRawMaterials([]);
      });
    }
  }, [isOpen]);

  const handleAddOrderItem = () => {
    setOrderItems([...orderItems, { raw_material_id: '', raw_material_name: '', quantity: 1, specification: '', note: '', price: '' }]);
  };

  const handleRemoveOrderItem = idx => {
    setOrderItems(orderItems.filter((_, i) => i !== idx));
  };

  const handleOrderItemChange = (idx, field, value) => {
    setOrderItems(orderItems.map((item, i) => {
      if (i !== idx) return item;
      if (field === 'note') {
        // Limit supplier note to 250 characters
        value = value.slice(0, 250);
      }
      return { ...item, [field]: value };
    }));
  };

  const handleSupplierSelect = (supplier_id: string) => {
    setSelectedSuppliers(prev =>
      prev.includes(supplier_id)
        ? prev.filter(id => id !== supplier_id)
        : [...prev, supplier_id]
    );
  };

  // Reset form and set deadline 10 mins ahead
  const resetForm = () => {
    setStep(0);
    setBasic({
      rfq_title: '',
      submission_deadline: getDefaultDeadline(),
      description: '',
      org_background: '',
      requirements: '',
      delivery_address: '', // <-- Reset delivery address
    });
    setOrderItems([
      { raw_material_id: '', raw_material_name: '', quantity: 1, specification: '', note: '', price: '' }
    ]);
    setTerms({
      terms: '',
      contact_person: '',
      contact_email: '',
      contact_phone: ''
    });
    setSelectedSuppliers([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Only submit if on the last step
    if (step < TABS.length - 1) {
      setStep(step + 1);
      return;
    }
    // Prevent submission if deadline is in the past
    const now = new Date();
    const deadline = new Date(basic.submission_deadline);
    if (deadline <= now) {
      toast.error('Submission deadline cannot be in the past.');
      return;
    }
    setLoading(true);
    try {
      // Compose RFQ data
      const rfqData = {
        rfq_number: '',
        title: basic.rfq_title,
        status: 'DRAFT',
        rfq_date: new Date().toISOString(),
        job_number: '',
        rfq_attachment: null,
        rfq_submission_deadline: basic.submission_deadline || null,
        reminder_frequency: '',
        expected_delivery_date: null,
        delivery_address: basic.delivery_address, // <-- Pass delivery address
        delivery_state: '',
        delivery_country: '',
        delivery_pincode: '',
        rfq_remark: basic.description,
        rfq_contact_name: terms.contact_person,
        rfq_contact_no: terms.contact_phone,
        details: orderItems.map(item => ({
          raw_material_id: item.raw_material_id,
          raw_material_name: item.raw_material_name,
          quantity: item.quantity,
          price: '', // Always empty, supplier will fill
          buyer_note: item.note,
          specification: item.specification,
        })),
        invited_supplier_ids: selectedSuppliers
      };
      const token = localStorage.getItem('token');
      await api.post('/rfq', rfqData, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      toast.success('RFQ created and sent!');
      resetForm(); // <-- Reset form after successful submit
      onCreated();
      onClose();
    } catch (e: any) {
      toast.error(e?.message || 'Failed to create RFQ');
    } finally {
      setLoading(false);
    }
  };

  // Always keep minDeadline up-to-date for the input
  const minDeadline = getDefaultDeadline();

  return (
    <Modal isOpen={isOpen} onClose={() => { onClose(); resetForm(); }} title="Create New RFQ" size="xl">
      <div className="mb-4 flex border-b overflow-x-auto">
        <div className="flex w-full">
          {TABS.map((tab, idx) => (
            <button
              key={tab}
              className={`px-4 py-2 font-medium whitespace-nowrap transition-colors duration-150 ${step === idx
                ? 'border-b-2 border-primary-600 text-primary-600 bg-gray-100'
                : 'text-gray-500'
                }`}
              onClick={() => setStep(idx)}
              type="button"
              style={{
                minWidth: 120,
                marginRight: idx !== TABS.length - 1 ? 8 : 0,
                flex: 1,
                fontSize: '1rem',
                letterSpacing: '0.01em',
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>
      <form onSubmit={handleSubmit}>
        {step === 0 && (
          <div className="space-y-4">
            <Input
              label="RFQ Title *"
              value={basic.rfq_title}
              onChange={e => setBasic({ ...basic, rfq_title: e.target.value.slice(0, 50) })}
              required
              className="w-full"
              maxLength={50}
              helperText={`${basic.rfq_title.length}/50`}
            />
            <Input
              label="Submission Deadline *"
              type="datetime-local"
              value={basic.submission_deadline}
              onChange={e => {
                // Prevent selecting a value before minDeadline
                const selected = e.target.value;
                if (selected < minDeadline) {
                  setBasic(b => ({ ...b, submission_deadline: minDeadline }));
                  toast.error('Submission deadline cannot be in the past.');
                } else {
                  setBasic(b => ({ ...b, submission_deadline: selected }));
                }
              }}
              required
              className="w-full"
              min={minDeadline}
            />
            <Input label="Delivery Address *" value={basic.delivery_address} onChange={e => setBasic({ ...basic, delivery_address: e.target.value })} required className="w-full" /> {/* <-- Add delivery address input */}
            <Input label="Description *" value={basic.description} onChange={e => setBasic({ ...basic, description: e.target.value })} required textarea className="w-full" />
            <Input label="Organization Background" value={basic.org_background} onChange={e => setBasic({ ...basic, org_background: e.target.value })} textarea className="w-full" />
            <Input label="Requirements Overview" value={basic.requirements} onChange={e => setBasic({ ...basic, requirements: e.target.value })} textarea className="w-full" />
          </div>
        )}
        {step === 1 && (
          <div>
            <div className="mb-2 font-semibold text-black">Order Items</div>
            <div className="hidden md:grid grid-cols-5 gap-2 mb-2 bg-gray-50 rounded px-2 py-2">
              <div className="font-semibold text-black">Item Name</div>
              <div className="font-semibold text-black">Preferred Name</div>
              <div className="font-semibold text-black">Quantity</div>
              <div className="font-semibold text-black">Specification</div>
              <div className="font-semibold text-black">Note</div>
            </div>
            <div className="flex flex-col gap-2">
              {orderItems.map((item, idx) => {
                // Get all selected raw_material_ids except for this row
                const selectedIds = orderItems
                  .map((oi, i) => i !== idx ? oi.raw_material_id : null)
                  .filter(Boolean);

                // Custom rendering for Select to show disabled/greyed-out options
                const selectOptions = [
                  { value: '', label: 'Select Item', disabled: false },
                  ...rawMaterials.map(opt => ({
                    ...opt,
                    disabled: selectedIds.includes(opt.value)
                  }))
                ];

                return (
                  <div
                    key={idx}
                    className="flex flex-col md:grid md:grid-cols-5 gap-2 mb-2 bg-white rounded shadow-sm px-2 py-2 items-center"
                    style={{ border: '1px solid #e5e7eb' }}
                  >
                    <div className="w-full">
                      <select
                        value={item.raw_material_id}
                        onChange={e => {
                          const selectedId = e.target.value;
                          // Set both raw_material_id and default preferred name to item name
                          const selectedMaterial = rawMaterials.find(rm => rm.value === selectedId);
                          setOrderItems(orderItems.map((itm, i) =>
                            i === idx
                              ? {
                                  ...itm,
                                  raw_material_id: selectedId,
                                  raw_material_name: selectedMaterial ? selectedMaterial.label : ''
                                }
                              : itm
                          ));
                        }}
                        className="min-w-[120px] w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      >
                        {selectOptions.map(opt => (
                          <option
                            key={opt.value}
                            value={opt.value}
                            disabled={opt.disabled}
                            style={
                              opt.disabled
                                ? { color: '#a3a3a3', backgroundColor: '#f3f4f6' }
                                : undefined
                            }
                          >
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Input
                      value={item.raw_material_name}
                      onChange={e => handleOrderItemChange(idx, 'raw_material_name', e.target.value)}
                      placeholder="Preferred name"
                      className="w-full max-w-[120px]"
                    />
                    <Input
                      value={item.quantity}
                      type="number"
                      min={1}
                      onChange={e => handleOrderItemChange(idx, 'quantity', Number(e.target.value))}
                      placeholder="Qty"
                      className="w-full max-w-[80px]"
                    />
                    <Input
                      value={item.specification}
                      onChange={e => handleOrderItemChange(idx, 'specification', e.target.value)}
                      placeholder="Specification"
                      className="w-full"
                    />
                    {/* Note input with character limit and cut button on the right */}
                    <div className="flex items-center w-full">
                      <Input
                        value={item.note}
                        onFocus={() => setFocusedNoteIdx(idx)}
                        onBlur={() => setFocusedNoteIdx(focusedNoteIdx === idx ? null : focusedNoteIdx)}
                        onChange={e => handleOrderItemChange(idx, 'note', e.target.value)}
                        placeholder="Note"
                        className="w-full"
                      />
                      <div className="flex flex-col items-end ml-2">
                        <Button
                          type="button"
                          variant="error"
                          size="sm"
                          style={{ minWidth: 28, minHeight: 28, padding: 0 }}
                          onClick={() => handleRemoveOrderItem(idx)}
                          title="Remove item"
                        >
                          ✕
                        </Button>
                        <div className="text-xs text-gray-500 mt-1 whitespace-nowrap">{item.note.length}/250</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={handleAddOrderItem}
              className="mt-2 w-full md:w-auto"
              style={{ borderStyle: 'dashed', borderWidth: 2 }}
            >
              + Add Item
            </Button>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-4">
            <Input label="Terms & Conditions" value={terms.terms} onChange={e => setTerms({ ...terms, terms: e.target.value })} textarea className="w-full" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input label="Contact Person" value={terms.contact_person} onChange={e => setTerms({ ...terms, contact_person: e.target.value })} className="w-full" />
              <Input label="Contact Email" value={terms.contact_email} onChange={e => setTerms({ ...terms, contact_email: e.target.value })} className="w-full" />
              <Input label="Contact Phone" value={terms.contact_phone} onChange={e => setTerms({ ...terms, contact_phone: e.target.value })} className="w-full" />
            </div>
          </div>
        )}
        {step === 3 && (
          <div>
            <div className="mb-2 font-semibold text-black">Select Suppliers to Send RFQ</div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {suppliers.map(s => (
                <div key={s.supplier_id} className="space-y-2">
                  <label className="flex items-center gap-2 text-stone-700">
                    <input
                      type="checkbox"
                      checked={selectedSuppliers.includes(s.supplier_id)}
                      onChange={() => handleSupplierSelect(s.supplier_id)}
                    />
                    <span className="truncate">{s.supplier_name} ({s.email})</span>
                  </label>

                  {s.pocs && s.pocs.length > 0 && (
                    <div className="ml-6 space-y-1">
                      {s.pocs.map(poc => (
                        <div key={poc.id} className="flex items-center gap-2 text-stone-600 text-sm">
                          <input
                            type="checkbox"
                            checked={selectedSuppliers.includes(poc.id)}
                            onChange={() => handleSupplierSelect(poc.id)}
                          />
                          <span className="truncate">{poc.name} ({poc.email}) - {poc.designation}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="flex flex-col md:flex-row justify-between mt-6 gap-2">
          <Button type="button" variant="outline" onClick={onClose} className="w-full md:w-auto">Cancel</Button>
          <div className="flex gap-2 w-full md:w-auto">
            {step > 0 && <Button type="button" onClick={() => setStep(step - 1)} className="w-full md:w-auto">Back</Button>}
            {step < TABS.length - 1
              ? <Button type="submit" className="w-full md:w-auto">Next</Button>
              : <Button type="submit" loading={loading} className="w-full md:w-auto">Create & Send RFQ</Button>
            }
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default CreateRFQModal;


