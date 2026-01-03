import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  AlertTriangle, 
  Users, 
  Search,
  Filter,
  Eye,
  Edit,
  ArrowRight,
  Calendar,
  User,
  FileText
} from 'lucide-react';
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
  severity: string;
  assigned_to: string;
  status: string;
  target_close_date: string;
  estimated_cost_impact: number;
  workflow_progress: number;
  current_step: string;
  created_at: string;
  deviation_id?: string;
}

interface DeviationReport {
  deviation_id: string;
  deviation_number: string;
  title: string;
  category: string;
  priority: string;
  department: string;
  detected_by: string;
  status: string;
  investigation_status: string;
  occurrence_date: string;
  reported_date: string;
  created_at: string;
  capa_records: CAPARecord[];
}

interface OverviewStats {
  openCAPAs: { count: number; label: string; note: string };
  criticalCAPAs: { count: number; label: string; note: string };
  avgClosureTime: { count: number; label: string; note: string };
  capaRequired: { count: number; label: string; note: string };
  gmpImpact: { count: number; label: string; note: string };
  thisMonth: { count: number; label: string; note: string };
}

const CAPAManagementPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'capa-list' | 'deviations'>('capa-list');
  const [capas, setCAPAs] = useState<CAPARecord[]>([]);
  const [deviations, setDeviations] = useState<DeviationReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateCAPAModal, setShowCreateCAPAModal] = useState(false);
  const [showCreateDeviationModal, setShowCreateDeviationModal] = useState(false);
  const [showCAPAWorkflowModal, setShowCAPAWorkflowModal] = useState(false);
  const [showCAPADetailsModal, setShowCAPADetailsModal] = useState(false);
  const [showEditCAPAModal, setShowEditCAPAModal] = useState(false);
  const [selectedCAPA, setSelectedCAPA] = useState<CAPARecord | null>(null);
  const [workflowSteps, setWorkflowSteps] = useState<any[]>([]);
  const [selectedDeviation, setSelectedDeviation] = useState<DeviationReport | null>(null);
  const [showViewDeviationModal, setShowViewDeviationModal] = useState(false);
  const [showEditDeviationModal, setShowEditDeviationModal] = useState(false);
  const [editDeviationForm, setEditDeviationForm] = useState({
    title: '',
    category: '',
    priority: 'MEDIUM',
    department: '',
    detailed_description: '',
    immediate_action_taken: '',
    status: ''
  });

  // Form states
  const [capaForm, setCAPAForm] = useState({
    title: '',
    category: '',
    priority: 'MEDIUM',
    severity: 'MEDIUM',
    assigned_to: '',
    target_close_date: '',
    problem_description: '',
    root_cause_analysis: '',
    corrective_actions: '',
    preventive_actions: '',
    estimated_cost_impact: ''
  });

  const [deviationForm, setDeviationForm] = useState({
    title: '',
    category: '',
    priority: 'MEDIUM',
    department: '',
    detailed_description: '',
    immediate_action_taken: ''
  });

  // NEW: status menu state
  const [openStatusMenuId, setOpenStatusMenuId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  // Available statuses for deviations (adjust labels as needed)
  const deviationStatusOptions: { value: string; label: string }[] = [
    { value: 'INVESTIGATION', label: 'Investigation' },
    { value: 'CAPA_REQUIRED', label: 'CAPA Required' },
    { value: 'CAPA_INITIATED', label: 'CAPA Initiated' },
    { value: 'IN_PROGRESS', label: 'In Progress' },
    { value: 'CLOSED', label: 'Closed' },
    { value: 'CANCELLED', label: 'Cancelled' },
  ];

  // Close status menu on outside click
  useEffect(() => {
    if (!openStatusMenuId) return;
    const handleDocClick = () => setOpenStatusMenuId(null);
    document.addEventListener('click', handleDocClick);
    return () => document.removeEventListener('click', handleDocClick);
  }, [openStatusMenuId]);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'capa-list') {
        const capasRes = await api.get('/capa-management');
        if (capasRes.data.success) {
          setCAPAs(capasRes.data.data);
        }
      } else if (activeTab === 'deviations') {
        const deviationsRes = await api.get('/capa-management/deviations');
        if (deviationsRes.data.success) {
          setDeviations(deviationsRes.data.data);
        }
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCAPA = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/capa-management', capaForm);
      if (res.data.success) {
        toast.success('CAPA created successfully');
        setShowCreateCAPAModal(false);
        setCAPAForm({
          title: '',
          category: '',
          priority: 'MEDIUM',
          severity: 'MEDIUM',
          assigned_to: '',
          target_close_date: '',
          problem_description: '',
          root_cause_analysis: '',
          corrective_actions: '',
          preventive_actions: '',
          estimated_cost_impact: ''
        });
        loadData();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create CAPA');
    }
  };

  const handleCreateDeviation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/capa-management/deviations', deviationForm);
      if (res.data.success) {
        toast.success('Deviation reported successfully');
        setShowCreateDeviationModal(false);
        setDeviationForm({
          title: '',
          category: '',
          priority: 'MEDIUM',
          department: '',
          detailed_description: '',
          immediate_action_taken: ''
        });
        loadData();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create deviation');
    }
  };

  const handleEditCAPA = async (data: any) => {
    if (!selectedCAPA) return;
    try {
      const res = await api.put(`/capa-management/${selectedCAPA.capa_id}`, data);
      if (res.data.success) {
        toast.success('CAPA updated successfully');
        setShowEditCAPAModal(false);
        loadData();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update CAPA');
    }
  };

  // New function to handle workflow step updates
  const handleWorkflowStepUpdate = async (stepId: string, newStatus: string) => {
    try {
      const res = await api.put(`/capa-management/steps/${stepId}`, {
        status: newStatus,
        completion_date: newStatus === 'COMPLETED' ? new Date().toISOString() : null,
        comments: `Step ${newStatus.toLowerCase()} on ${new Date().toLocaleDateString()}`
      });
      
      if (res.data.success) {
        toast.success('Workflow step updated successfully');
        loadData(); // Reload to get updated progress
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update workflow step');
    }
  };

  // Fetch workflow steps for a CAPA and update selectedCAPA (fresh)
  const loadCAPAWithSteps = async (capaId: string) => {
    try {
      const res = await api.get(`/capa-management/${capaId}`);
      if (res.data.success) {
        const capa = res.data.data;
        setSelectedCAPA(capa);
        setWorkflowSteps(capa.workflow_steps || []);
      }
    } catch (err) {
      console.error('Failed to load CAPA with steps', err);
      toast.error('Failed to load workflow steps');
    }
  };

  // Open workflow modal and load real steps
  const openWorkflowModal = async (capa: CAPARecord) => {
    await loadCAPAWithSteps(capa.capa_id);
    setShowCAPAWorkflowModal(true);
  };

  // Function to advance CAPA to next step (calls backend to mark step COMPLETED)
  const advanceToNextStep = async (capa: CAPARecord | null) => {
    if (!capa) return;
    try {
      // fetch latest steps
      const stepsRes = await api.get(`/capa-management/${capa.capa_id}/steps`);
      const steps = stepsRes.data.success ? stepsRes.data.data : [];

      // find first non-completed step
      const currentStep = steps.find((s: any) => s.status !== 'COMPLETED');
      if (!currentStep) {
        toast.info('All steps already completed');
        return;
      }

      // Update step to COMPLETED
      await api.put(`/capa-management/steps/${currentStep.step_id}`, {
        status: 'COMPLETED',
        completion_date: new Date().toISOString(),
        comments: `Completed via UI by user`
      });

      toast.success('Workflow step updated successfully');

      // Refresh CAPA and steps shown in UI
      await loadCAPAWithSteps(capa.capa_id);
      // refresh main list
      loadData();
    } catch (error: any) {
      console.error('Advance step error', error);
      toast.error(error?.response?.data?.error || 'Failed to advance step');
    }
  };

  // Function to open edit modal with proper data
  const openEditModal = (capa: CAPARecord) => {
    setSelectedCAPA(capa);
    
    // Populate form with existing CAPA data
    setCAPAForm({
      title: capa.title || '',
      category: capa.category || '',
      priority: capa.priority || 'MEDIUM',
      severity: capa.severity || 'MEDIUM',
      assigned_to: capa.assigned_to || '',
      target_close_date: capa.target_close_date ? capa.target_close_date.split('T')[0] : '',
      problem_description: capa.problem_description || '',
      root_cause_analysis: capa.root_cause_analysis || '',
      corrective_actions: capa.corrective_actions || '',
      preventive_actions: capa.preventive_actions || '',
      estimated_cost_impact: capa.estimated_cost_impact?.toString() || ''
    });
    
    setShowEditCAPAModal(true);
  };

  // Load a single deviation with related CAPAs/steps
  const loadDeviationDetails = async (deviationId: string) => {
    try {
      const res = await api.get(`/capa-management/deviations/${deviationId}`);
      if (res.data.success) {
        setSelectedDeviation(res.data.data);
        return res.data.data;
      }
    } catch (err) {
      console.error('Failed to load deviation', err);
      toast.error('Failed to load deviation details');
    }
    return null;
  };

  // NEW: Persist deviation status update
  const updateDeviationStatus = async (deviationId: string, status: string) => {
    if (updatingStatusId) return; // prevent concurrent updates
    try {
      setUpdatingStatusId(deviationId);
      const res = await api.put(`/capa-management/deviations/${deviationId}`, { status });
      if (res.data?.success) {
        toast.success('Deviation status updated');
        // Refresh list and details if open
        await loadData();
        if (selectedDeviation?.deviation_id === deviationId) {
          await loadDeviationDetails(deviationId);
        }
      } else {
        toast.error(res.data?.error || 'Failed to update status');
      }
    } catch (err: any) {
      console.error('Failed to update deviation status', err);
      toast.error(err?.response?.data?.error || 'Failed to update status');
    } finally {
      setUpdatingStatusId(null);
      setOpenStatusMenuId(null);
    }
  };

  // Open view modal
  const openViewDeviation = async (deviationId: string) => {
    await loadDeviationDetails(deviationId);
    setShowViewDeviationModal(true);
  };

  // Open edit modal (prefill)
  const openEditDeviation = async (deviationId: string) => {
    const dev = await loadDeviationDetails(deviationId);
    if (dev) {
      setEditDeviationForm({
        title: dev.title || '',
        category: dev.category || '',
        priority: dev.priority || 'MEDIUM',
        department: dev.department || '',
        detailed_description: dev.detailed_description || '',
        immediate_action_taken: dev.immediate_action_taken || '',
        status: dev.status || ''
      });
      setShowEditDeviationModal(true);
    }
  };

  const handleSaveDeviation = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedDeviation) return;
    try {
      const res = await api.put(`/capa-management/deviations/${selectedDeviation.deviation_id}`, editDeviationForm);
      if (res.data.success) {
        toast.success('Deviation updated');
        setShowEditDeviationModal(false);
        // refresh lists and detail
        loadData();
        await loadDeviationDetails(selectedDeviation.deviation_id);
      }
    } catch (err: any) {
      console.error('Failed to update deviation', err);
      toast.error(err?.response?.data?.error || 'Failed to update deviation');
    }
  };

  // Generate / download report (PDF)
  const generateDeviationReport = async (deviationId: string) => {
    try {
      const res = await api.get(`/capa-management/deviations/${deviationId}/report`, { responseType: 'blob' });
      // res.data is a Blob (PDF)
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `deviation-report-${deviationId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Report downloaded');
    } catch (err) {
      console.error('Failed to generate report', err);
      toast.error('Failed to generate report');
    }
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
      case 'INVESTIGATION': return <Badge variant="warning">INVESTIGATION</Badge>;
      case 'CAPA_REQUIRED': return <Badge variant="error">CAPA REQUIRED</Badge>;
      case 'CAPA_INITIATED': return <Badge variant="primary">CAPA INITIATED</Badge>;
      default: return <Badge variant="neutral">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6 text-black">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">CAPA Management</h1>
          <p className="text-gray-600">Corrective and Preventive Actions System</p>
        </div>
        <div className="flex gap-3">
          <Button
            onClick={() => setShowCreateDeviationModal(true)}
            variant="outline"
            className="flex items-center gap-2"
          >
            <AlertTriangle className="h-4 w-4" />
            Report Deviation
          </Button>
          <Button
            onClick={() => setShowCreateCAPAModal(true)}
            className="bg-blue-600 hover:bg-blue-700 flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            New CAPA
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'capa-list', label: 'CAPA List', icon: FileText },
            { id: 'deviations', label: 'Deviations', icon: AlertTriangle }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`group inline-flex items-center py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="h-5 w-5 mr-2" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <>
          {/* CAPA List Tab */}
          {activeTab === 'capa-list' && (
            <div className="space-y-4">
              {/* Search and Filters */}
              <div className="flex items-center gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <input
                    type="text"
                    placeholder="Search CAPAs..."
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <select className="px-4 py-2 border border-gray-300 rounded-lg">
                  <option value="">All Status</option>
                  <option value="OPEN">Open</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="CLOSED">Closed</option>
                </select>
                <select className="px-4 py-2 border border-gray-300 rounded-lg">
                  <option value="">All Priority</option>
                  <option value="CRITICAL">Critical</option>
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                </select>
              </div>

              {/* CAPA Table */}
              <div className="bg-white shadow-sm rounded-lg overflow-visible">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">CAPA Number</th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">Title</th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">Category</th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">Priority</th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">Status</th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">Assigned To</th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">Current Step</th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">Target Date</th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {capas.map((capa) => (
                      <tr key={capa.capa_id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="font-medium text-blue-600">{capa.capa_number}</div>
                          <div className="text-xs text-gray-500">
                            {capa.deviation_id && `DEV-20240115-001`}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-gray-900">{capa.title}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800">
                            {capa.category}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          {getPriorityBadge(capa.priority)}
                        </td>
                        <td className="px-6 py-4">
                          {getStatusBadge(capa.status)}
                          <div className="text-xs text-gray-500 mt-1">
                            {capa.workflow_progress}% Complete
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center">
                            <User className="h-4 w-4 mr-2 text-gray-400" />
                            <span>{capa.assigned_to || 'Unassigned'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-900">{capa.current_step}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center text-gray-600">
                            <Calendar className="h-4 w-4 mr-1" />
                            <span className="text-sm">
                              {capa.target_close_date ? 
                                new Date(capa.target_close_date).toLocaleDateString() : 
                                '-'
                              }
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-2">
                            {/* View Workflow */}
                            <button
                              onClick={() => openWorkflowModal(capa)}
                              className="text-blue-600 hover:text-blue-800 p-1"
                              title="View Workflow"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            {/* View Details */}
                            <button
                              onClick={() => {
                                setSelectedCAPA(capa);
                                setShowCAPADetailsModal(true);
                              }}
                              className="text-gray-600 hover:text-gray-800 p-1"
                              title="View Details"
                            >
                              <FileText className="h-4 w-4" />
                            </button>
                            {/* Edit CAPA */}
                            <button
                              onClick={() => openEditModal(capa)}
                              className="text-green-600 hover:text-green-800 p-1"
                              title="Edit CAPA"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Deviations Tab */}
          {activeTab === 'deviations' && (
            <div className="space-y-4">
              {/* Search and Filters */}
              <div className="flex items-center gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <input
                    type="text"
                    placeholder="Search deviations..."
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <select className="px-4 py-2 border border-gray-300 rounded-lg">
                  <option value="">All Status</option>
                  <option value="INVESTIGATION">Investigation</option>
                  <option value="CAPA_REQUIRED">CAPA Required</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </div>

              {/* Deviations Table */}
              <div className="bg-white shadow-sm rounded-lg overflow-visible">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">Deviation Number</th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">Title</th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">Category</th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">Priority</th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">Status</th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">Detected By</th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">Department</th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">CAPA ID</th>
                      <th className="px-6 py-3 text-left font-medium text-gray-900">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {deviations.map((deviation) => (
                      <tr key={deviation.deviation_id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="font-medium text-blue-600">{deviation.deviation_number}</div>
                          <div className="text-xs text-gray-500">
                            {new Date(deviation.reported_date).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-gray-900">{deviation.title}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-800">
                            {deviation.category}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          {getPriorityBadge(deviation.priority)}
                        </td>
                        <td className="px-6 py-4">
                          {getStatusBadge(deviation.status)}
                          <div className="text-xs text-gray-500 mt-1">
                            {deviation.investigation_status}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center">
                            <User className="h-4 w-4 mr-2 text-gray-400" />
                            <span>{deviation.detected_by}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">{deviation.department}</td>
                        <td className="px-6 py-4">
                          {deviation.capa_records.length > 0 ? (
                            <div className="text-blue-600 font-medium">
                              {deviation.capa_records[0].capa_number}
                            </div>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-2">
                            <button
                              className="text-blue-600 hover:text-blue-800 p-1"
                              title="View Details"
                              onClick={() => openViewDeviation(deviation.deviation_id)}
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              className="text-green-600 hover:text-green-800 p-1"
                              title="Edit Deviation"
                              onClick={() => openEditDeviation(deviation.deviation_id)}
                            >
                              <Edit className="h-4 w-4" />
                            </button>

                            {/* Status menu trigger */}
                            <div className="relative" onClick={(e) => e.stopPropagation()}>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenStatusMenuId(openStatusMenuId === deviation.deviation_id ? null : deviation.deviation_id);
                                }}
                                className="text-purple-600 hover:text-purple-800 p-1"
                                title="Update Status"
                              >
                                <ArrowRight className="h-4 w-4" />
                              </button>

                              {openStatusMenuId === deviation.deviation_id && (
                                <div
                                  className="absolute right-0 mt-2 w-48 bg-white border rounded-md shadow-lg z-50"
                                  onClick={(e) => e.stopPropagation()}
                                  role="menu"
                                >
                                  <div className="p-2 text-xs text-gray-500">Set status</div>
                                  <div className="divide-y">
                                    {deviationStatusOptions.map(opt => (
                                      <button
                                        key={opt.value}
                                        disabled={updatingStatusId === deviation.deviation_id}
                                        onClick={() => updateDeviationStatus(deviation.deviation_id, opt.value)}
                                        className="w-full text-left px-3 py-2 hover:bg-gray-100 text-sm"
                                      >
                                        <span className="inline-block w-full">
                                          {opt.label}
                                          {deviation.status === opt.value && <span className="ml-2 text-xs text-gray-400">(current)</span>}
                                        </span>
                                      </button>
                                    ))}
                                  </div>
                                  <div className="p-2">
                                    <button
                                      onClick={() => setOpenStatusMenuId(null)}
                                      className="text-xs text-gray-600 hover:underline"
                                    >Cancel</button>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Generate Report button */}
                            <button
                              className="text-gray-600 hover:text-gray-800 p-1"
                              title="Generate Report"
                              onClick={() => generateDeviationReport(deviation.deviation_id)}
                            >
                              <FileText className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Create CAPA Modal */}
      {showCreateCAPAModal && (
        <Modal 
          isOpen={showCreateCAPAModal} 
          onClose={() => setShowCreateCAPAModal(false)} 
          title="Create New CAPA" 
          size="lg"
        >
          <form onSubmit={handleCreateCAPA} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="CAPA Title *"
                value={capaForm.title}
                onChange={(e) => setCAPAForm(f => ({ ...f, title: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
              <Select
                label="Category *"
                value={capaForm.category}
                onChange={(e) => setCAPAForm(f => ({ ...f, category: e.target.value }))}
                options={[
                  { value: '', label: 'Select category' },
                  { value: 'Equipment', label: 'Equipment' },
                  { value: 'Human Error', label: 'Human Error' },
                  { value: 'Process', label: 'Process' },
                  { value: 'Material', label: 'Material' }
                ]}
                required
                className="text-black"
                labelClassName="text-black"
              />
            </div>
            
            <div className="grid grid-cols-3 gap-4">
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
                className="text-black"
                labelClassName="text-black"
              />
              <Select
                label="Severity *"
                value={capaForm.severity}
                onChange={(e) => setCAPAForm(f => ({ ...f, severity: e.target.value }))}
                options={[
                  { value: 'LOW', label: 'Low' },
                  { value: 'MEDIUM', label: 'Medium' },
                  { value: 'HIGH', label: 'High' },
                  { value: 'CRITICAL', label: 'Critical' }
                ]}
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="Assigned To"
                value={capaForm.assigned_to}
                onChange={(e) => setCAPAForm(f => ({ ...f, assigned_to: e.target.value }))}
                className="text-black"
                labelClassName="text-black"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Target Close Date"
                type="date"
                value={capaForm.target_close_date}
                onChange={(e) => setCAPAForm(f => ({ ...f, target_close_date: e.target.value }))}
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="Estimated Cost Impact"
                type="number"
                value={capaForm.estimated_cost_impact}
                onChange={(e) => setCAPAForm(f => ({ ...f, estimated_cost_impact: e.target.value }))}
                placeholder="0.00"
                className="text-black"
                labelClassName="text-black"
              />
            </div>

            <Input
              label="Problem Description"
              value={capaForm.problem_description}
              onChange={(e) => setCAPAForm(f => ({ ...f, problem_description: e.target.value }))}
              textarea
              rows={3}
              placeholder="Detailed description of the problem..."
              className="text-black"
              labelClassName="text-black"
            />

            <Input
              label="Root Cause Analysis"
              value={capaForm.root_cause_analysis}
              onChange={(e) => setCAPAForm(f => ({ ...f, root_cause_analysis: e.target.value }))}
              textarea
              rows={3}
              placeholder="Identify and describe the root cause..."
              className="text-black"
              labelClassName="text-black"
            />

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Corrective Actions"
                value={capaForm.corrective_actions}
                onChange={(e) => setCAPAForm(f => ({ ...f, corrective_actions: e.target.value }))}
                textarea
                rows={3}
                placeholder="Actions to fix the immediate problem..."
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="Preventive Actions"
                value={capaForm.preventive_actions}
                onChange={(e) => setCAPAForm(f => ({ ...f, preventive_actions: e.target.value }))}
                textarea
                rows={3}
                placeholder="Actions to prevent recurrence..."
                className="text-black"
                labelClassName="text-black"
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setShowCreateCAPAModal(false)}
              >
                Cancel
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                Create CAPA
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Create Deviation Modal */}
      {showCreateDeviationModal && (
        <Modal 
          isOpen={showCreateDeviationModal} 
          onClose={() => setShowCreateDeviationModal(false)} 
          title="Report New Deviation" 
          size="lg"
        >
          <form onSubmit={handleCreateDeviation} className="space-y-4">
            <Input
              label="Brief description of deviation *"
              value={deviationForm.title}
              onChange={(e) => setDeviationForm(f => ({ ...f, title: e.target.value }))}
              placeholder="Brief description of deviation"
              required
              className="text-black"
              labelClassName="text-black"
            />

            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Category *"
                value={deviationForm.category}
                onChange={(e) => setDeviationForm(f => ({ ...f, category: e.target.value }))}
                options={[
                  { value: '', label: 'Select category' },
                  { value: 'Equipment', label: 'Equipment' },
                  { value: 'Human Error', label: 'Human Error' },
                  { value: 'Process', label: 'Process' },
                  { value: 'Material', label: 'Material' }
                ]}
                required
                className="text-black"
                labelClassName="text-black"
              />
              <Select
                label="Priority *"
                value={deviationForm.priority}
                onChange={(e) => setDeviationForm(f => ({ ...f, priority: e.target.value }))}
                options={[
                  { value: 'LOW', label: 'Low' },
                  { value: 'MEDIUM', label: 'Medium' },
                  { value: 'HIGH', label: 'High' },
                  { value: 'CRITICAL', label: 'Critical' }
                ]}
                className="text-black"
                labelClassName="text-black"
              />
            </div>

            <Input
              label="Department *"
              value={deviationForm.department}
              onChange={(e) => setDeviationForm(f => ({ ...f, department: e.target.value }))}
              placeholder="Select department"
              required
              className="text-black"
              labelClassName="text-black"
            />

            <Input
              label="Detailed Description *"
              value={deviationForm.detailed_description}
              onChange={(e) => setDeviationForm(f => ({ ...f, detailed_description: e.target.value }))}
              textarea
              rows={4}
              placeholder="Detailed description of what happened..."
              required
              className="text-black"
              labelClassName="text-black"
            />

            <Input
              label="Immediate Action Taken"
              value={deviationForm.immediate_action_taken}
              onChange={(e) => setDeviationForm(f => ({ ...f, immediate_action_taken: e.target.value }))}
              textarea
              rows={3}
              placeholder="Describe immediate actions taken to address the issue..."
              className="text-black"
              labelClassName="text-black"
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setShowCreateDeviationModal(false)}
              >
                Cancel
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                Submit Deviation
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* CAPA Workflow Modal */}
      {showCAPAWorkflowModal && selectedCAPA && (
        <Modal
          isOpen={showCAPAWorkflowModal}
          onClose={() => setShowCAPAWorkflowModal(false)}
          title={`CAPA Workflow - ${selectedCAPA.capa_number}`}
          size="lg"
        >
          <div className="space-y-6">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-2">{selectedCAPA.title}</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Category:</span>
                  <span className="ml-2 font-medium">{selectedCAPA.category}</span>
                </div>
                <div>
                  <span className="text-gray-500">Priority:</span>
                  <span className="ml-2">{getPriorityBadge(selectedCAPA.priority)}</span>
                </div>
                <div>
                  <span className="text-gray-500">Current Step:</span>
                  <span className="ml-2 font-medium">{selectedCAPA.current_step}</span>
                </div>
                <div>
                  <span className="text-gray-500">Progress:</span>
                  <span className="ml-2 font-medium">{selectedCAPA.workflow_progress}%</span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h5 className="font-medium text-gray-900">Workflow Progress</h5>
              <div className="space-y-3">
                {(
                  workflowSteps.length > 0
                    ? workflowSteps
                    : [
                        { step_name: 'Initial Investigation', assigned_team: 'Quality Assurance', status: 'PENDING' },
                        { step_name: 'Root Cause Analysis', assigned_team: 'Engineering', status: 'PENDING' },
                        { step_name: 'Corrective Actions', assigned_team: 'Maintenance', status: 'PENDING' },
                        { step_name: 'Preventive Actions', assigned_team: 'Quality Assurance', status: 'PENDING' },
                        { step_name: 'Effectiveness Verification', assigned_team: 'Quality Assurance', status: 'PENDING' },
                        { step_name: 'CAPA Closure', assigned_team: 'Quality Assurance', status: 'PENDING' }
                      ]
                ).map((step: any, index: number) => {
                  const status = (step.status || '').toUpperCase();
                  return (
                    <div key={index} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium ${
                          status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                          status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-800' :
                          'bg-gray-100 text-gray-600'
                        }`}>
                          {index + 1}
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">{step.step_name || step.name}</div>
                          <div className="text-sm text-gray-500">{step.assigned_team || step.team}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusBadge(status === 'COMPLETED' ? 'CLOSED' : (status === 'IN_PROGRESS' ? 'IN_PROGRESS' : 'UNDER_REVIEW'))}
                        {/* optional: allow marking a single step IN_PROGRESS via API */}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowCAPAWorkflowModal(false)}>
                Close
              </Button>
              <Button
                className="bg-blue-600 hover:bg-blue-700"
                onClick={async () => {
                  await advanceToNextStep(selectedCAPA);
                  setShowCAPAWorkflowModal(false);
                }}
                disabled={selectedCAPA.workflow_progress >= 100}
              >
                {selectedCAPA.workflow_progress >= 100 ? 'Completed' : 'Update CAPA'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* CAPA Details Modal */}
      {showCAPADetailsModal && selectedCAPA && (
        <Modal 
          isOpen={showCAPADetailsModal} 
          onClose={() => setShowCAPADetailsModal(false)} 
          title={`${selectedCAPA.capa_number}: ${selectedCAPA.title}`} 
          size="xl"
        >
          <div className="space-y-6">
            {/* CAPA Information */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-2">{selectedCAPA.title}</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">CAPA Number:</span>
                  <span className="ml-2 font-medium">{selectedCAPA.capa_number}</span>
                </div>
                <div>
                  <span className="text-gray-500">Category:</span>
                  <span className="ml-2 font-medium">{selectedCAPA.category}</span>
                </div>
                <div>
                  <span className="text-gray-500">Priority:</span>
                  <span className="ml-2">{getPriorityBadge(selectedCAPA.priority)}</span>
                </div>
                <div>
                  <span className="text-gray-500">Severity:</span>
                  <span className="ml-2">{getPriorityBadge(selectedCAPA.severity)}</span>
                </div>
                <div>
                  <span className="text-gray-500">Assigned To:</span>
                  <span className="ml-2">{selectedCAPA.assigned_to || 'Unassigned'}</span>
                </div>
                <div>
                  <span className="text-gray-500">Status:</span>
                  <span className="ml-2">{getStatusBadge(selectedCAPA.status)}</span>
                </div>
                <div>
                  <span className="text-gray-500">Target Close Date:</span>
                  <span className="ml-2">
                    {selectedCAPA.target_close_date ? 
                      new Date(selectedCAPA.target_close_date).toLocaleDateString() : 
                      '-'
                    }
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Created At:</span>
                  <span className="ml-2">
                    {new Date(selectedCAPA.created_at).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Timeline */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Timeline</h3>
              <div className="space-y-3">
                {[
                  { date: '2024-01-15', status: 'OPEN', note: 'CAPA created' },
                  { date: '2024-01-16', status: 'IN_PROGRESS', note: 'Investigation initiated' },
                  { date: '2024-01-17', status: 'UNDER_REVIEW', note: 'Root cause analysis' },
                  { date: '2024-01-18', status: 'CLOSED', note: 'CAPA closed' }
                ].map((event, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium bg-gray-100 text-gray-600">
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <div className="text-sm text-gray-500">
                        {new Date(event.date).toLocaleDateString()}
                      </div>
                      <div className="text-sm font-medium text-gray-900">
                        {event.status}
                      </div>
                      <div className="text-sm text-gray-700">
                        {event.note}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Problem Description */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Problem Description</h3>
              <p className="text-gray-700 whitespace-pre-line">
                {selectedCAPA.problem_description}
              </p>
            </div>

            {/* Root Cause Analysis */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Root Cause Analysis</h3>
              <p className="text-gray-700 whitespace-pre-line">
                {selectedCAPA.root_cause_analysis}
              </p>
            </div>

            {/* Actions */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Actions</h3>
              <div className="space-y-3">
                {[
                  { action: 'Corrective Action', detail: selectedCAPA.corrective_actions },
                  { action: 'Preventive Action', detail: selectedCAPA.preventive_actions }
                ].map((a, index) => (
                  <div key={index} className="flex gap-2">
                    <div className="w-1/3 font-medium text-gray-900">{a.action}:</div>
                    <div className="flex-1 text-gray-700 whitespace-pre-line">
                      {a.detail}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowCAPADetailsModal(false)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit CAPA Modal */}
      {showEditCAPAModal && selectedCAPA && (
        <Modal isOpen={showEditCAPAModal} onClose={() => setShowEditCAPAModal(false)} title="Edit CAPA" size="lg">
          <form onSubmit={(e) => { e.preventDefault(); handleEditCAPA(capaForm); }} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="CAPA Title *"
                value={capaForm.title}
                onChange={(e) => setCAPAForm(f => ({ ...f, title: e.target.value }))}
                required
                className="text-black"
                labelClassName="text-black"
              />
              <Select
                label="Category *"
                value={capaForm.category}
                onChange={(e) => setCAPAForm(f => ({ ...f, category: e.target.value }))}
                options={[
                  { value: '', label: 'Select category' },
                  { value: 'Equipment', label: 'Equipment' },
                  { value: 'Human Error', label: 'Human Error' },
                  { value: 'Process', label: 'Process' },
                  { value: 'Material', label: 'Material' }
                ]}
                required
                className="text-black"
                labelClassName="text-black"
              />
            </div>
            
            <div className="grid grid-cols-3 gap-4">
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
                className="text-black"
                labelClassName="text-black"
              />
              <Select
                label="Severity *"
                value={capaForm.severity}
                onChange={(e) => setCAPAForm(f => ({ ...f, severity: e.target.value }))}
                options={[
                  { value: 'LOW', label: 'Low' },
                  { value: 'MEDIUM', label: 'Medium' },
                  { value: 'HIGH', label: 'High' },
                  { value: 'CRITICAL', label: 'Critical' }
                ]}
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="Assigned To"
                value={capaForm.assigned_to}
                onChange={(e) => setCAPAForm(f => ({ ...f, assigned_to: e.target.value }))}
                className="text-black"
                labelClassName="text-black"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Target Close Date"
                type="date"
                value={capaForm.target_close_date}
                onChange={(e) => setCAPAForm(f => ({ ...f, target_close_date: e.target.value }))}
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="Estimated Cost Impact"
                type="number"
                value={capaForm.estimated_cost_impact}
                onChange={(e) => setCAPAForm(f => ({ ...f, estimated_cost_impact: e.target.value }))}
                placeholder="0.00"
                className="text-black"
                labelClassName="text-black"
              />
            </div>

            <Input
              label="Problem Description"
              value={capaForm.problem_description}
              onChange={(e) => setCAPAForm(f => ({ ...f, problem_description: e.target.value }))}
              textarea
              rows={3}
              placeholder="Detailed description of the problem..."
              className="text-black"
              labelClassName="text-black"
            />

            <Input
              label="Root Cause Analysis"
              value={capaForm.root_cause_analysis}
              onChange={(e) => setCAPAForm(f => ({ ...f, root_cause_analysis: e.target.value }))}
              textarea
              rows={3}
              placeholder="Identify and describe the root cause..."
              className="text-black"
              labelClassName="text-black"
            />

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Corrective Actions"
                value={capaForm.corrective_actions}
                onChange={(e) => setCAPAForm(f => ({ ...f, corrective_actions: e.target.value }))}
                textarea
                rows={3}
                placeholder="Actions to fix the immediate problem..."
                className="text-black"
                labelClassName="text-black"
              />
              <Input
                label="Preventive Actions"
                value={capaForm.preventive_actions}
                onChange={(e) => setCAPAForm(f => ({ ...f, preventive_actions: e.target.value }))}
                textarea
                rows={3}
                placeholder="Actions to prevent recurrence..."
                className="text-black"
                labelClassName="text-black"
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setShowEditCAPAModal(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                Save Changes
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* View Deviation Modal */}
      {showViewDeviationModal && selectedDeviation && (
        <Modal isOpen={showViewDeviationModal} onClose={() => setShowViewDeviationModal(false)} title={`Deviation - ${selectedDeviation.deviation_number}`} size="lg">
          <div className="space-y-4">
            <div>
              <h4 className="font-medium text-gray-900">{selectedDeviation.title}</h4>
              <div className="text-sm text-gray-500">{selectedDeviation.category} • {selectedDeviation.priority}</div>
            </div>
            <div className="bg-white rounded-lg p-4 border">
              <h5 className="font-medium mb-2">Details</h5>
              <p className="text-gray-700 whitespace-pre-line">{selectedDeviation.detailed_description}</p>
            </div>
            <div className="bg-white rounded-lg p-4 border">
              <h5 className="font-medium mb-2">Immediate Actions</h5>
              <p className="text-gray-700 whitespace-pre-line">{selectedDeviation.immediate_action_taken}</p>
            </div>
            <div className="bg-white rounded-lg p-4 border">
              <h5 className="font-medium mb-2">Related CAPAs</h5>
              {selectedDeviation.capa_records && selectedDeviation.capa_records.length > 0 ? (
                selectedDeviation.capa_records.map(c => (
                  <div key={c.capa_id} className="border-b py-2">
                    <div className="font-medium text-blue-600">{c.capa_number} — {c.title}</div>
                    <div className="text-xs text-gray-500">{c.current_step} • {c.workflow_progress}%</div>
                  </div>
                ))
              ) : (
                <div className="text-gray-500">No CAPAs linked</div>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowViewDeviationModal(false)}>Close</Button>
              <Button onClick={() => { setShowViewDeviationModal(false); openEditDeviation(selectedDeviation.deviation_id); }}>Edit</Button>
              <Button className="bg-blue-600 hover:bg-blue-700" onClick={() => generateDeviationReport(selectedDeviation.deviation_id)}>Generate Report</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit Deviation Modal */}
      {showEditDeviationModal && selectedDeviation && (
        <Modal isOpen={showEditDeviationModal} onClose={() => setShowEditDeviationModal(false)} title="Edit Deviation" size="lg">
          <form onSubmit={handleSaveDeviation} className="space-y-4">
            <Input label="Title" value={editDeviationForm.title} onChange={(e) => setEditDeviationForm(f => ({ ...f, title: e.target.value }))} required />
            <div className="grid grid-cols-2 gap-4">
              <Select label="Category" value={editDeviationForm.category} onChange={(e) => setEditDeviationForm(f => ({ ...f, category: e.target.value }))} options={[
                { value: '', label: 'Select' },
                { value: 'Equipment', label: 'Equipment' },
                { value: 'Human Error', label: 'Human Error' },
                { value: 'Process', label: 'Process' },
                { value: 'Material', label: 'Material' }
              ]} />
              <Select label="Priority" value={editDeviationForm.priority} onChange={(e) => setEditDeviationForm(f => ({ ...f, priority: e.target.value }))} options={[
                { value: 'LOW', label: 'Low' },
                { value: 'MEDIUM', label: 'Medium' },
                { value: 'HIGH', label: 'High' },
                { value: 'CRITICAL', label: 'Critical' }
              ]} />
            </div>
            <Input label="Department" value={editDeviationForm.department} onChange={(e) => setEditDeviationForm(f => ({ ...f, department: e.target.value }))} />
            <Input label="Detailed Description" textarea rows={4} value={editDeviationForm.detailed_description} onChange={(e) => setEditDeviationForm(f => ({ ...f, detailed_description: e.target.value }))} />
            <Input label="Immediate Action Taken" textarea rows={3} value={editDeviationForm.immediate_action_taken} onChange={(e) => setEditDeviationForm(f => ({ ...f, immediate_action_taken: e.target.value }))} />
            <div className="flex justify-end gap-2">
              <Button variant="outline" type="button" onClick={() => setShowEditDeviationModal(false)}>Cancel</Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">Save</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default CAPAManagementPage;

