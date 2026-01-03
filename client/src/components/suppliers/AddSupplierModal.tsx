import React, { useState } from 'react';
import { supplierService, CreateSupplierData, SupplierPOC } from '../../services/supplierService';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';
import toast from 'react-hot-toast';

interface AddSupplierModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSupplierAdded: () => void;
}

const AddSupplierModal: React.FC<AddSupplierModalProps> = ({
  isOpen,
  onClose,
  onSupplierAdded,
}) => {
  const [formData, setFormData] = useState<CreateSupplierData>({
    supplier_name: '',
    category: [], // <-- Change to array
    rating: 3,
    on_time_delivery: 0,
    quality_score: 0,
    total_orders: 0,
    total_value: 0,
    status: 'ACTIVE',
    email: '',
    phone: '',
    address: '',
    contact_person: '',
  });
  const [pocs, setPocs] = useState<SupplierPOC[]>([]);
  const [rawMaterialIds, setRawMaterialIds] = useState<string[]>([]);
  const [rawMaterialNames, setRawMaterialNames] = useState<Record<string, string>>({});
  const [gstCertificate, setGstCertificate] = useState<File | null>(null);
  const [isoCertificate, setIsoCertificate] = useState<File | null>(null);
  const [certifications, setCertifications] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showRawMaterialDropdown, setShowRawMaterialDropdown] = useState(false);
  const certificationOptions = ['ISO 9001', 'ISO 14001', 'ISO 45001'];
  const categoryDropdownRef = React.useRef<HTMLDivElement>(null);
  const rawMaterialDropdownRef = React.useRef<HTMLDivElement>(null);

  const categories = [
    'Raw Materials',
    'Electronics',
    'Plastics',
    'Chemicals',
    'Textiles',
    'Automotive',
    'Construction',
    'Food & Beverage',
    'Pharmaceuticals',
    'Energy',
    'Other'
  ];

  const [rawMaterials, setRawMaterials] = useState<{ value: string; label: string }[]>([
    { value: '11111111-1111-1111-1111-111111111111', label: 'Steel Rod' },
    { value: '22222222-2222-2222-2222-222222222222', label: 'Aluminum Sheet' },
    { value: '__add_new__', label: 'Add new...' }
  ]);

  const [showAddNewRawMaterial, setShowAddNewRawMaterial] = useState(false);
  const [newRawMaterialName, setNewRawMaterialName] = useState('');

  const handleInputChange = (field: keyof CreateSupplierData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: '',
      }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.supplier_name.trim()) {
      newErrors.supplier_name = 'Supplier name is required';
    }

    if (!formData.category || (Array.isArray(formData.category) && formData.category.length === 0)) {
      newErrors.category = 'At least one category is required';
    }

    if (formData.rating < 0 || formData.rating > 5) {
      newErrors.rating = 'Rating must be between 0 and 5';
    }

    if (formData.on_time_delivery < 0 || formData.on_time_delivery > 100) {
      newErrors.on_time_delivery = 'On-time delivery must be between 0 and 100';
    }

    if (formData.quality_score < 0 || formData.quality_score > 100) {
      newErrors.quality_score = 'Quality score must be between 0 and 100';
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAddPOC = () => {
    setPocs([...pocs, { name: '', email: '', phone: '', designation: '' }]);
  };

  const handlePOCChange = (idx: number, field: keyof SupplierPOC, value: string) => {
    setPocs(pocs.map((poc, i) => i === idx ? { ...poc, [field]: value } : poc));
  };

  const handleRemovePOC = (idx: number) => {
    setPocs(pocs.filter((_, i) => i !== idx));
  };

  // Handle adding new raw material
  const handleAddNewRawMaterial = () => {
    if (newRawMaterialName.trim()) {
      const newId = `new-${Date.now()}`;
      const newRawMaterial = { value: newId, label: newRawMaterialName.trim() };
      setRawMaterials(prev => [...prev.slice(0, -1), newRawMaterial, prev[prev.length - 1]]);
      setRawMaterialIds(prev => [...prev, newId]);
      setRawMaterialNames(prev => ({ ...prev, [newId]: newRawMaterialName.trim() }));
      setShowAddNewRawMaterial(false);
      setNewRawMaterialName('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('supplier_name', formData.supplier_name);
      fd.append('category', Array.isArray(formData.category) ? formData.category.join(',') : String(formData.category || ''));
      fd.append('rating', String(formData.rating));
      fd.append('on_time_delivery', String(formData.on_time_delivery));
      fd.append('quality_score', String(formData.quality_score));
      fd.append('total_orders', String(formData.total_orders));
      fd.append('total_value', String(formData.total_value));
      fd.append('status', formData.status);
      if (formData.email) fd.append('email', formData.email);
      if (formData.phone) fd.append('phone', formData.phone);
      if (formData.address) fd.append('address', formData.address);
      if (formData.contact_person) fd.append('contact_person', formData.contact_person);
      if (rawMaterialIds.length) fd.append('raw_material_ids', JSON.stringify(rawMaterialIds));
      if (Object.keys(rawMaterialNames).length) fd.append('raw_material_names', JSON.stringify(rawMaterialNames));
      if (gstCertificate) fd.append('gst_certificate', gstCertificate);
      if (isoCertificate) fd.append('iso_certificate', isoCertificate);
      if (certifications.length) fd.append('certifications', certifications.join(','));
      if (pocs.length) fd.append('pocs', JSON.stringify(pocs));
      await supplierService.createSupplier(fd as any);
      toast.success('Supplier added successfully');
      onSupplierAdded();
      handleClose();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to add supplier');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      supplier_name: '',
      category: [],
      rating: 0,
      on_time_delivery: 0,
      quality_score: 0,
      total_orders: 0,
      total_value: 0,
      status: 'ACTIVE',
      email: '',
      phone: '',
      address: '',
      contact_person: '',
    });
    setPocs([]);
    setRawMaterialIds([]);
    setGstCertificate(null);
    setIsoCertificate(null);
    setErrors({});
    onClose();
  };

  // Click outside to close dropdowns
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        categoryDropdownRef.current && !categoryDropdownRef.current.contains(event.target as Node)
      ) setShowCategoryDropdown(false);
      if (
        rawMaterialDropdownRef.current && !rawMaterialDropdownRef.current.contains(event.target as Node)
      ) setShowRawMaterialDropdown(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle raw material selection
  const handleRawMaterialSelect = (value: string) => {
    if (value === '__add_new__') {
      setShowAddNewRawMaterial(true);
    } else {
      setRawMaterialIds(prev =>
        prev.includes(value) ? prev.filter(id => id !== value) : [...prev, value]
      );
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Add New Supplier" size="lg">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-black">
          <Input
            label="Supplier Name *"
            value={formData.supplier_name}
            onChange={(e) => handleInputChange('supplier_name', e.target.value)}
            error={errors.supplier_name}
            placeholder="Enter supplier name"
          />

          {/* Category Multi-select Dropdown */}
          <div className="relative" ref={categoryDropdownRef}>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
            <button
              type="button"
              className="w-full border rounded px-3 py-2 text-left bg-white flex items-center justify-between"
              onClick={() => setShowCategoryDropdown(v => !v)}
            >
              <span>
                {formData.category.length === 0
                  ? <span className="text-gray-400">Select category</span>
                  : formData.category.join(', ')
                }
              </span>
              <span className="ml-2 text-gray-400">&#9662;</span>
            </button>
            {showCategoryDropdown && (
              <div className="absolute z-20 bg-white border rounded shadow-lg mt-1 w-full max-h-52 overflow-y-auto">
                {categories.map(cat => (
                  <label key={cat} className="flex items-center px-2 py-1 hover:bg-primary-100 rounded cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.category.includes(cat)}
                      onChange={() => {
                        const selected = formData.category.includes(cat)
                          ? formData.category.filter(c => c !== cat)
                          : [...formData.category, cat];
                        handleInputChange('category', selected);
                      }}
                      className="mr-2"
                    />
                    <span className="flex-1">{cat}</span>
                    {formData.category.includes(cat) && (
                      <span className="text-primary-600 font-bold ml-1">✔</span>
                    )}
                  </label>
                ))}
                {errors.category && (
                  <div className="text-error-600 text-xs px-2 py-1">{errors.category}</div>
                )}
              </div>
            )}
          </div>

          <div className="relative">
            <Input
              label="Rating (1-5)"
              type="number"
              min="1"
              max="5"
              step="0.1"
              value={formData.rating}
              onChange={(e) => handleInputChange('rating', parseFloat(e.target.value) || 0)}
              error={errors.rating}
              placeholder="3.0"
              title="Default value is 3.0 - Rate supplier from 1 (poor) to 5 (excellent)"
            />
          </div>

          <Input
            label="On-time Delivery (%)"
            type="number"
            min="0"
            max="100"
            value={formData.on_time_delivery}
            onChange={(e) => handleInputChange('on_time_delivery', parseInt(e.target.value) || 0)}
            error={errors.on_time_delivery}
            placeholder="0"
          />

          <Input
            label="Quality Score (%)"
            type="number"
            min="0"
            max="100"
            value={formData.quality_score}
            onChange={(e) => handleInputChange('quality_score', parseInt(e.target.value) || 0)}
            error={errors.quality_score}
            placeholder="0"
          />

          <Input
            label="Total Orders"
            type="number"
            min="0"
            value={formData.total_orders}
            onChange={(e) => handleInputChange('total_orders', parseInt(e.target.value) || 0)}
            placeholder="0"
          />

          <Input
            label="Total Value ($)"
            type="number"
            min="0"
            step="0.01"
            value={formData.total_value}
            onChange={(e) => handleInputChange('total_value', parseFloat(e.target.value) || 0)}
            placeholder="0.00"
          />

          <Input
            label="Email *"
            type="email"
            value={formData.email}
            onChange={(e) => handleInputChange('email', e.target.value)}
            error={errors.email}
            placeholder="supplier@example.com"
            required={true}
          />

          <Input
            label="Phone *"
            type="tel"
            value={formData.phone}
            onChange={(e) => handleInputChange('phone', e.target.value)}
            placeholder="+1-555-0123"
            required={true}
          />

          <Input
            label="Contact Person *"
            value={formData.contact_person}
            onChange={(e) => handleInputChange('contact_person', e.target.value)}
            placeholder="John Doe"
            required={true}
          />

          {/* Raw Materials Multi-select Dropdown with Add New */}
          <div className="relative" ref={rawMaterialDropdownRef}>
            <label className="block text-sm font-medium text-gray-700 mb-1">Raw Materials</label>
            <button
              type="button"
              className="w-full border rounded px-3 py-2 text-left bg-white flex items-center justify-between"
              onClick={() => setShowRawMaterialDropdown(v => !v)}
            >
              <span>
                {rawMaterialIds.length === 0
                  ? <span className="text-gray-400">Select raw materials</span>
                  : rawMaterials
                      .filter(rm => rawMaterialIds.includes(rm.value))
                      .map(rm => rm.label)
                      .join(', ')
                }
              </span>
              <span className="ml-2 text-gray-400">&#9662;</span>
            </button>
            {showRawMaterialDropdown && (
              <div className="absolute z-20 bg-white border rounded shadow-lg mt-1 w-full max-h-52 overflow-y-auto">
                {rawMaterials.map(rm => (
                  <label key={rm.value} className="flex items-center px-2 py-1 hover:bg-primary-100 rounded cursor-pointer">
                    <input
                      type={rm.value === '__add_new__' ? 'radio' : 'checkbox'}
                      checked={rm.value === '__add_new__' ? false : rawMaterialIds.includes(rm.value)}
                      onChange={() => handleRawMaterialSelect(rm.value)}
                      className="mr-2"
                    />
                    <span className="flex-1">{rm.label}</span>
                    {rawMaterialIds.includes(rm.value) && rm.value !== '__add_new__' && (
                      <span className="text-primary-600 font-bold ml-1">✔</span>
                    )}
                  </label>
                ))}
              </div>
            )}
            {/* Show input for adding new raw material */}
            {showAddNewRawMaterial && (
              <div className="mt-2 flex gap-2">
                <Input
                  value={newRawMaterialName}
                  onChange={e => setNewRawMaterialName(e.target.value)}
                  placeholder="Enter new raw material name"
                  className="flex-1"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddNewRawMaterial}
                  disabled={!newRawMaterialName.trim()}
                >
                  Add
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => { setShowAddNewRawMaterial(false); setNewRawMaterialName(''); }}
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">GST Certificate (PDF)</label>
            <input
              type="file"
              accept="application/pdf"
              onChange={e => setGstCertificate(e.target.files?.[0] || null)}
              className="mt-1 block w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">ISO Certificate (PDF)</label>
            <input
              type="file"
              accept="application/pdf"
              onChange={e => setIsoCertificate(e.target.files?.[0] || null)}
              className="mt-1 block w-full"
            />
          </div>
        </div>

        {/* Certifications */}
        <div className="text-black">
          <label className="block text-sm font-medium text-gray-700 mb-1">Certifications</label>
          <div className="flex flex-wrap gap-2">
            {certificationOptions.map(c => (
              <label key={c} className="inline-flex items-center gap-2 px-3 py-1 border rounded-lg">
                <input
                  type="checkbox"
                  checked={certifications.includes(c)}
                  onChange={() => setCertifications(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c])}
                />
                <span>{c}</span>
              </label>
            ))}
          </div>
        </div>

        {/* POCs */}
        <div className='text-black'>
          <div className="flex items-center justify-between text-black">
            <h3 className="text-md font-semibold">Addtional Point(s) of Contact</h3>
            <Button type="button" size="sm" onClick={handleAddPOC}>Add POC</Button>
          </div>
          {pocs.map((poc, idx) => (
            <div key={idx} className="grid grid-cols-1 md:grid-cols-4 gap-2 mt-2">
              <Input
                label="Name"
                value={poc.name}
                onChange={e => handlePOCChange(idx, 'name', e.target.value)}
              />
              <Input
                label="Email"
                value={poc.email}
                onChange={e => handlePOCChange(idx, 'email', e.target.value)}
              />
              <Input
                label="Phone"
                value={poc.phone}
                onChange={e => handlePOCChange(idx, 'phone', e.target.value)}
              />
              <Input
                label="Designation"
                value={poc.designation}
                onChange={e => handlePOCChange(idx, 'designation', e.target.value)}
              />
              <Button type="button" size="sm" variant="error" onClick={() => handleRemovePOC(idx)}>
                Remove
              </Button>
            </div>
          ))}
        </div>

        <div className="flex justify-end space-x-3 pt-6">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Add Supplier
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddSupplierModal;