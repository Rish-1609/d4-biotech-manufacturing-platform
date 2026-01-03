import React, { useState, useEffect } from 'react';
import { Plus, Calendar, AlertCircle, CheckCircle, Clock, Edit, Trash2, Filter } from 'lucide-react';
import NewControlModal from './NewControlModal';

interface RiskControl {
  control_id: string;
  risk_id?: string;
  control_description: string;
  control_type: string;
  frequency: string;
  owner?: string;
  effectiveness: string;
  last_performed?: string;
  next_due?: string;
  status: string;
  created_at: string;
  risk?: {
    risk_number: string;
    title: string;
    category: string;
  };
}

const RiskControls: React.FC = () => {
  const [controls, setControls] = useState<RiskControl[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewControlModal, setShowNewControlModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchControls();
  }, []);

  const fetchControls = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/risk/controls');
      const data = await response.json();
      if (data.success) {
        setControls(data.data);
      }
    } catch (error) {
      console.error('Error fetching controls:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteControl = async (controlId: string) => {
    if (!window.confirm('Are you sure you want to delete this control?')) return;

    try {
      const response = await fetch(`/api/risk/controls/${controlId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchControls();
      }
    } catch (error) {
      console.error('Error deleting control:', error);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
          <CheckCircle className="w-3 h-3 mr-1" />
          Active
        </span>;
      case 'INACTIVE':
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
          Inactive
        </span>;
      case 'PENDING':
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
          <Clock className="w-3 h-3 mr-1" />
          Pending
        </span>;
      default:
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
          {status}
        </span>;
    }
  };

  const getEffectivenessBadge = (effectiveness: string) => {
    switch (effectiveness) {
      case 'High':
        return <span className="px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800">High</span>;
      case 'Medium':
        return <span className="px-2 py-1 rounded text-xs font-medium bg-yellow-100 text-yellow-800">Medium</span>;
      case 'Low':
        return <span className="px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-800">Low</span>;
      default:
        return <span className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-800">{effectiveness}</span>;
    }
  };

  const isOverdue = (nextDue?: string) => {
    if (!nextDue) return false;
    return new Date(nextDue) < new Date();
  };

  const filteredControls = controls.filter(control => {
    if (filterStatus && control.status !== filterStatus) return false;
    if (filterType && control.control_type !== filterType) return false;
    if (searchTerm && !control.control_description.toLowerCase().includes(searchTerm.toLowerCase()) &&
        !control.owner?.toLowerCase().includes(searchTerm.toLowerCase()) &&
        !control.risk?.risk_number.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header and Filters */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Risk Controls</h3>
          <p className="text-sm text-gray-600">Monitor and manage risk control activities</p>
        </div>
        <button
          onClick={() => setShowNewControlModal(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Add Control</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative">
          <input
            type="text"
            placeholder="Search controls..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-3 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="PENDING">Pending</option>
        </select>

        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Types</option>
          <option value="Detective">Detective</option>
          <option value="Preventive">Preventive</option>
          <option value="Corrective">Corrective</option>
        </select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center">
            <CheckCircle className="h-8 w-8 text-green-600" />
            <div className="ml-3">
              <div className="text-2xl font-bold text-gray-900">
                {controls.filter(c => c.status === 'ACTIVE').length}
              </div>
              <div className="text-sm text-gray-600">Active Controls</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center">
            <AlertCircle className="h-8 w-8 text-red-600" />
            <div className="ml-3">
              <div className="text-2xl font-bold text-gray-900">
                {controls.filter(c => c.next_due && isOverdue(c.next_due)).length}
              </div>
              <div className="text-sm text-gray-600">Overdue</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center">
            <Calendar className="h-8 w-8 text-blue-600" />
            <div className="ml-3">
              <div className="text-2xl font-bold text-gray-900">
                {controls.filter(c => c.next_due && new Date(c.next_due) <= new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)).length}
              </div>
              <div className="text-sm text-gray-600">Due This Week</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center">
            <Clock className="h-8 w-8 text-yellow-600" />
            <div className="ml-3">
              <div className="text-2xl font-bold text-gray-900">
                {controls.filter(c => c.status === 'PENDING').length}
              </div>
              <div className="text-sm text-gray-600">Pending</div>
            </div>
          </div>
        </div>
      </div>

      {/* Controls Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left font-medium text-gray-900">Control Description</th>
              <th className="px-6 py-3 text-left font-medium text-gray-900">Related Risk</th>
              <th className="px-6 py-3 text-left font-medium text-gray-900">Type</th>
              <th className="px-6 py-3 text-left font-medium text-gray-900">Frequency</th>
              <th className="px-6 py-3 text-left font-medium text-gray-900">Owner</th>
              <th className="px-6 py-3 text-left font-medium text-gray-900">Effectiveness</th>
              <th className="px-6 py-3 text-left font-medium text-gray-900">Last Performed</th>
              <th className="px-6 py-3 text-left font-medium text-gray-900">Next Due</th>
              <th className="px-6 py-3 text-left font-medium text-gray-900">Status</th>
              <th className="px-6 py-3 text-left font-medium text-gray-900">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredControls.length > 0 ? (
              filteredControls.map((control) => (
                <tr key={control.control_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="font-medium text-gray-900">{control.control_description}</div>
                  </td>
                  <td className="px-6 py-4">
                    {control.risk ? (
                      <div>
                        <div className="font-medium text-blue-600">{control.risk.risk_number}</div>
                        <div className="text-xs text-gray-500">{control.risk.title}</div>
                      </div>
                    ) : (
                      <span className="text-gray-400">No risk linked</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      control.control_type === 'Preventive' ? 'bg-green-100 text-green-800' :
                      control.control_type === 'Detective' ? 'bg-blue-100 text-blue-800' :
                      'bg-orange-100 text-orange-800'
                    }`}>
                      {control.control_type}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-600">{control.frequency}</td>
                  <td className="px-6 py-4 text-gray-600">{control.owner || 'Unassigned'}</td>
                  <td className="px-6 py-4">
                    {getEffectivenessBadge(control.effectiveness)}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {control.last_performed ? 
                      new Date(control.last_performed).toLocaleDateString() : 
                      'Never'
                    }
                  </td>
                  <td className="px-6 py-4">
                    {control.next_due ? (
                      <div className={`text-sm ${isOverdue(control.next_due) ? 'text-red-600 font-medium' : 'text-gray-600'}`}>
                        {new Date(control.next_due).toLocaleDateString()}
                        {isOverdue(control.next_due) && (
                          <div className="flex items-center mt-1">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            <span className="text-xs">Overdue</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-gray-400">Not scheduled</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {getStatusBadge(control.status)}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <button
                        title="Edit Control"
                        className="text-blue-600 hover:text-blue-800 p-1"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        title="Delete Control"
                        onClick={() => handleDeleteControl(control.control_id)}
                        className="text-red-600 hover:text-red-800 p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={10} className="px-6 py-8 text-center text-gray-500">
                  No controls found. Click "Add Control" to create your first control.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* New Control Modal */}
      {showNewControlModal && (
        <NewControlModal
          isOpen={showNewControlModal}
          onClose={() => setShowNewControlModal(false)}
          onSuccess={() => {
            setShowNewControlModal(false);
            fetchControls();
          }}
        />
      )}
    </div>
  );
};

export default RiskControls;
