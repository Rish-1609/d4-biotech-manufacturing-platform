import React, { useState, useEffect } from 'react';
import { 
  ChevronDown, 
  ChevronRight, 
  Plus, 
  Edit, 
  FileText, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  User,
  Calendar,
  Package
} from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';
import api from '../../services/api';

interface QABatch {
  batch_id: string;
  batch_number: string;
  production_order_id: string;
  product_name: string;
  batch_size: number;
  manufacturing_date: string;
  qa_manager?: string;
  overall_progress: number;
  status: string;
  certificate_status: string;
  created_at: string;
  production_order: {
    order_number: string;
    customer_name: string;
    finished_good: {
      product_name: string;
    };
  };
  workflow_steps: WorkflowStep[];
}

interface WorkflowStep {
  step_id: string;
  step_name: string;
  category: string;
  assigned_to?: string;
  assigned_team?: string;
  status: string;
  findings?: string;
  evidence?: string;
  estimated_hours: number;
  due_date?: string;
  required_actions?: string;
  order_index: number;
  is_custom: boolean;
  approval_required: boolean;
  reviewed_by?: string;
  created_at: string;
}

const QABatchReleasePage: React.FC = () => {
  const [batches, setBatches] = useState<QABatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedBatches, setExpandedBatches] = useState<string[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<QABatch | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showStepModal, setShowStepModal] = useState(false);
  const [showStepEditModal, setShowStepEditModal] = useState(false);
  const [selectedStep, setSelectedStep] = useState<WorkflowStep | null>(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  // Add state for available production orders
  const [availableOrders, setAvailableOrders] = useState<any[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    fetchBatches();
    fetchAvailableOrders();
  }, [statusFilter]);

  const fetchBatches = async () => {
    try {
      setLoading(true);
      const params = statusFilter !== 'ALL' ? { status: statusFilter } : {};
      const response = await api.get('/qa-batch-release', { params });
      setBatches(response.data.data);
    } catch (error) {
      console.error('Error fetching batches:', error);
      toast.error('Failed to fetch QA batches');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableOrders = async () => {
    try {
      const response = await api.get('/qa-batch-release/available-production-orders');
      setAvailableOrders(response.data.data || []);
    } catch (error) {
      console.error('Error fetching available orders:', error);
    }
  };

  const toggleBatchExpansion = (batchId: string) => {
    setExpandedBatches(prev =>
      prev.includes(batchId)
        ? prev.filter(id => id !== batchId)
        : [...prev, batchId]
    );
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PASS':
        return <CheckCircle className="h-5 w-5 text-success-500" />;
      case 'FAIL':
        return <XCircle className="h-5 w-5 text-error-500" />;
      case 'RETEST':
        return <AlertCircle className="h-5 w-5 text-warning-500" />;
      case 'APPROVAL_REQUIRED':
        return <Clock className="h-5 w-5 text-warning-500" />;
      default:
        return <Clock className="h-5 w-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'UNDER_TESTING':
        return 'bg-warning-100 text-warning-800';
      case 'PASSED':
        return 'bg-success-100 text-success-800';
      case 'FAILED':
        return 'bg-error-100 text-error-800';
      case 'ON_HOLD':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleUpdateBatch = async (batchData: any) => {
    try {
      await api.put(`/qa-batch-release/${selectedBatch?.batch_id}`, batchData);
      toast.success('Batch updated successfully');
      setShowEditModal(false);
      fetchBatches();
    } catch (error) {
      console.error('Error updating batch:', error);
      toast.error('Failed to update batch');
    }
  };

  const handleAddStep = async (stepData: any) => {
    try {
      await api.post(`/qa-batch-release/${selectedBatch?.batch_id}/steps`, stepData);
      toast.success('Step added successfully');
      setShowStepModal(false);
      fetchBatches();
    } catch (error) {
      console.error('Error adding step:', error);
      toast.error('Failed to add step');
    }
  };

  const handleUpdateStep = async (stepData: any) => {
    try {
      await api.put(`/qa-batch-release/steps/${selectedStep?.step_id}`, stepData);
      toast.success('Step updated successfully');
      setShowStepEditModal(false);
      fetchBatches();
    } catch (error) {
      console.error('Error updating step:', error);
      toast.error('Failed to update step');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-600">Loading QA batches...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-black">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">QA & Batch Release</h1>
          <p className="text-gray-600">Monitor and manage batch release workflows with detailed step tracking</p>
          {/* <div className="mt-2 text-sm text-green-600 bg-green-50 p-2 rounded">
            ✅ QA batches are automatically created when production orders are created
          </div> */}
        </div>
        {availableOrders.length > 0 && (
          <Button
            onClick={() => setShowCreateModal(true)}
            className="bg-primary-600 hover:bg-primary-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create QA Batch ({availableOrders.length} available)
          </Button>
        )}
      </div>

      {/* Stats Cards */}
<div className="grid grid-cols-1 md:grid-cols-4 gap-6">
  {[
    { label: 'Total Batches', value: batches.length, color: 'bg-primary-600' },
    { label: 'Under Testing', value: batches.filter(b => b.status === 'UNDER_TESTING').length, color: 'bg-warning-500' },
    { label: 'Released', value: batches.filter(b => b.status === 'PASSED').length, color: 'bg-success-500' },
    { label: 'Requiring Attention', value: batches.filter(b => b.status === 'FAILED').length, color: 'bg-error-500' }
  ].map((stat, index) => (
    <div
      key={index}
      className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
    >
      <div className="flex items-center">
        <div
          className={`w-12 h-12 rounded-lg ${stat.color} flex items-center justify-center`}
        >
          <Package className="h-6 w-6 text-white" />
        </div>
        <div className="ml-4">
          <div className="text-2xl font-bold text-gray-900">{stat.value}</div>
          <div className="text-sm text-gray-600">{stat.label}</div>
        </div>
      </div>
    </div>
  ))}
</div>


      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-gray-700">Status:</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-1 text-sm"
              >
                <option value="ALL">All Statuses</option>
                <option value="UNDER_TESTING">Under Testing</option>
                <option value="PASSED">Released</option>
                <option value="FAILED">Requiring Attention</option>
                <option value="ON_HOLD">On Hold</option>
              </select>
            </div>
          </div>
          {availableOrders.length > 0 && (
            <div className="text-sm text-blue-600">
              {availableOrders.length} production orders without QA batches
            </div>
          )}
        </div>
      </div>

      {/* Batches List */}
      <div className="space-y-4">
        {batches.map((batch) => (
          <div key={batch.batch_id} className="bg-white rounded-lg shadow-sm border border-gray-200">
            {/* Batch Header */}
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <button
                    onClick={() => toggleBatchExpansion(batch.batch_id)}
                    className="p-1 rounded-md hover:bg-gray-100"
                  >
                    {expandedBatches.includes(batch.batch_id) ? (
                      <ChevronDown className="h-5 w-5" />
                    ) : (
                      <ChevronRight className="h-5 w-5" />
                    )}
                  </button>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{batch.batch_number}</h3>
                    <p className="text-sm text-gray-600">Product: {batch.product_name}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <div className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(batch.status)}`}>
                      {batch.status.replace('_', ' ')}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">{batch.overall_progress}% Complete</div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedBatch(batch);
                      setShowEditModal(true);
                    }}
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                </div>
              </div>

              {/* Batch Details */}
              <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center text-sm text-gray-600">
                  <Package className="h-4 w-4 mr-2" />
                  Batch Size: {batch.batch_size} units
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <User className="h-4 w-4 mr-2" />
                  QA Manager: {batch.qa_manager || 'Not assigned'}
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <Calendar className="h-4 w-4 mr-2" />
                  Manufacturing: {new Date(batch.manufacturing_date).toLocaleDateString()}
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700">Overall Progress</span>
                  <span className="text-sm text-gray-600">{batch.overall_progress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${batch.overall_progress}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Workflow Steps */}
            {expandedBatches.includes(batch.batch_id) && (
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-lg font-medium text-gray-900">Audit Steps & Workflow ({batch.workflow_steps.filter(s => s.status !== 'PENDING').length}/{batch.workflow_steps.length} Complete)</h4>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedBatch(batch);
                      setShowStepModal(true);
                    }}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add Step
                  </Button>
                </div>

                <div className="space-y-3">
                  {batch.workflow_steps.map((step) => (
                    <div key={step.step_id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          {getStatusIcon(step.status)}
                          <div>
                            <h5 className="font-medium text-gray-900">{step.step_name}</h5>
                            <p className="text-sm text-gray-600">{step.category}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="text-right">
                            <div className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                              step.status === 'PASS' ? 'bg-success-100 text-success-800' :
                              step.status === 'FAIL' ? 'bg-error-100 text-error-800' :
                              step.status === 'RETEST' ? 'bg-warning-100 text-warning-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {step.status === 'APPROVAL_REQUIRED' ? 'Approval Required' : step.status}
                            </div>
                            {step.assigned_to && (
                              <div className="text-xs text-gray-500 mt-1">Assigned: {step.assigned_to}</div>
                            )}
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedStep(step);
                              setShowStepEditModal(true);
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      {step.findings && (
                        <div className="mt-3 p-3 bg-gray-50 rounded-md">
                          <p className="text-sm text-gray-700">{step.findings}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Edit Batch Modal */}
      <EditBatchModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        batch={selectedBatch}
        onSave={handleUpdateBatch}
      />

      {/* Add Step Modal */}
      <AddStepModal
        isOpen={showStepModal}
        onClose={() => setShowStepModal(false)}
        onSave={handleAddStep}
      />

      {/* Edit Step Modal */}
      <EditStepModal
        isOpen={showStepEditModal}
        onClose={() => setShowStepEditModal(false)}
        step={selectedStep}
        onSave={handleUpdateStep}
      />

      {/* Create QA Batch Modal for Manual Creation */}
      {showCreateModal && (
        <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create QA Batch from Production Order" size="lg">
          <div className="space-y-4">
            <div className="text-sm text-gray-600 mb-4">
              Select a production order to create a QA batch. Note: QA batches are normally created automatically when production orders are created.
            </div>
            
            {availableOrders.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No production orders available for QA batch creation.
                All production orders already have QA batches assigned.
              </div>
            ) : (
              <div className="space-y-3">
                {availableOrders.map(order => (
                  <div key={order.order_id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900">{order.order_number}</div>
                        <div className="text-sm text-gray-600">
                          Product: {order.finished_good?.product_name || 'Unknown'}
                        </div>
                        <div className="text-sm text-gray-600">
                          Customer: {order.customer_name} | Quantity: {order.quantity}
                        </div>
                        <div className="text-sm text-gray-600">
                          Due: {new Date(order.due_date).toLocaleDateString()}
                        </div>
                      </div>
                      <Button
                        onClick={async () => {
                          try {
                            await api.post('/qa-batch-release/create-from-production-order', {
                              production_order_id: order.order_id
                            });
                            toast.success('QA batch created successfully');
                            setShowCreateModal(false);
                            fetchBatches();
                            fetchAvailableOrders();
                          } catch (error: any) {
                            toast.error(error.response?.data?.message || 'Failed to create QA batch');
                          }
                        }}
                        className="bg-primary-600 hover:bg-primary-700"
                      >
                        Create QA Batch
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

// Edit Batch Modal Component
const EditBatchModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  batch: QABatch | null;
  onSave: (data: any) => void;
}> = ({ isOpen, onClose, batch, onSave }) => {
  const [qaManager, setQaManager] = useState('');
  const [batchSize, setBatchSize] = useState(0);

  useEffect(() => {
    if (batch) {
      setQaManager(batch.qa_manager || '');
      setBatchSize(batch.batch_size);
    }
  }, [batch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      qa_manager: qaManager,
      batch_size: batchSize
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Batch" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            QA Manager
          </label>
          <Input
            value={qaManager}
            onChange={(e) => setQaManager(e.target.value)}
            placeholder="Assign QA Manager"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Batch Size
          </label>
          <Input
            type="number"
            value={batchSize}
            onChange={(e) => setBatchSize(Number(e.target.value))}
            min="1"
          />
        </div>
        <div className="flex justify-end space-x-3">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
};

// Add Step Modal Component
const AddStepModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => void;
}> = ({ isOpen, onClose, onSave }) => {
  const [stepName, setStepName] = useState('');
  const [category, setCategory] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [assignedTeam, setAssignedTeam] = useState('Quality Control');
  const [estimatedHours, setEstimatedHours] = useState(1);
  const [dueDate, setDueDate] = useState('');
  const [requiredActions, setRequiredActions] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      step_name: stepName,
      category,
      assigned_to: assignedTo,
      assigned_team: assignedTeam,
      estimated_hours: estimatedHours,
      due_date: dueDate,
      required_actions: requiredActions
    });
    // Reset form
    setStepName('');
    setCategory('');
    setAssignedTo('');
    setRequiredActions('');
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add New Workflow Step" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Step Name
            </label>
            <Input
              value={stepName}
              onChange={(e) => setStepName(e.target.value)}
              placeholder="Enter step name"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              required
            >
              <option value="">Select category</option>
              <option value="Materials Verification">Materials Verification</option>
              <option value="Process Controls">Process Controls</option>
              <option value="Final Testing">Final Testing</option>
              <option value="Documentation Review">Documentation Review</option>
              <option value="Quality Review">Quality Review</option>
              <option value="Compliance Check">Compliance Check</option>
              <option value="Final Approval">Final Approval</option>
              <option value="Certificate Generation">Certificate Generation</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Assigned To
            </label>
            <Input
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              placeholder="Person responsible"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Assigned Team
            </label>
            <Input
              value={assignedTeam}
              onChange={(e) => setAssignedTeam(e.target.value)}
              placeholder="Team responsible"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Estimated Hours
            </label>
            <Input
              type="number"
              value={estimatedHours}
              onChange={(e) => setEstimatedHours(Number(e.target.value))}
              min="1"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Due Date
            </label>
            <Input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Required Actions
          </label>
          <textarea
            value={requiredActions}
            onChange={(e) => setRequiredActions(e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2"
            rows={3}
            placeholder="Describe required actions..."
          />
        </div>
        <div className="flex justify-end space-x-3">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">
            Add Step
          </Button>
        </div>
      </form>
    </Modal>
  );
};

// Edit Step Modal Component
const EditStepModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  step: WorkflowStep | null;
  onSave: (data: any) => void;
}> = ({ isOpen, onClose, step, onSave }) => {
  const [status, setStatus] = useState('PENDING');
  const [findings, setFindings] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [reviewedBy, setReviewedBy] = useState('');
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
  const [evidenceList, setEvidenceList] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (step) {
      setStatus(step.status);
      setFindings(step.findings || '');
      setAssignedTo(step.assigned_to || '');
      setReviewedBy(step.reviewed_by || '');
      setEvidenceList(step.evidence ? step.evidence.split(',') : []);
      setEvidenceFiles([]);
    }
  }, [step]);

  // Handle file upload
  const handleEvidenceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!step || !e.target.files || e.target.files.length === 0) return;
    setUploading(true);
    try {
      const formData = new FormData();
      for (let i = 0; i < e.target.files.length; i++) {
        formData.append('files', e.target.files[i]);
      }
      formData.append('step_id', step.step_id);
      // POST to backend: /qa-batch-release/steps/:step_id/evidence
      const res = await api.post(`/qa-batch-release/steps/${step.step_id}/evidence`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success && Array.isArray(res.data.files)) {
        setEvidenceList(res.data.files);
        toast.success('Evidence uploaded');
      }
    } catch (err: any) {
      toast.error('Failed to upload evidence');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      status,
      findings,
      assigned_to: assignedTo,
      reviewed_by: reviewedBy,
      evidence: evidenceList.join(',') // store as comma-separated string
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Workflow Step" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <h4 className="font-medium text-gray-900 mb-2">{step?.step_name}</h4>
          <p className="text-sm text-gray-600 mb-4">{step?.category}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2"
            >
              <option value="PENDING">Pending</option>
              <option value="PASS">Pass</option>
              <option value="FAIL">Fail</option>
              <option value="RETEST">Retest</option>
              <option value="APPROVAL_REQUIRED">Approval Required</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Assigned To
            </label>
            <Input
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              placeholder="Person responsible"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Reviewed By
          </label>
          <Input
            value={reviewedBy}
            onChange={(e) => setReviewedBy(e.target.value)}
            placeholder="QA Manager"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Findings
          </label>
          <textarea
            value={findings}
            onChange={(e) => setFindings(e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2"
            rows={4}
            placeholder="Record test results, observations, and findings..."
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Evidence (PDF, Excel, etc.)
          </label>
          <input
            type="file"
            multiple
            accept=".pdf,.xlsx,.xls,.csv"
            onChange={handleEvidenceUpload}
            disabled={uploading}
            className="w-full border border-gray-300 rounded-md px-3 py-2"
          />
          <div className="mt-2 space-y-1">
            {evidenceList.length > 0 && (
              <div className="text-xs text-gray-600 mb-1">Uploaded files:</div>
            )}
            {evidenceList.map((file, idx) => {
              // Ensure the file URL is properly formatted
              const fileUrl = file.startsWith('http') ? file : `http://localhost:5000${file}`;
              const fileName = file.split('/').pop() || `file-${idx + 1}`;
              
              return (
                <a
                  key={idx}
                  href={fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-xs text-blue-600 underline hover:text-blue-800"
                  onClick={(e) => {
                    // Prevent the default behavior and open in new window
                    e.preventDefault();
                    window.open(fileUrl, '_blank', 'noopener,noreferrer');
                  }}
                >
                  📄 {fileName}
                </a>
              );
            })}
          </div>
        </div>
        <div className="flex justify-end space-x-3">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default QABatchReleasePage;
