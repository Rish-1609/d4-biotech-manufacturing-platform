import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Modal from '../ui/Modal';
import AttachmentUploader from './AttachmentUploader';
import { arInvoicesService } from '../../services/arService';
import { attachmentService } from '../../services/attachmentService';

interface InvoiceModalProps {
  isOpen: boolean;
  isEditing: boolean;
  invoice?: any;
  onClose: () => void;
  onSave: () => void;
}

export default function InvoiceModal({
  isOpen,
  isEditing,
  invoice,
  onClose,
  onSave,
}: InvoiceModalProps) {
  const [loading, setLoading] = useState(false);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    invoice_number: '',
    invoice_date: new Date().toISOString().split('T')[0],
    due_date: '',
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    invoice_amount: '',
    tax_amount: '0',
    discount_amount: '0',
    total_amount: '',
    status: 'DRAFT',
    payment_status: 'UNPAID',
    description: '',
    notes: '',
  });

  useEffect(() => {
    if (isEditing && invoice) {
      setFormData({
        invoice_number: invoice.invoice_number || '',
        invoice_date: invoice.invoice_date?.split('T')[0] || '',
        due_date: invoice.due_date?.split('T')[0] || '',
        customer_name: invoice.customer_name || '',
        customer_email: invoice.customer_email || '',
        customer_phone: invoice.customer_phone || '',
        invoice_amount: invoice.invoice_amount || '',
        tax_amount: invoice.tax_amount || '0',
        discount_amount: invoice.discount_amount || '0',
        total_amount: invoice.total_amount || '',
        status: invoice.status || 'DRAFT',
        payment_status: invoice.payment_status || 'UNPAID',
        description: invoice.description || '',
        notes: invoice.notes || '',
      });
      loadAttachments(invoice.sales_invoice_id);
    }
  }, [isEditing, invoice]);

  const loadAttachments = async (invoiceId: string) => {
    try {
      const response = await attachmentService.getByDocument('SALES_INVOICE', invoiceId);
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
      if (['invoice_amount', 'tax_amount', 'discount_amount'].includes(name)) {
        const base = parseFloat(updated.invoice_amount || '0');
        const tax = parseFloat(updated.tax_amount || '0');
        const discount = parseFloat(updated.discount_amount || '0');
        updated.total_amount = Math.max(0, base + tax - discount).toString();
      }

      return updated;
    });
  };

  const validateForm = () => {
    if (!formData.invoice_number.trim()) {
      toast.error('Invoice number is required');
      return false;
    }
    if (!formData.customer_name.trim()) {
      toast.error('Customer name is required');
      return false;
    }
    if (!formData.invoice_amount || parseFloat(formData.invoice_amount) <= 0) {
      toast.error('Invoice amount must be greater than 0');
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
        invoice_amount: parseFloat(formData.invoice_amount),
        tax_amount: parseFloat(formData.tax_amount) || 0,
        discount_amount: parseFloat(formData.discount_amount) || 0,
        total_amount: parseFloat(formData.total_amount),
        amount_due: parseFloat(formData.total_amount),
      };

      if (isEditing && invoice) {
        await arInvoicesService.update(invoice.sales_invoice_id, submitData);
        toast.success('Invoice updated successfully');
      } else {
        await arInvoicesService.create(submitData);
        toast.success('Invoice created successfully');
      }

      onSave();
      handleClose();
    } catch (error: any) {
      console.error('Submit error:', error);
      toast.error(error.response?.data?.message || 'Failed to save invoice');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      invoice_number: '',
      invoice_date: new Date().toISOString().split('T')[0],
      due_date: '',
      customer_name: '',
      customer_email: '',
      customer_phone: '',
      invoice_amount: '',
      tax_amount: '0',
      discount_amount: '0',
      total_amount: '',
      status: 'DRAFT',
      payment_status: 'UNPAID',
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
    <Modal isOpen={isOpen} onClose={handleClose} title={isEditing ? 'Edit Invoice' : 'Create Invoice'}>
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Basic Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Invoice Number"
              name="invoice_number"
              value={formData.invoice_number}
              onChange={handleInputChange}
              required
              disabled={isEditing}
            />
            <Input
              label="Invoice Date"
              name="invoice_date"
              type="date"
              value={formData.invoice_date}
              onChange={handleInputChange}
              required
            />
          </div>
        </div>

        {/* Customer Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Customer Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Customer Name"
              name="customer_name"
              value={formData.customer_name}
              onChange={handleInputChange}
              required
            />
            <Input
              label="Customer Email"
              name="customer_email"
              type="email"
              value={formData.customer_email}
              onChange={handleInputChange}
            />
            <Input
              label="Customer Phone"
              name="customer_phone"
              value={formData.customer_phone}
              onChange={handleInputChange}
            />
          </div>
        </div>

        {/* Amount Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Amount Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Invoice Amount (₹)"
              name="invoice_amount"
              type="number"
              step="0.01"
              value={formData.invoice_amount}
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
                { value: 'SENT', label: 'Sent' },
                { value: 'VIEWED', label: 'Viewed' },
                { value: 'PAID', label: 'Paid' },
                { value: 'PARTIALLY_PAID', label: 'Partially Paid' },
                { value: 'OVERDUE', label: 'Overdue' },
                { value: 'CANCELLED', label: 'Cancelled' },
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
                placeholder="Invoice description..."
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
        {isEditing && invoice && (
          <AttachmentUploader
            documentType="SALES_INVOICE"
            documentId={invoice.sales_invoice_id}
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
            {isEditing ? 'Update Invoice' : 'Create Invoice'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
