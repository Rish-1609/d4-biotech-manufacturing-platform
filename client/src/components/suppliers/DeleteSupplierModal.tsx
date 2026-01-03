import React, { useState } from 'react';
import { supplierService, Supplier } from '../../services/supplierService';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import toast from 'react-hot-toast';

interface DeleteSupplierModalProps {
  isOpen: boolean;
  onClose: () => void;
  supplier: Supplier | null;
  onSupplierDeleted: () => void;
}

const DeleteSupplierModal: React.FC<DeleteSupplierModalProps> = ({
  isOpen,
  onClose,
  supplier,
  onSupplierDeleted,
}) => {
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplier) {
      return;
    }
    setLoading(true);
    try {
      await supplierService.deleteSupplier(supplier.supplier_id);
      toast.success('Supplier Deleted successfully');
      onSupplierDeleted();
      handleClose();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to Delete supplier');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setErrors({});
    onClose();
  };

  if (!supplier) return null;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Delete Supplier" size="lg">
  <form onSubmit={handleSubmit} className="space-y-6">
    <div className="text-center py-4">
      <p className="text-lg font-medium text-gray-900 mb-2">
        Are you sure you want to delete this supplier?
      </p>
      <p className="text-sm text-gray-600">
        This action cannot be undone.
      </p>
    </div>
    
    <div className="flex justify-end space-x-3 pt-6">
      <Button type="button" variant="outline" onClick={handleClose}>
        Cancel
      </Button>
      <Button type="submit" variant="danger" loading={loading}>
        Delete Supplier
      </Button>
    </div>
  </form>
</Modal>
  );
};

export default DeleteSupplierModal;