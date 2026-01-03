import React, { useState } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Button from '../ui/Button';
import { ProcurementItem } from '../../services/procurementService';
import procurementService from '../../services/procurementService';
import toast from 'react-hot-toast';

interface AddInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  poItem: ProcurementItem | null;
  onInvoiceAdded: () => void;
}

const AddInvoiceModal: React.FC<AddInvoiceModalProps> = ({
  isOpen,
  onClose,
  poItem,
  onInvoiceAdded
}) => {
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [gstAmount, setGstAmount] = useState('0');
  const [totalAmount, setTotalAmount] = useState('');
  const [invoiceDate, setInvoiceDate] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  // Calculate total when amount or gst changes
  const calculateTotal = (baseAmount: string, gst: string) => {
    const base = parseFloat(baseAmount) || 0;
    const gstValue = parseFloat(gst) || 0;
    return (base + gstValue).toFixed(2);
  };

  // Handle amount change
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newAmount = e.target.value;
    setAmount(newAmount);
    setTotalAmount(calculateTotal(newAmount, gstAmount));
  };

  // Handle GST amount change
  const handleGSTChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newGST = e.target.value;
    setGstAmount(newGST);
    setTotalAmount(calculateTotal(amount, newGST));
  };

  // Handle file input change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  // Reset the form
  const resetForm = () => {
    setInvoiceNumber('');
    setAmount('');
    setGstAmount('0');
    setTotalAmount('');
    setInvoiceDate('');
    setFile(null);
  };

  // Submit form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!poItem) return;
    
    // Validation
    if (!invoiceNumber.trim()) {
      toast.error('Invoice number is required');
      return;
    }
    
    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Amount must be greater than 0');
      return;
    }
    
    if (!totalAmount || parseFloat(totalAmount) <= 0) {
      toast.error('Total amount must be greater than 0');
      return;
    }
    
    setLoading(true);
    try {
      await procurementService.createInvoice(poItem.po_id, {
        invoice_number: invoiceNumber.trim(),
        amount: parseFloat(amount),
        gst_amount: parseFloat(gstAmount || '0'),
        total_amount: parseFloat(totalAmount),
        invoice_date: invoiceDate ? new Date(invoiceDate) : undefined,
        file_attachment: file || undefined
      });
      
      toast.success('Invoice added successfully');
      resetForm();
      onInvoiceAdded();
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to add invoice');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Invoice"
      size="md"
    >
      {poItem && (
        <div className="mb-4 bg-gray-50 p-4 rounded">
          <div className="grid grid-cols-2 gap-2 text-sm text-black">
            <div><span className="font-medium">PO Number:</span> {poItem.po_number}</div>
            <div><span className="font-medium">Supplier:</span> {poItem.supplier_name}</div>
            <div><span className="font-medium">Item:</span> {poItem.item_name}</div>
            <div><span className="font-medium">PO Amount:</span> ₹{poItem.po_amount.toLocaleString()}</div>
          </div>
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Invoice Number *"
          value={invoiceNumber}
          onChange={(e) => setInvoiceNumber(e.target.value)}
          required
        />
        
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Amount (₹) *"
            type="number"
            value={amount}
            onChange={handleAmountChange}
            min="0"
            step="0.01"
            required
          />
          
          <Input
            label="GST Amount (₹)"
            type="number"
            value={gstAmount}
            onChange={handleGSTChange}
            min="0"
            step="0.01"
          />
        </div>
        
        <Input
          label="Total Amount (₹) *"
          type="number"
          value={totalAmount}
          onChange={(e) => setTotalAmount(e.target.value)}
          min="0"
          step="0.01"
          required
        />
        
        <Input
          label="Invoice Date"
          type="date"
          value={invoiceDate}
          onChange={(e) => setInvoiceDate(e.target.value)}
        />
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Attach Invoice (PDF)
          </label>
          <input
            type="file"
            accept=".pdf"
            onChange={handleFileChange}
            className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
          />
        </div>
        
        <div className="flex justify-end space-x-2 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            loading={loading}
          >
            Add Invoice
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddInvoiceModal;
