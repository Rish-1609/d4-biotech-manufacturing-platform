import React, { useState, useEffect } from 'react';
import { Plus, Search, Filter, Eye, Edit, Trash2, Calendar, User, AlertTriangle } from 'lucide-react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface CAPARecord {
  capa_id: string;
  capa_number: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  assigned_to: string;
  target_completion_date: string;
  actual_completion_date?: string;
  description?: string;
  root_cause_analysis?: string;
  immediate_actions?: string;
  corrective_actions?: string;
  preventive_actions?: string;
  effectiveness_check?: string;
  verification_date?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

const CAPARecordsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'CORRECTIVE' | 'PREVENTIVE'>('CORRECTIVE');
  const [capaRecords, setCAPARecords] = useState<CAPARecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedCapa, setSelectedCapa] = useState<CAPARecord | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  const [capaForm, setCAPAForm] = useState({
    title: '',
    category: 'CORRECTIVE',
    priority: 'MEDIUM',
    assigned_to: '',
    target_completion_date: '',
    description: '',
    root_cause_analysis: '',
    immediate_actions: '',
    corrective_actions: '',
    preventive_actions: ''
  });

  useEffect(() => {
    loadCAPARecords();
  }, [activeTab]);

  const loadCAPARecords = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/qa-management/capa?category=${activeTab}`);
      if (res.data.success) {
        setCAPARecords(res.data.data);
      }
    } catch (error) {
      console.error('Error loading CAPA records:', error);
      toast.error('Failed to load CAPA records');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCapa = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const res = await api.post('/qa-management/capa', {
        ...capaForm,
        category: activeTab
      });
      if (res.data.success) {
        toast.success('CAPA record created successfully');
        setShowCreateModal(false);
        resetForm();
        loadCAPARecords();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create CAPA record');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEditCapa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCapa) return;
    
    setFormLoading(true);
    try {
      const res = await api.put(`/qa-management/capa/${selectedCapa.capa_id}`, capaForm);
      if (res.data.success) {
        toast.success('CAPA record updated successfully');
        setShowEditModal(false);
        resetForm();
        loadCAPARecords();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update CAPA record');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteCapa = async (capaId: string) => {
    if (!window.confirm('Are you sure you want to delete this CAPA record?')) return;
    
    try {
      const res = await api.delete(`/qa-management/capa/${capaId}`);
      if (res.data.success) {
        toast.success('CAPA record deleted successfully');
        loadCAPARecords();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to delete CAPA record');
    }
  };

  const resetForm = () => {
    setCAPAForm({
      title: '',
      category: 'CORRECTIVE',
      priority: 'MEDIUM',
      assigned_to: '',
      target_completion_date: '',
      description: '',
      root_cause_analysis: '',
      immediate_actions: '',
      corrective_actions: '',
      preventive_actions: ''
    });
    setSelectedCapa(null);
  };

  const openViewModal = (capa: CAPARecord) => {
    setSelectedCapa(capa);
    setShowViewModal(true);
  };

  const openEditModal = (capa: CAPARecord) => {
    setSelectedCapa(capa);
    setCAPAForm({
      title: capa.title,
      category: capa.category,
      priority: capa.priority,
      assigned_to: capa.assigned_to || '',
      target_completion_date: capa.target_completion_date ? new Date(capa.target_completion_date).toISOString().split('T')[0] : '',
      description: capa.description || '',
      root_cause_analysis: capa.root_cause_analysis || '',
      immediate_actions: capa.immediate_actions || '',
      corrective_actions: capa.corrective_actions || '',
      preventive_actions: capa.preventive_actions || ''
    });
    setShowEditModal(true);
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'CRITICAL': return <Badge variant="error">CRITICAL</Badge>;
      case 'HIGH': return <Badge variant="warning">HIGH</Badge>;
      case 'MEDIUM': return <Badge variant="primary">MEDIUM</Badge>;
      case 'LOW': return <Badge variant="neutral">LOW</Badge>;
      default: return <Badge variant="neutral">{priority}</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'OPEN': return <Badge variant="warning">OPEN</Badge>;
      case 'IN_PROGRESS': return <Badge variant="primary">IN PROGRESS</Badge>;
      case 'UNDER_REVIEW': return <Badge variant="neutral">UNDER REVIEW</Badge>;
      case 'CLOSED': return <Badge variant="success">CLOSED</Badge>;
      case 'CANCELLED': return <Badge variant="error">CANCELLED</Badge>;
      default: return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const filteredRecords = capaRecords.filter(record =>
    record.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    record.capa_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    record.assigned_to?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 text-black">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">CAPA Records</h1>
          <p className="text-gray-600">Corrective and Preventive Action Management</p>
        </div>
        <Button
          onClick={() => {
            setCAPAForm(prev => ({ ...prev, category: activeTab }));
            setShowCreateModal(true);
          }}
          className="bg-blue-600 hover:bg-blue-700"
        >
          <Plus className="h-4 w-4 mr-2" />
          New CAPA
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-lg w-fit">
        <button
          onClick={() => setActiveTab('CORRECTIVE')}
          className={`px-4 py-2 rounded-md font-medium text-sm transition-colors ${
            activeTab === 'CORRECTIVE'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Corrective Actions
        </button>
        <button
          onClick={() => setActiveTab('PREVENTIVE')}
          className={`px-4 py-2 rounded-md font-medium text-sm transition-colors ${
            activeTab === 'PREVENTIVE'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Preventive Actions
        </button>
      </div>

      {/* Search */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <input
            type="text"
            placeholder="Search CAPA records..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <Button variant="outline" size="sm">
          <Filter className="h-4 w-4 mr-2" />
          Export
        </Button>
      </div>

      {/* Table */}
      <div className="bg-white shadow-sm rounded-lg overflow-hidden">
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading CAPA records...</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left font-medium text-gray-900">CAPA DETAILS</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">ASSIGNED TO</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">DATES</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">PRIORITY</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">STATUS</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">CATEGORY</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredRecords.length > 0 ? (
                filteredRecords.map((capa) => (
                  <tr key={capa.capa_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{capa.capa_number}</div>
                      <div className="text-gray-600">{capa.title}</div>
                      <div className="text-xs text-gray-500">
                        {capa.description && capa.description.substring(0, 60)}
                        {capa.description && capa.description.length > 60 && '...'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-2 text-gray-400" />
                        <span className="text-gray-900">{capa.assigned_to || 'Unassigned'}</span>
                      </div>
                      <div className="text-xs text-gray-500">by {capa.created_by}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center text-gray-600 mb-1">
                        <Calendar className="h-4 w-4 mr-1" />
                        <span className="text-xs">Target: {new Date(capa.target_completion_date).toLocaleDateString()}</span>
                      </div>
                      {capa.actual_completion_date && (
                        <div className="text-xs text-green-600">
                          Completed: {new Date(capa.actual_completion_date).toLocaleDateString()}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {getPriorityBadge(capa.priority)}
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(capa.status)}
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={capa.category === 'CORRECTIVE' ? 'warning' : 'primary'}>
                        {capa.category}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => openViewModal(capa)}
                          className="text-blue-600 hover:text-blue-800 p-1"
                          title="View"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(capa)}
                          className="text-green-600 hover:text-green-800 p-1"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteCapa(capa.capa_id)}
                          className="text-red-600 hover:text-red-800 p-1"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                    No {activeTab.toLowerCase()} CAPA records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Create CAPA Modal */}
      {showCreateModal && (
        <Modal 
          isOpen={showCreateModal} 
          onClose={() => {
            setShowCreateModal(false);
            resetForm();
          }} 
          title="Create CAPA Record" 
          size="lg"
        >
          <form onSubmit={handleCreateCapa} className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <Input
                label="CAPA Number *"
                value="Auto-generated"
                disabled
                className="bg-gray-100"
                labelClassName="text-black"
              />
              <Select
                label="Category *"
                value={capaForm.category}
                onChange={(e) => setCAPAForm(f => ({ ...f, category: e.target.value }))}
                options={[
                  { value: 'CORRECTIVE', label: 'Corrective' },
                  { value: 'PREVENTIVE', label: 'Preventive' }
                ]}
                required
                labelClassName="text-black"
              />
              <Select
                label="Priority *"
                value={capaForm.priority}
                onChange={(e) => setCAPAForm(f => ({ ...f, priority: e.target.value }))}
                options={[
                  { value: 'LOW', label: 'Low' },
                  { value: 'MEDIUM', label: 'Medium' },
                  { value: 'HIGH', label: 'High' },
                  { value: 'CRITICAL', label: 'Critical' }
                ]}
                required
                labelClassName="text-black"
              />
            </div>
            
            <Input
              label="Title *"
              value={capaForm.title}
              onChange={(e) => setCAPAForm(f => ({ ...f, title: e.target.value }))}
              placeholder="Brief title describing the issue"
              required
              className="text-black"
              labelClassName="text-black"
            />

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Assigned To *"
                value={capaForm.assigned_to}
                onChange={(e) => setCAPAForm(f => ({ ...f, assigned_to: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="Target Completion Date *"
                type="date"
                value={capaForm.target_completion_date}
                onChange={(e) => setCAPAForm(f => ({ ...f, target_completion_date: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
            </div>

            <Input
              label="Description"
              value={capaForm.description}
              onChange={(e) => setCAPAForm(f => ({ ...f, description: e.target.value }))}
              textarea
              rows={3}
              placeholder="Detailed description of the issue requiring CAPA"
              className="text-black"
              labelClassName="text-black"
            />

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Immediate Corrective Actions"
                value={capaForm.immediate_actions}
                onChange={(e) => setCAPAForm(f => ({ ...f, immediate_actions: e.target.value }))}
                textarea
                rows={3}
                placeholder="Actions to address the immediate problem"
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="Preventive Actions"
                value={capaForm.preventive_actions}
                onChange={(e) => setCAPAForm(f => ({ ...f, preventive_actions: e.target.value }))}
                textarea
                rows={3}
                placeholder="Actions to prevent recurrence"
                className="text-black"
                labelClassName="text-black"
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => {
                  setShowCreateModal(false);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                className="bg-blue-600 hover:bg-blue-700" 
                loading={formLoading}
              >
                Create CAPA
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* View CAPA Modal */}
      {showViewModal && selectedCapa && (
        <Modal 
          isOpen={showViewModal} 
          onClose={() => setShowViewModal(false)} 
          title="CAPA Record Details" 
          size="lg"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <strong className="text-black">CAPA Number:</strong>
                <p className="text-gray-700">{selectedCapa.capa_number}</p>
              </div>
              <div>
                <strong className="text-black">Category:</strong>
                <p className="text-gray-700">{selectedCapa.category}</p>
              </div>
            </div>
            
            <div>
              <strong className="text-black">Title:</strong>
              <p className="text-gray-700">{selectedCapa.title}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <strong className="text-black">Priority:</strong>
                <p className="text-gray-700">{selectedCapa.priority}</p>
              </div>
              <div>
                <strong className="text-black">Status:</strong>
                <p className="text-gray-700">{selectedCapa.status}</p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <strong className="text-black">Assigned To:</strong>
                <p className="text-gray-700">{selectedCapa.assigned_to}</p>
              </div>
              <div>
                <strong className="text-black">Target Date:</strong>
                <p className="text-gray-700">{new Date(selectedCapa.target_completion_date).toLocaleDateString()}</p>
              </div>
            </div>
            
            {selectedCapa.description && (
              <div>
                <strong className="text-black">Description:</strong>
                <p className="text-gray-700">{selectedCapa.description}</p>
              </div>
            )}
            
            {selectedCapa.immediate_actions && (
              <div>
                <strong className="text-black">Immediate Actions:</strong>
                <p className="text-gray-700">{selectedCapa.immediate_actions}</p>
              </div>
            )}
            
            {selectedCapa.preventive_actions && (
              <div>
                <strong className="text-black">Preventive Actions:</strong>
                <p className="text-gray-700">{selectedCapa.preventive_actions}</p>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Edit CAPA Modal */}
      {showEditModal && selectedCapa && (
        <Modal 
          isOpen={showEditModal} 
          onClose={() => {
            setShowEditModal(false);
            resetForm();
          }} 
          title="Edit CAPA Record" 
          size="lg"
        >
          <form onSubmit={handleEditCapa} className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <Input
                label="CAPA Number"
                value={selectedCapa.capa_number}
                disabled
                className="bg-gray-100"
                labelClassName="text-black"
              />
              <Select
                label="Category *"
                value={capaForm.category}
                onChange={(e) => setCAPAForm(f => ({ ...f, category: e.target.value }))}
                options={[
                  { value: 'CORRECTIVE', label: 'Corrective' },
                  { value: 'PREVENTIVE', label: 'Preventive' }
                ]}
                required
                labelClassName="text-black"
              />
              <Select
                label="Priority *"
                value={capaForm.priority}
                onChange={(e) => setCAPAForm(f => ({ ...f, priority: e.target.value }))}
                options={[
                  { value: 'LOW', label: 'Low' },
                  { value: 'MEDIUM', label: 'Medium' },
                  { value: 'HIGH', label: 'High' },
                  { value: 'CRITICAL', label: 'Critical' }
                ]}
                required
                labelClassName="text-black"
              />
            </div>
            
            <Input
              label="Title *"
              value={capaForm.title}
              onChange={(e) => setCAPAForm(f => ({ ...f, title: e.target.value }))}
              required
              className="text-black"
              labelClassName="text-black"
            />

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Assigned To *"
                value={capaForm.assigned_to}
                onChange={(e) => setCAPAForm(f => ({ ...f, assigned_to: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="Target Completion Date *"
                type="date"
                value={capaForm.target_completion_date}
                onChange={(e) => setCAPAForm(f => ({ ...f, target_completion_date: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
            </div>

            <Input
              label="Description"
              value={capaForm.description}
              onChange={(e) => setCAPAForm(f => ({ ...f, description: e.target.value }))}
              textarea
              rows={3}
              className="text-black"
              labelClassName="text-black"
            />

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Immediate Corrective Actions"
                value={capaForm.immediate_actions}
                onChange={(e) => setCAPAForm(f => ({ ...f, immediate_actions: e.target.value }))}
                textarea
                rows={3}
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="Preventive Actions"
                value={capaForm.preventive_actions}
                onChange={(e) => setCAPAForm(f => ({ ...f, preventive_actions: e.target.value }))}
                textarea
                rows={3}
                className="text-black"
                labelClassName="text-black"
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => {
                  setShowEditModal(false);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                className="bg-green-600 hover:bg-green-700" 
                loading={formLoading}
              >
                Save Changes
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default CAPARecordsPage;
