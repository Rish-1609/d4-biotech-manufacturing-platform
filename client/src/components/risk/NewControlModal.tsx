import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';

interface NewControlModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface Risk {
  risk_id: string;
  risk_number: string;
  title: string;
}

const NewControlModal: React.FC<NewControlModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    risk_id: '',
    control_description: '',
    control_type: 'Preventive',
    frequency: 'Monthly',
    owner: '',
    effectiveness: 'Medium',
    next_due: ''
  });
  const [loading, setLoading] = useState(false);
  const [risks, setRisks] = useState<Risk[]>([]);

  useEffect(() => {
    if (isOpen) {
      fetchRisks();
    }
  }, [isOpen]);

  const fetchRisks = async () => {
    try {
      const response = await fetch('/api/risk/risks');
      const data = await response.json();
      if (data.success) {
        setRisks(data.data);
      }
    } catch (error) {
      console.error('Error fetching risks:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch('/api/risk/controls', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...formData,
          risk_id: formData.risk_id || null,
          next_due: formData.next_due ? new Date(formData.next_due).toISOString() : null
        })
      });

      if (response.ok) {
        onSuccess();
        setFormData({
          risk_id: '',
          control_description: '',
          control_type: 'Preventive',
          frequency: 'Monthly',
          owner: '',
          effectiveness: 'Medium',
          next_due: ''
        });
      }
    } catch (error) {
      console.error('Error creating control:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Add New Control</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Related Risk */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Related Risk (Optional)
            </label>
            <select
              value={formData.risk_id}
              onChange={(e) => setFormData(prev => ({ ...prev, risk_id: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Select a risk (optional)</option>
              {risks.map(risk => (
                <option key={risk.risk_id} value={risk.risk_id}>
                  {risk.risk_number} - {risk.title}
                </option>
              ))}
            </select>
          </div>

          {/* Control Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Control Description *
            </label>
            <textarea
              required
              rows={3}
              value={formData.control_description}
              onChange={(e) => setFormData(prev => ({ ...prev, control_description: e.target.value }))}
              placeholder="Describe the control activity..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Control Type and Frequency */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Control Type *
              </label>
              <select
                required
                value={formData.control_type}
                onChange={(e) => setFormData(prev => ({ ...prev, control_type: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="Preventive">Preventive</option>
                <option value="Detective">Detective</option>
                <option value="Corrective">Corrective</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Frequency *
              </label>
              <select
                required
                value={formData.frequency}
                onChange={(e) => setFormData(prev => ({ ...prev, frequency: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Annually">Annually</option>
                <option value="Ad-hoc">Ad-hoc</option>
              </select>
            </div>
          </div>

          {/* Owner and Effectiveness */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Owner
              </label>
              <input
                type="text"
                value={formData.owner}
                onChange={(e) => setFormData(prev => ({ ...prev, owner: e.target.value }))}
                placeholder="Assign responsible person"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Effectiveness *
              </label>
              <select
                required
                value={formData.effectiveness}
                onChange={(e) => setFormData(prev => ({ ...prev, effectiveness: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          {/* Next Due Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Next Due Date
            </label>
            <input
              type="date"
              value={formData.next_due}
              onChange={(e) => setFormData(prev => ({ ...prev, next_due: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center"
            >
              {loading && (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              )}
              Create Control
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewControlModal;
