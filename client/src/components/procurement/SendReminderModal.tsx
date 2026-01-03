import React, { useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { ProcurementItem } from '../../services/procurementService';
import procurementService from '../../services/procurementService';
import toast from 'react-hot-toast';

interface SendReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
  poItem: ProcurementItem | null;
}

const SendReminderModal: React.FC<SendReminderModalProps> = ({
  isOpen,
  onClose,
  poItem
}) => {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!poItem) return;
    
    setLoading(true);
    try {
      const res = await procurementService.sendReminder(poItem.po_id, { message });
      
      if (res.success) {
        toast.success(`Reminder sent to ${res.recipients.length} recipient(s)`);
        setMessage('');
        onClose();
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to send reminder');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Send PO Reminder"
      size="md"
    >
      {poItem && (
        <div className="mb-4 bg-gray-50 p-4 rounded">
          <div className="grid grid-cols-2 gap-2 text-sm text-black">
            <div><span className="font-medium">PO Number:</span> {poItem.po_number}</div>
            <div><span className="font-medium">Supplier:</span> {poItem.supplier_name}</div>
            <div><span className="font-medium">Item:</span> {poItem.item_name}</div>
            <div><span className="font-medium">Status:</span> {poItem.status}</div>
            <div><span className="font-medium">Ordered:</span> {poItem.qty_ordered}</div>
            <div><span className="font-medium">Delivered:</span> {poItem.qty_delivered}</div>
            <div className="col-span-2"><span className="font-medium">Delivery Date:</span> {new Date(poItem.delivery_date).toLocaleDateString()}</div>
          </div>
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Additional Message (Optional)
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            rows={4}
            placeholder="Enter any specific instructions or questions for the supplier..."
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
            Send Reminder
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default SendReminderModal;
