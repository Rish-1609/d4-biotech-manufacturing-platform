import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Modal from '../ui/Modal';
import AttachmentUploader from './AttachmentUploader';
import { apBillsService } from '../../services/apService';
import { attachmentService } from '../../services/attachmentService';

interface BillModalProps {
  isOpen: boolean;
  isEditing: boolean;
  bill?: any;
  onClose: () => void;
  onSave: () => void;
}

export default function BillModal({
  isOpen,
  isEditing,
  bill,
  onClose,
  onSave,
}: BillModalProps) {
  const [loading, setLoading] = useState(false);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    bill_number: '',
    bill_date: new Date().toISOString().split('T')[0],
    due_date: '',
    vendor_name: '',
    vendor_email: '',
    vendor_phone: '',
    bill_amount: '',
    tax_amount: '0',
    discount_amount: '0',
    total_amount: '',
    status: 'DRAFT',
    payment_status: 'UNPAID',
    purchase_order_number: '',
    description: '',
    notes: '',
  });

  useEffect(() => {
    if (isEditing && bill) {
      setFormData({
        bill_number: bill.bill_number || '',
        bill_date: bill.bill_date?.split('T')[0] || '',
        due_date: bill.due_date?.split('T')[0] || '',
        vendor_name: bill.vendor_name || '',
        vendor_email: bill.vendor_email || '',
        vendor_phone: bill.vendor_phone || '',
        bill_amount: bill.bill_amount || '',
        tax_amount: bill.tax_amount || '0',
        discount_amount: bill.discount_amount || '0',
        total_amount: bill.total_amount || '',
        status: bill.status || 'DRAFT',
        payment_status: bill.payment_status || 'UNPAID',
        purchase_order_number: bill.purchase_order_number || '',
        description: bill.description || '',
        notes: bill.notes || '',
      });
      loadAttachments(bill.purchase_bill_id);
    }
  }, [isEditing, bill]);

  const loadAttachments = async (billId: string) => {
    try {
      const response = await attachmentService.getByDocument('PURCHASE_BILL', billId);
      if (response.success) {
        setAttachments(response.data);
      }
    } catch (error) {
      console.error('Error loading attachments:', error);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const updated = { ...prev, [name]: value };

      // Auto-calculate total if amounts change
      if (['bill_amount', 'tax_amount', 'discount_amount'].includes(name)) {
        const base = parseFloat(updated.bill_amount || '0');
        const tax = parseFloat(updated.tax_amount || '0');
        const discount = parseFloat(updated.discount_amount || '0');
        updated.total_amount = Math.max(0, base + tax - discount).toString();
      }

      return updated;
    });
  };

  const validateForm = () => {
    if (!formData.bill_number.trim()) {
      toast.error('Bill number is required');
      return false;
    }
    if (!formData.vendor_name.trim()) {
      toast.error('Vendor name is required');
      return false;
    }
    if (!formData.bill_amount || parseFloat(formData.bill_amount) <= 0) {
      toast.error('Bill amount must be greater than 0');
      return false;
    }
    if (!formData.due_date) {
      toast.error('Due date is required');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const submitData = {
        ...formData,
        bill_amount: parseFloat(formData.bill_amount),
        tax_amount: parseFloat(formData.tax_amount) || 0,
        discount_amount: parseFloat(formData.discount_amount) || 0,
        total_amount: parseFloat(formData.total_amount),
        amount_due: parseFloat(formData.total_amount),
      };

      if (isEditing && bill) {
        await apBillsService.update(bill.purchase_bill_id, submitData);
        toast.success('Bill updated successfully');
      } else {
        await apBillsService.create(submitData);
        toast.success('Bill created successfully');
      }

      onSave();
      handleClose();
    } catch (error: any) {
      console.error('Submit error:', error);
      toast.error(error.response?.data?.message || 'Failed to save bill');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      bill_number: '',
      bill_date: new Date().toISOString().split('T')[0],
      due_date: '',
      vendor_name: '',
      vendor_email: '',
      vendor_phone: '',
      bill_amount: '',
      tax_amount: '0',
      discount_amount: '0',
      total_amount: '',
      status: 'DRAFT',
      payment_status: 'UNPAID',
      purchase_order_number: '',
      description: '',
      notes: '',
    });
    setAttachments([]);
    onClose();
  };

  const handleUploadSuccess = (attachment: any) => {
    setAttachments(prev => [...prev, attachment]);
  };

  const handleDeleteSuccess = (attachmentId: string) => {
    setAttachments(prev => prev.filter(a => a.attachment_id !== attachmentId));
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={isEditing ? 'Edit Bill' : 'Create Bill'}>
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Basic Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Bill Number"
              name="bill_number"
              value={formData.bill_number}
              onChange={handleInputChange}
              required
              disabled={isEditing}
            />
            <Input
              label="Bill Date"
              name="bill_date"
              type="date"
              value={formData.bill_date}
              onChange={handleInputChange}
              required
            />
          </div>
        </div>

        {/* Vendor Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Vendor Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Vendor Name"
              name="vendor_name"
              value={formData.vendor_name}
              onChange={handleInputChange}
              required
            />
            <Input
              label="Vendor Email"
              name="vendor_email"
              type="email"
              value={formData.vendor_email}
              onChange={handleInputChange}
            />
            <Input
              label="Vendor Phone"
              name="vendor_phone"
              value={formData.vendor_phone}
              onChange={handleInputChange}
            />
            <Input
              label="Purchase Order Number"
              name="purchase_order_number"
              value={formData.purchase_order_number}
              onChange={handleInputChange}
            />
          </div>
        </div>

        {/* Amount Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Amount Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Bill Amount (₹)"
              name="bill_amount"
              type="number"
              step="0.01"
              value={formData.bill_amount}
              onChange={handleInputChange}
              required
            />
            <Input
              label="Tax Amount (₹)"
              name="tax_amount"
              type="number"
              step="0.01"
              value={formData.tax_amount}
              onChange={handleInputChange}
            />
            <Input
              label="Discount Amount (₹)"
              name="discount_amount"
              type="number"
              step="0.01"
              value={formData.discount_amount}
              onChange={handleInputChange}
            />
            <Input
              label="Total Amount (₹)"
              name="total_amount"
              type="number"
              step="0.01"
              value={formData.total_amount}
              onChange={handleInputChange}
              disabled
              className="bg-gray-100"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Due Date"
              name="due_date"
              type="date"
              value={formData.due_date}
              onChange={handleInputChange}
              required
            />
            <Select
              label="Status"
              name="status"
              value={formData.status}
              onChange={handleInputChange}
              options={[
                { value: 'DRAFT', label: 'Draft' },
                { value: 'RECEIVED', label: 'Received' },
                { value: 'APPROVED', label: 'Approved' },
                { value: 'PAID', label: 'Paid' },
                { value: 'PARTIALLY_PAID', label: 'Partially Paid' },
                { value: 'OVERDUE', label: 'Overdue' },
                { value: 'REJECTED', label: 'Rejected' },
              ]}
            />
          </div>
        </div>

        {/* Additional Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Additional Information</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Bill description..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notes
              </label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Additional notes..."
              />
            </div>
          </div>
        </div>

        {/* Attachments */}
        {isEditing && bill && (
          <AttachmentUploader
            documentType="PURCHASE_BILL"
            documentId={bill.purchase_bill_id}
            attachments={attachments}
            onUploadSuccess={handleUploadSuccess}
            onDeleteSuccess={handleDeleteSuccess}
          />
        )}

        {/* Form Actions */}
        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button
            type="button"
            onClick={handleClose}
            variant="secondary"
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={loading}
            loading={loading}
          >
            {isEditing ? 'Update Bill' : 'Create Bill'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
