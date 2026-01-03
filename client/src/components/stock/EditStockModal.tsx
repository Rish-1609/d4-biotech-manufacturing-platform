import React, { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';
import toast from 'react-hot-toast';
import { StockItem, stockService } from '../../services/stockService';

interface EditStockModalProps {
  isOpen: boolean;
  onClose: () => void;
  stockItem: StockItem | null;
  onStockUpdated: () => void;
}

const EditStockModal: React.FC<EditStockModalProps> = ({
  isOpen,
  onClose,
  stockItem,
  onStockUpdated,
}) => {
  const [formData, setFormData] = useState({
    batch_no: '',
    live_stock: 0,
    uom: '',
    expiry: '',
    minimum_level: 0,
    maximum_level: 0,
    rate: 0,
    raw_material_id: '',
    location_id: '',
    image: '',
    moq: 0,
    specification: '',
    lead_time: 0,
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (stockItem) {
      setFormData({
        batch_no: stockItem.batch_no,
        live_stock: stockItem.live_stock,
        uom: stockItem.uom,
        expiry: stockItem.expiry ? stockItem.expiry.substring(0, 10) : '',
        minimum_level: stockItem.minimum_level,
        maximum_level: stockItem.maximum_level,
        rate: stockItem.rate,
        raw_material_id: stockItem.raw_material_id,
        location_id: stockItem.location_id,
        image: stockItem.image || '',
        moq: stockItem.moq || 0,
        specification: stockItem.specification || '',
        lead_time: stockItem.lead_time || 0,
      });
    }
  }, [stockItem]);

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
    if (!formData.batch_no) newErrors.batch_no = 'Batch number is required';
    if (!formData.uom) newErrors.uom = 'Unit of measure is required';
    if (formData.live_stock < 0) newErrors.live_stock = 'Stock cannot be negative';
    if (formData.minimum_level < 0) newErrors.minimum_level = 'Minimum level cannot be negative';
    if (formData.maximum_level < formData.minimum_level) newErrors.maximum_level = 'Maximum must be >= minimum';
    if (formData.rate < 0) newErrors.rate = 'Rate cannot be negative';
    // Specification max 50 words
    if (formData.specification && formData.specification.trim().split(/\s+/).length > 50) {
      newErrors.specification = 'Specification must be at most 50 words';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockItem || !validateForm()) return;
    setLoading(true);
    try {
      await stockService.updateStock(stockItem.stock_id, formData);
      toast.success('Stock item updated successfully');
      onStockUpdated();
      handleClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update stock item');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setErrors({});
    onClose();
  };

  if (!stockItem) return null;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Edit Stock Item" size="lg">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-black">
          <Input
            label="Item ID"
            value={stockItem?.item_id || ''}
            disabled
            placeholder="Item ID"
          />
          <Input
            label="Item Name"
            value={stockItem?.raw_material.name || ''}
            disabled
            placeholder="Item Name"
          />
          <Input
            label="Category"
            value={stockItem?.category || ''}
            disabled
            placeholder="Category"
          />
          <Input
            label="Type"
            value={stockItem?.type || ''}
            disabled
            placeholder="Type"
          />
          <Input
            label="Supplier Name"
            value={stockItem?.supplier_name || ''}
            disabled
            placeholder="Supplier Name"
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
            label="UOM"
            value={formData.uom}
            onChange={e => handleInputChange('uom', e.target.value)}
            placeholder="Unit of Measure"
          />
          <Input
            label="Lead Time (days)"
            type="number"
            min="0"
            value={formData.lead_time}
            onChange={e => handleInputChange('lead_time', parseFloat(e.target.value) || 0)}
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
          <Input
            label="Warehouse"
            value={stockItem?.warehouse.name || ''}
            disabled
            placeholder="Warehouse"
          />
          <Input
            label="Batch Number *"
            value={formData.batch_no}
            onChange={e => handleInputChange('batch_no', e.target.value)}
            error={errors.batch_no}
            placeholder="Batch number"
          />
          <Input
            label="Expiry Date"
            type="date"
            value={formData.expiry}
            onChange={e => handleInputChange('expiry', e.target.value)}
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
        </div>
        <div className="flex justify-end space-x-3 pt-6">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Update Stock
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default EditStockModal;

