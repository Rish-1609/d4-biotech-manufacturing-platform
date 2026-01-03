import React from 'react';
import { Lead } from '../../services/leadsService';
import Modal from '../ui/Modal';

interface LeadDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
}

const LeadDetailsModal: React.FC<LeadDetailsModalProps> = ({ isOpen, onClose, lead }) => {
  if (!lead) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Lead Details">
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Company Name</label>
            <p className="text-sm text-gray-900">{lead.company_name}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Contact Person</label>
            <p className="text-sm text-gray-900">{lead.contact_person}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <p className="text-sm text-gray-900">{lead.email}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Phone</label>
            <p className="text-sm text-gray-900">{lead.phone || 'Not provided'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Status</label>
            <p className="text-sm text-gray-900">{lead.status}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Score</label>
            <p className="text-sm text-gray-900">{lead.score}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Industry</label>
            <p className="text-sm text-gray-900">{lead.industry || 'Not specified'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Company Size</label>
            <p className="text-sm text-gray-900">{lead.company_size || 'Not specified'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Interest Level</label>
            <p className="text-sm text-gray-900">{lead.interest_level || 'Not specified'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Timeline</label>
            <p className="text-sm text-gray-900">{lead.interest_timeline || 'Not specified'}</p>
          </div>
        </div>

        {lead.products && lead.products.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Products of Interest</label>
            <div className="space-y-2">
              {lead.products.map((product, index) => (
                <div key={index} className="p-3 bg-gray-50 rounded-md">
                  <div className="font-medium">{product.product_name}</div>
                  <div className="text-sm text-gray-600">
                    Qty: {product.quantity} | Price: ₹{product.unit_price} | Total: ₹{product.total_amount}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {lead.notes && (
          <div>
            <label className="block text-sm font-medium text-gray-700">Notes</label>
            <p className="text-sm text-gray-900">{lead.notes}</p>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default LeadDetailsModal;
