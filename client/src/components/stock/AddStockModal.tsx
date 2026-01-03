import React, { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Button from '../ui/Button';
import Select from '../ui/Select';
import toast from 'react-hot-toast';
import { stockService } from '../../services/stockService';
import { supplierService, Supplier } from '../../services/supplierService';
import api from '../../services/api'; // <-- For direct warehouse API call

interface AddStockModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStockAdded: () => void;
}

const AddStockModal: React.FC<AddStockModalProps> = ({
  isOpen,
  onClose,
  onStockAdded,
}) => {
  const [formData, setFormData] = useState({
    raw_material_id: '',
    location_id: '',
    batch_no: '',
    live_stock: 0,
    uom: '',
    expiry: '',
    minimum_level: 0,
    maximum_level: 0,
    rate: 0,
    moq: 0,
    specification: '',
    lead_time: 0,
    image: '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [rawMaterials, setRawMaterials] = useState<{ value: string; label: string }[]>([]);
  const [warehouses, setWarehouses] = useState<{ value: string; label: string }[]>([]);
  const [showAddNewWarehouse, setShowAddNewWarehouse] = useState(false);
  const [newWarehouse, setNewWarehouse] = useState({
    name: '',
    capacity: '',
    type: '',
    latitude: '',
    longitude: ''
  });

  useEffect(() => {
    if (isOpen) {
      supplierService.getSuppliers()
        .then(res => setSuppliers(res.data.suppliers || []))
        .catch(() => setSuppliers([]));
      supplierService.getSupplierRawMaterials()
        .then((materials: any[]) => {
          setRawMaterials(
            materials.map(rm => ({
              value: rm.raw_material_id,
              label: `${rm.name} (${rm.category})`
            }))
          );
        })
        .catch(() => setRawMaterials([]));
      // Fetch warehouses
      api.get('/warehouses')
        .then(res => {
          setWarehouses([
            ...res.data.data.map((w: any) => ({
              value: w.location_id,
              label: `${w.name} (${w.type})`
            })),
            { value: '__add_new__', label: 'Add new...' }
          ]);
        })
        .catch(() => setWarehouses([{ value: '__add_new__', label: 'Add new...' }]));
    }
  }, [isOpen]);

  const handleInputChange = (field: string, value: any) => {
    // Limit specification to 50 words
    if (field === 'specification') {
      const words = value.trim().split(/\s+/);
      if (words.length > 50) {
        value = words.slice(0, 50).join(' ');
      }
    }
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: '',
      }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.raw_material_id.trim()) newErrors.raw_material_id = 'Raw material is required';
    if (!formData.location_id.trim()) newErrors.location_id = 'Warehouse is required';
    if (!formData.batch_no.trim()) newErrors.batch_no = 'Batch number is required';
    if (!formData.uom.trim()) newErrors.uom = 'Unit of measure is required';
    if (formData.live_stock < 0) newErrors.live_stock = 'Stock cannot be negative';
    if (formData.minimum_level < 0) newErrors.minimum_level = 'Minimum level cannot be negative';
    if (formData.maximum_level < formData.minimum_level) newErrors.maximum_level = 'Maximum must be >= minimum';
    if (formData.rate < 0) newErrors.rate = 'Rate cannot be negative';
    if (formData.moq < 0) newErrors.moq = 'MOQ cannot be negative';
    if (formData.lead_time < 0) newErrors.lead_time = 'Lead time cannot be negative';
    // Expiry date should not be in the past
    if (formData.expiry) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const expiryDate = new Date(formData.expiry);
      expiryDate.setHours(0, 0, 0, 0);
      if (expiryDate < today) {
        newErrors.expiry = 'Expiry date cannot be in the past';
      }
    }
    // Specification max 50 words
    if (formData.specification && formData.specification.trim().split(/\s+/).length > 50) {
      newErrors.specification = 'Specification must be at most 50 words';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setLoading(true);
    try {
      // Ensure all numeric fields are properly formatted
      const payload = {
        ...formData,
        supplier_id: selectedSupplierId, // Attach selected supplier
        live_stock: Number(formData.live_stock),
        minimum_level: Number(formData.minimum_level),
        maximum_level: Number(formData.maximum_level),
        rate: Number(formData.rate),
        moq: Number(formData.moq),
        lead_time: Number(formData.lead_time),
        // Trim string fields
        raw_material_id: formData.raw_material_id.trim(),
        location_id: formData.location_id.trim(),
        batch_no: formData.batch_no.trim(),
        uom: formData.uom.trim(),
        specification: formData.specification.trim(),
        image: formData.image.trim() || null
      };

      console.log('Submitting stock data:', payload);
      await stockService.addStock(payload);
      toast.success('Stock item added successfully');
      onStockAdded();
      handleClose();
    } catch (error: any) {
      console.error('Add stock error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to add stock item';
      toast.error(errorMessage);
      
      // If there are specific field errors, show them
      if (error.response?.data?.details) {
        console.error('Validation details:', error.response.data.details);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      raw_material_id: '',
      location_id: '',
      batch_no: '',
      live_stock: 0,
      uom: '',
      expiry: '',
      minimum_level: 0,
      maximum_level: 0,
      rate: 0,
      moq: 0,
      specification: '',
      lead_time: 0,
      image: '',
    });
    setErrors({});
    onClose();
  };

  // Handle warehouse dropdown selection
  const handleWarehouseSelect = (value: string) => {
    if (value === '__add_new__') {
      setShowAddNewWarehouse(true);
    } else {
      handleInputChange('location_id', value);
    }
  };

  // Handle adding new warehouse
  const handleAddNewWarehouse = async () => {
    if (!newWarehouse.name.trim() || !newWarehouse.capacity.trim() || !newWarehouse.type.trim()) return;
    try {
      const res = await api.post('/warehouses', {
        name: newWarehouse.name.trim(),
        capacity: Number(newWarehouse.capacity),
        type: newWarehouse.type.trim(),
        latitude: newWarehouse.latitude ? Number(newWarehouse.latitude) : undefined,
        longitude: newWarehouse.longitude ? Number(newWarehouse.longitude) : undefined
      });
      const newId = res.data.data.location_id;
      setWarehouses(prev => [
        ...prev.filter(w => w.value !== '__add_new__'),
        { value: newId, label: `${newWarehouse.name} (${newWarehouse.type})` },
        { value: '__add_new__', label: 'Add new...' }
      ]);
      handleInputChange('location_id', newId);
      setShowAddNewWarehouse(false);
      setNewWarehouse({ name: '', capacity: '', type: '', latitude: '', longitude: '' });
      toast.success('Warehouse added');
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Failed to add warehouse');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Add Stock Item" size="lg">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-black">
          {/* Supplier Dropdown */}
          <Select
            label="Supplier *"
            value={selectedSupplierId}
            onChange={e => setSelectedSupplierId(e.target.value)}
            options={[
              { value: '', label: 'Select supplier' },
              ...suppliers.map(s => ({
                value: s.supplier_id,
                label: s.supplier_name
              }))
            ]}
            required
            error={!selectedSupplierId ? 'Supplier is required' : undefined}
          />
          {/* Raw Material Dropdown */}
          <Select
            label="Raw Material *"
            value={formData.raw_material_id}
            onChange={e => handleInputChange('raw_material_id', e.target.value)}
            options={[
              { value: '', label: 'Select raw material' },
              ...rawMaterials
            ]}
            error={errors.raw_material_id}
            required
          />
          {/* Warehouse Dropdown with Add New */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Warehouse *</label>
            <select
              className="w-full border rounded px-3 py-2"
              value={formData.location_id}
              onChange={e => handleWarehouseSelect(e.target.value)}
              required
            >
              <option value="">Select warehouse</option>
              {warehouses.map(w => (
                <option key={w.value} value={w.value}>{w.label}</option>
              ))}
            </select>
            {errors.location_id && <div className="text-error-600 text-xs">{errors.location_id}</div>}
            {/* Add new warehouse form */}
            {showAddNewWarehouse && (
              <div className="mt-2 p-3 border rounded bg-gray-50 space-y-2">
                <Input
                  label="Warehouse Name"
                  value={newWarehouse.name}
                  onChange={e => setNewWarehouse(w => ({ ...w, name: e.target.value }))}
                  placeholder="Warehouse name"
                  required
                />
                <Input
                  label="Capacity"
                  type="number"
                  value={newWarehouse.capacity}
                  onChange={e => setNewWarehouse(w => ({ ...w, capacity: e.target.value }))}
                  placeholder="Capacity"
                  required
                />
                <Input
                  label="Type"
                  value={newWarehouse.type}
                  onChange={e => setNewWarehouse(w => ({ ...w, type: e.target.value }))}
                  placeholder="Type (e.g. Main, Cold, etc.)"
                  required
                />
                <Input
                  label="Latitude"
                  type="number"
                  value={newWarehouse.latitude}
                  onChange={e => setNewWarehouse(w => ({ ...w, latitude: e.target.value }))}
                  placeholder="Latitude (optional)"
                />
                <Input
                  label="Longitude"
                  type="number"
                  value={newWarehouse.longitude}
                  onChange={e => setNewWarehouse(w => ({ ...w, longitude: e.target.value }))}
                  placeholder="Longitude (optional)"
                />
                <div className="flex gap-2">
                  <Button type="button" size="sm" onClick={handleAddNewWarehouse} disabled={!newWarehouse.name.trim() || !newWarehouse.capacity.trim() || !newWarehouse.type.trim()}>
                    Add
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => setShowAddNewWarehouse(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
          <Input
            label="Batch Number *"
            value={formData.batch_no}
            onChange={e => handleInputChange('batch_no', e.target.value)}
            error={errors.batch_no}
            placeholder="Batch number"
          />
          <Input
            label="Unit of Measure *"
            value={formData.uom}
            onChange={e => handleInputChange('uom', e.target.value)}
            error={errors.uom}
            placeholder="e.g. kg, pcs"
          />
          <Input
            label="Expiry Date"
            type="date"
            value={formData.expiry}
            onChange={e => handleInputChange('expiry', e.target.value)}
            error={errors.expiry}
            min={new Date().toISOString().split('T')[0]} // Prevent selecting past dates
          />
          <Input
            label="Live Stock *"
            type="number"
            min="0"
            value={formData.live_stock}
            onChange={e => handleInputChange('live_stock', parseInt(e.target.value) || 0)}
            error={errors.live_stock}
            placeholder="0"
          />
          <Input
            label="Minimum Level"
            type="number"
            min="0"
            value={formData.minimum_level}
            onChange={e => handleInputChange('minimum_level', parseInt(e.target.value) || 0)}
            error={errors.minimum_level}
            placeholder="0"
          />
          <Input
            label="Maximum Level"
            type="number"
            min="0"
            value={formData.maximum_level}
            onChange={e => handleInputChange('maximum_level', parseInt(e.target.value) || 0)}
            error={errors.maximum_level}
            placeholder="0"
          />
          <Input
            label="Rate"
            type="number"
            min="0"
            step="0.01"
            value={formData.rate}
            onChange={e => handleInputChange('rate', parseFloat(e.target.value) || 0)}
            error={errors.rate}
            placeholder="0.00"
          />
          <Input
            label="MOQ"
            type="number"
            min="0"
            value={formData.moq}
            onChange={e => handleInputChange('moq', parseInt(e.target.value) || 0)}
            placeholder="Minimum Order Quantity"
          />
          <Input
            label="Lead Time{stock will be delivered by}(days)"
            type="number"
            min="0"
            value={formData.lead_time}
            onChange={e =>
              handleInputChange('lead_time', Math.ceil(parseFloat(e.target.value) || 0))
            }
            placeholder="Lead Time"
          />
          <Input
            label="Specification (max 50 words)"
            value={formData.specification}
            onChange={e => handleInputChange('specification', e.target.value)}
            error={errors.specification}
            placeholder="Specification"
          />
          <Input
            label="Image URL"
            value={formData.image}
            onChange={e => handleInputChange('image', e.target.value)}
            placeholder="Image URL"
          />
        </div>
        <div className="flex justify-end space-x-3 pt-6">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Add Stock
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddStockModal;

