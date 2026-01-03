import React, { useState, useEffect } from 'react';
import { supplierService, Supplier } from '../../services/supplierService';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';
import toast from 'react-hot-toast';

interface EditSupplierModalProps {
  isOpen: boolean;
  onClose: () => void;
  supplier: Supplier | null;
  onSupplierUpdated: () => void;
}

const EditSupplierModal: React.FC<EditSupplierModalProps> = ({
  isOpen,
  onClose,
  supplier,
  onSupplierUpdated,
}) => {
  const [formData, setFormData] = useState({
    supplier_name: '',
    category: [] as string[], // <-- Use array for multi-category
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
    lead_time: 0,
  });
  const [gstCertificate, setGstCertificate] = useState<File | null>(null);
  const [isoCertificate, setIsoCertificate] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const categoryDropdownRef = React.useRef<HTMLDivElement>(null);
  const certificationOptions = ['ISO 9001', 'ISO 14001', 'ISO 45001'];
  const [certifications, setCertifications] = useState<string[]>([]);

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

  useEffect(() => {
    if (supplier) {
      setFormData({
        supplier_name: supplier.supplier_name,
        // Split comma-separated string to array for multi-select
        category: supplier.category ? supplier.category.split(',').map((c: string) => c.trim()) : [],
        rating: supplier.rating,
        on_time_delivery: supplier.on_time_delivery,
        quality_score: supplier.quality_score,
        total_orders: supplier.total_orders,
        total_value: supplier.total_value,
        status: supplier.status,
        email: supplier.email || '',
        phone: supplier.phone || '',
        address: supplier.address || '',
        contact_person: supplier.contact_person || '',
        lead_time: supplier.lead_time ?? 0,
      });
      const certs = (supplier as any).certifications ? (supplier as any).certifications.split(',').map((s:string)=>s.trim()).filter(Boolean) : [];
      setCertifications(certs);
      setGstCertificate(null);
      setIsoCertificate(null);
    }
  }, [supplier]);

  const handleInputChange = (field: keyof typeof formData, value: any) => {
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
    if (formData.lead_time < 0) {
      newErrors.lead_time = 'Lead time must be 0 or greater';
    }
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplier || !validateForm()) {
      return;
    }
    setLoading(true);
    try {
      // Use FormData for file upload
      const data = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        if (key === 'category' && Array.isArray(value)) {
          data.append('category', value.join(','));
        } else if (value !== undefined && value !== null) {
          data.append(key, value as any);
        }
      });
      if (gstCertificate) data.append('gst_certificate', gstCertificate);
      if (isoCertificate) data.append('iso_certificate', isoCertificate);
      if (certifications.length) data.append('certifications', certifications.join(','));

      await supplierService.updateSupplier(supplier.supplier_id, data);
      toast.success('Supplier updated successfully');
      onSupplierUpdated();
      handleClose();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update supplier');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setErrors({});
    onClose();
  };

  // Click outside to close dropdown
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        categoryDropdownRef.current && !categoryDropdownRef.current.contains(event.target as Node)
      ) setShowCategoryDropdown(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!supplier) return null;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Edit Supplier" size="lg">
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
          {/* Certifications */}
          <div className="md:col-span-2 text-black">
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
          {/* Show selected categories as comma-separated */}
          {Array.isArray(formData.category) && formData.category.length > 0 && (
            <div className="col-span-2 text-xs text-gray-600">
              Selected: {formData.category.join(', ')}
            </div>
          )}

          <Input
            label="Rating (0-5)"
            type="number"
            min="0"
            max="5"
            step="0.1"
            value={formData.rating}
            onChange={(e) => handleInputChange('rating', parseFloat(e.target.value) || 0)}
            error={errors.rating}
            placeholder="0.0"
          />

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
            label="Lead Time (days)"
            type="number"
            min="0"
            value={formData.lead_time}
            onChange={(e) => handleInputChange('lead_time', parseFloat(e.target.value) || 0)}
            error={errors.lead_time}
            placeholder="0"
          />

          <Select
            label="Status"
            value={formData.status}
            onChange={(e) => handleInputChange('status', e.target.value)}
            options={[
              { value: 'ACTIVE', label: 'Active' },
              { value: 'BLOCKED', label: 'Blocked' },
              { value: 'PENDING', label: 'Pending' }
            ]}
          />

          <Input
            label="Email"
            type="email"
            value={formData.email}
            onChange={(e) => handleInputChange('email', e.target.value)}
            error={errors.email}
            placeholder="supplier@example.com"
          />

          <Input
            label="Phone"
            type="tel"
            value={formData.phone}
            onChange={(e) => handleInputChange('phone', e.target.value)}
            placeholder="+1-555-0123"
          />

          <Input
            label="Contact Person"
            value={formData.contact_person}
            onChange={(e) => handleInputChange('contact_person', e.target.value)}
            placeholder="John Doe"
          />
          {/* GST Certificate */}
          <div>
            <label className="block text-sm font-medium text-gray-700">GST Certificate (PDF)</label>
            <input
              type="file"
              accept="application/pdf"
              onChange={e => setGstCertificate(e.target.files?.[0] || null)}
              className="mt-1 block w-full"
            />
            {supplier?.gst_certificate && !gstCertificate && (
              <span className="text-xs text-gray-500">A GST certificate is already uploaded. Uploading a new file will replace it.</span>
            )}
          </div>
          {/* ISO Certificate */}
          <div>
            <label className="block text-sm font-medium text-gray-700">ISO Certificate (PDF)</label>
            <input
              type="file"
              accept="application/pdf"
              onChange={e => setIsoCertificate(e.target.files?.[0] || null)}
              className="mt-1 block w-full"
            />
            {supplier?.iso_certificate && !isoCertificate && (
              <span className="text-xs text-gray-500">An ISO certificate is already uploaded. Uploading a new file will replace it.</span>
            )}
          </div>
        </div>

        <div className="md:col-span-2">
          <Input
            label="Address"
            value={formData.address}
            onChange={(e) => handleInputChange('address', e.target.value)}
            placeholder="123 Business St, City, State 12345"
          />
        </div>

        <div className="flex justify-end space-x-3 pt-6">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Update Supplier
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default EditSupplierModal;