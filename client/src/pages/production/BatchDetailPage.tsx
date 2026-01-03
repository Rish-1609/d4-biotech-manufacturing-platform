import React, { useState, useEffect } from 'react';
import { 
  useParams, 
  useNavigate 
} from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle,
  Circle,
  AlertTriangle,
  User,
  Calendar,
  Package,
  Play,
  Check,
  MessageSquare,
  Activity,
  TrendingUp
} from 'lucide-react';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import api from '../../services/api';

const BatchDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [batch, setBatch] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('stage-progress');
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showDeviationModal, setShowDeviationModal] = useState(false);
  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [showYieldModal, setShowYieldModal] = useState(false);
  const [showQCModal, setShowQCModal] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [selectedStage, setSelectedStage] = useState<any>(null);

  const [completeForm, setCompleteForm] = useState({
    qc_status: 'passed',
    notes: '',
    parameters: ''
  });

  const [deviationForm, setDeviationForm] = useState({
    stage_name: '',
    deviation_type: 'process',
    severity: 'medium',
    description: '',
    root_cause: '',
    corrective_action: ''
  });

  const [materialForm, setMaterialForm] = useState({
    stage_name: '',
    material_name: '',
    planned_quantity: '',
    actual_quantity: '',
    unit: 'kg',
    batch_number: '',
    temperature: '',
    humidity: '',
    operator: '',
    timestamp: new Date().toISOString().slice(0, 16)
  });

  const [yieldForm, setYieldForm] = useState({
    stage_name: '',
    planned_quantity: '',
    actual_quantity: '',
    unit: 'tablets',
    yield_percentage: '',
    weight: '',
    time_taken: '',
    operator: '',
    remarks: ''
  });

  const [qcForm, setQCForm] = useState({
    stage_name: '',
    test_type: 'visual',
    sample_size: '',
    result: 'passed',
    parameters: {
      weight: '',
      thickness: '',
      hardness: '',
      friability: '',
      disintegration_time: '',
      dissolution: ''
    },
    observations: '',
    tested_by: '',
    timestamp: new Date().toISOString().slice(0, 16)
  });

  const [commentForm, setCommentForm] = useState({
    comment: '',
    category: 'general',
    priority: 'normal'
  });

  useEffect(() => {
    if (id) {
      fetchBatchDetails();
    }
  }, [id]);

  const fetchBatchDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/production-workspace/batches/${id}`);
      if (response.data.success) {
        setBatch(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching batch details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartStage = async (stageId: string) => {
    try {
      const response = await api.post(`/production-workspace/batches/${id}/stages/${stageId}/start`, {
        operator_name: 'Current User'
      });
      if (response.data.success) {
        fetchBatchDetails();
      }
    } catch (error) {
      console.error('Error starting stage:', error);
      alert('Failed to start stage');
    }
  };

  const handleCompleteStage = async () => {
    if (!selectedStage) return;

    try {
      const response = await api.post(
        `/production-workspace/batches/${id}/stages/${selectedStage.stage_id}/complete`,
        completeForm
      );
      if (response.data.success) {
        setShowCompleteModal(false);
        setSelectedStage(null);
        setCompleteForm({ qc_status: 'passed', notes: '', parameters: '' });
        fetchBatchDetails();
      }
    } catch (error) {
      console.error('Error completing stage:', error);
      alert('Failed to complete stage');
    }
  };

  const handleLogDeviation = async () => {
    try {
      const response = await api.post(`/production-workspace/batches/${id}/deviations`, deviationForm);
      if (response.data.success) {
        setShowDeviationModal(false);
        setDeviationForm({
          stage_name: '',
          deviation_type: 'process',
          severity: 'medium',
          description: '',
          root_cause: '',
          corrective_action: ''
        });
        fetchBatchDetails();
      }
    } catch (error) {
      console.error('Error logging deviation:', error);
      alert('Failed to log deviation');
    }
  };

  const handleRecordMaterial = async () => {
    try {
      const materialData = {
        material_name: materialForm.material_name,
        planned_quantity: parseFloat(materialForm.planned_quantity),
        actual_quantity: parseFloat(materialForm.actual_quantity),
        unit: materialForm.unit,
        batch_number: materialForm.batch_number,
        temperature: materialForm.temperature ? parseFloat(materialForm.temperature) : null,
        humidity: materialForm.humidity ? parseFloat(materialForm.humidity) : null,
        operator: materialForm.operator,
        timestamp: new Date(materialForm.timestamp)
      };

      const response = await api.post(`/production-workspace/batches/${id}/material-consumption`, {
        stage_name: materialForm.stage_name,
        material_data: materialData
      });

      if (response.data.success) {
        setShowMaterialModal(false);
        setMaterialForm({
          stage_name: '',
          material_name: '',
          planned_quantity: '',
          actual_quantity: '',
          unit: 'kg',
          batch_number: '',
          temperature: '',
          humidity: '',
          operator: '',
          timestamp: new Date().toISOString().slice(0, 16)
        });
        fetchBatchDetails();
        alert('Material consumption recorded successfully');
      }
    } catch (error) {
      console.error('Error recording material:', error);
      alert('Failed to record material consumption');
    }
  };

  const handleRecordYield = async () => {
    try {
      const actualQty = parseFloat(yieldForm.actual_quantity);
      const plannedQty = parseFloat(yieldForm.planned_quantity);
      const yieldPct = ((actualQty / plannedQty) * 100).toFixed(2);

      const response = await api.post(`/production-workspace/batches/${id}/yield`, {
        stage_name: yieldForm.stage_name,
        actual_quantity: actualQty,
        planned_quantity: plannedQty,
        yield_percentage: parseFloat(yieldPct),
        unit: yieldForm.unit,
        weight: yieldForm.weight ? parseFloat(yieldForm.weight) : null,
        time_taken: yieldForm.time_taken,
        operator: yieldForm.operator,
        remarks: yieldForm.remarks
      });

      if (response.data.success) {
        setShowYieldModal(false);
        setYieldForm({
          stage_name: '',
          planned_quantity: '',
          actual_quantity: '',
          unit: 'tablets',
          yield_percentage: '',
          weight: '',
          time_taken: '',
          operator: '',
          remarks: ''
        });
        fetchBatchDetails();
        alert(`Yield recorded: ${yieldPct}%`);
      }
    } catch (error) {
      console.error('Error recording yield:', error);
      alert('Failed to record yield');
    }
  };

  const handleTriggerQC = async () => {
    try {
      const response = await api.post(`/production-workspace/batches/${id}/qc-check`, {
        stage_name: qcForm.stage_name,
        test_type: qcForm.test_type,
        sample_size: qcForm.sample_size ? parseInt(qcForm.sample_size) : null,
        result: qcForm.result,
        parameters: qcForm.parameters,
        observations: qcForm.observations,
        tested_by: qcForm.tested_by,
        timestamp: new Date(qcForm.timestamp)
      });

      if (response.data.success) {
        setShowQCModal(false);
        setQCForm({
          stage_name: '',
          test_type: 'visual',
          sample_size: '',
          result: 'passed',
          parameters: {
            weight: '',
            thickness: '',
            hardness: '',
            friability: '',
            disintegration_time: '',
            dissolution: ''
          },
          observations: '',
          tested_by: '',
          timestamp: new Date().toISOString().slice(0, 16)
        });
        fetchBatchDetails();
        alert('QC check recorded successfully');
      }
    } catch (error) {
      console.error('Error triggering QC:', error);
      alert('Failed to record QC check');
    }
  };

  const handleAddComment = async () => {
    try {
      const response = await api.post(`/production-workspace/batches/${id}/comments`, {
        comment: commentForm.comment,
        category: commentForm.category,
        priority: commentForm.priority
      });

      if (response.data.success) {
        setShowCommentModal(false);
        setCommentForm({
          comment: '',
          category: 'general',
          priority: 'normal'
        });
        fetchBatchDetails();
        alert('Comment added successfully');
      }
    } catch (error) {
      console.error('Error adding comment:', error);
      alert('Failed to add comment');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'green';
      case 'in-progress': return 'blue';
      case 'not-started': return 'gray';
      case 'on-hold': return 'orange';
      default: return 'gray';
    }
  };

  const getQCStatusColor = (qcStatus: string) => {
    switch (qcStatus) {
      case 'passed': return 'green';
      case 'pending': return 'orange';
      case 'failed': return 'red';
      default: return 'gray';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'red';
      case 'high': return 'orange';
      case 'medium': return 'yellow';
      case 'low': return 'blue';
      default: return 'gray';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!batch) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Batch not found</h3>
          <Button onClick={() => navigate('/production-workspace')}>
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/production-workspace')}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-bold text-gray-900">{batch.batch_number}</h1>
                  <Badge variant={getStatusColor(batch.status)}>
                    {batch.status}
                  </Badge>
                  <Badge variant={batch.priority === 'high' ? 'orange' : 'blue'}>
                    {batch.priority}
                  </Badge>
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  {batch.product_name} ({batch.product_code})
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setShowDeviationModal(true)}>
                <AlertTriangle className="w-4 h-4 mr-2" />
                Log Deviation
              </Button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-6 mt-6 border-b border-gray-200">
            <button
              onClick={() => setActiveTab('stage-progress')}
              className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'stage-progress'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Stage Progress
            </button>
            <button
              onClick={() => setActiveTab('bom-materials')}
              className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'bom-materials'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              BOM & Materials
            </button>
            <button
              onClick={() => setActiveTab('job-cards')}
              className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'job-cards'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Job Cards
            </button>
            <button
              onClick={() => setActiveTab('execution-log')}
              className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'execution-log'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Execution Log
            </button>
            <button
              onClick={() => setActiveTab('documents')}
              className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'documents'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Documents
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="grid grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="col-span-2 space-y-6">
            {activeTab === 'stage-progress' && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                <div className="p-6 border-b border-gray-200">
                  <h2 className="text-lg font-semibold text-gray-900">Stage Flow</h2>
                </div>
                <div className="p-6 space-y-4">
                  {batch.stages.map((stage: any) => (
                    <div
                      key={stage.stage_id}
                      className={`p-4 rounded-lg border-2 ${
                        stage.status === 'completed'
                          ? 'bg-green-50 border-green-200'
                          : stage.status === 'in-progress'
                          ? 'bg-blue-50 border-blue-200'
                          : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3 flex-1">
                          <div className="mt-1">
                            {stage.status === 'completed' ? (
                              <CheckCircle className="w-6 h-6 text-green-600" />
                            ) : stage.status === 'in-progress' ? (
                              <Activity className="w-6 h-6 text-blue-600 animate-pulse" />
                            ) : (
                              <Circle className="w-6 h-6 text-gray-400" />
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="font-semibold text-gray-900">{stage.stage_name}</h3>
                              <Badge variant={getStatusColor(stage.status)} className="text-xs">
                                Stage {stage.stage_number}
                              </Badge>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-3 text-sm">
                              {stage.operator_name && (
                                <div className="flex items-center gap-2 text-gray-600">
                                  <User className="w-4 h-4" />
                                  <span>{stage.operator_name}</span>
                                </div>
                              )}
                              {stage.started_at && (
                                <div className="flex items-center gap-2 text-gray-600">
                                  <Calendar className="w-4 h-4" />
                                  <span>{new Date(stage.started_at).toLocaleDateString()}</span>
                                </div>
                              )}
                              {stage.equipment_used && (
                                <div className="flex items-center gap-2 text-gray-600">
                                  <Package className="w-4 h-4" />
                                  <span className="font-medium">Equipment: {stage.equipment_used}</span>
                                </div>
                              )}
                              {stage.equipment_details && (
                                <div className="mt-1 text-xs text-gray-500 pl-6">
                                  {stage.equipment_details.manufacturer} | {stage.equipment_details.model} | 
                                  Efficiency: {stage.equipment_details.efficiency}%
                                </div>
                              )}
                            </div>

                            {stage.qc_status && (
                              <div className="mt-2 flex items-center gap-2">
                                <span className="text-sm text-gray-600">QC Status:</span>
                                <Badge variant={getQCStatusColor(stage.qc_status)} className="text-xs">
                                  {stage.qc_status}
                                </Badge>
                              </div>
                            )}

                            {stage.notes && (
                              <div className="mt-2 text-sm text-gray-600 bg-white p-2 rounded border border-gray-200">
                                {stage.notes}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-2">
                          {stage.status === 'not-started' && (
                            <Button
                              size="sm"
                              onClick={() => handleStartStage(stage.stage_id)}
                            >
                              <Play className="w-4 h-4 mr-1" />
                              Start
                            </Button>
                          )}
                          {stage.status === 'in-progress' && (
                            <Button
                              size="sm"
                              onClick={() => {
                                setSelectedStage(stage);
                                setShowCompleteModal(true);
                              }}
                            >
                              <Check className="w-4 h-4 mr-1" />
                              Complete
                            </Button>
                          )}
                        </div>
                      </div>

                      {stage.execution_logs && stage.execution_logs.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-gray-200">
                          <p className="text-xs font-medium text-gray-700 mb-2">Recent Activity:</p>
                          <div className="space-y-1">
                            {stage.execution_logs.slice(0, 2).map((log: any) => (
                              <div key={log.log_id} className="text-xs text-gray-600">
                                • {log.message} - {new Date(log.logged_at).toLocaleString()}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'bom-materials' && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                <div className="p-6 border-b border-gray-200">
                  <h2 className="text-lg font-semibold text-gray-900">Bill of Materials & Raw Materials</h2>
                </div>
                <div className="p-6">
                  {batch.bom_data ? (
                    <div className="space-y-6">
                      {/* BOM Header */}
                      <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="text-base font-semibold text-blue-900">
                            BOM: {batch.bom_data.finishedgood?.product_name}
                          </h3>
                          <Badge variant="success">{batch.bom_data.status}</Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-blue-700 font-medium">Version:</span>
                            <span className="ml-2 text-blue-900">{batch.bom_data.version}</span>
                          </div>
                          <div>
                            <span className="text-blue-700 font-medium">Created By:</span>
                            <span className="ml-2 text-blue-900">{batch.bom_data.created_by}</span>
                          </div>
                          <div>
                            <span className="text-blue-700 font-medium">Approved By:</span>
                            <span className="ml-2 text-blue-900">{batch.bom_data.approved_by || 'Pending'}</span>
                          </div>
                          <div>
                            <span className="text-blue-700 font-medium">Created:</span>
                            <span className="ml-2 text-blue-900">
                              {new Date(batch.bom_data.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Materials List */}
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 mb-3">Raw Materials Required</h4>
                        <div className="space-y-2">
                          {batch.bom_data.bomitem?.map((item: any) => (
                            <div
                              key={item.bom_item_id}
                              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                            >
                              <div className="flex-1">
                                <p className="font-medium text-gray-900">
                                  {item.rawmaterial?.name || item.raw_material_description}
                                </p>
                                <p className="text-xs text-gray-600 mt-1">
                                  {item.rawmaterial?.description}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="font-semibold text-gray-900">
                                  {item.quantity.toFixed(2)} {item.uom}
                                </p>
                                <p className="text-xs text-gray-600">
                                  Cost: ${item.unit_cost?.toFixed(2)}
                                </p>
                                {item.scrap_percent > 0 && (
                                  <p className="text-xs text-orange-600">
                                    Scrap: {item.scrap_percent.toFixed(1)}%
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Total Cost */}
                      <div className="bg-gray-100 p-4 rounded-lg border border-gray-300">
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-gray-900">Total Material Cost:</span>
                          <span className="text-xl font-bold text-gray-900">
                            $
                            {batch.bom_data.bomitem
                              ?.reduce((sum: number, item: any) => sum + (item.quantity * (item.unit_cost || 0)), 0)
                              .toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Package className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                      <p className="text-gray-600">No BOM data available for this batch</p>
                      <p className="text-sm text-gray-500 mt-1">
                        BOM information will be linked when available
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'execution-log' && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                <div className="p-6 border-b border-gray-200">
                  <h2 className="text-lg font-semibold text-gray-900">Execution Log</h2>
                </div>
                <div className="p-6">
                  {batch.deviations && batch.deviations.length > 0 ? (
                    <div className="space-y-3">
                      {batch.deviations.map((deviation: any) => (
                        <div
                          key={deviation.deviation_id}
                          className="p-4 bg-red-50 border-l-4 border-red-400 rounded"
                        >
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <AlertTriangle className="w-5 h-5 text-red-600" />
                              <h4 className="font-semibold text-red-900">Deviation</h4>
                              <Badge variant={getSeverityColor(deviation.severity)} className="text-xs">
                                {deviation.severity}
                              </Badge>
                            </div>
                            <span className="text-xs text-red-700">
                              {new Date(deviation.reported_at).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-sm text-red-800 mb-2">{deviation.description}</p>
                          {deviation.corrective_action && (
                            <div className="mt-2 text-sm">
                              <span className="font-medium text-red-900">Corrective Action: </span>
                              <span className="text-red-800">{deviation.corrective_action}</span>
                            </div>
                          )}
                          <div className="mt-2 text-xs text-red-700">
                            Reported by {deviation.reported_by}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <Activity className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                      <p>No deviations logged</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar - Batch Details */}
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Batch Details</h3>
              
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-600">Site</p>
                  <p className="font-medium text-gray-900">{batch.plant_location}</p>
                </div>

                <div>
                  <p className="text-sm text-gray-600">Assigned To</p>
                  <p className="font-medium text-gray-900">{batch.assigned_to || 'Not assigned'}</p>
                </div>

                <div>
                  <p className="text-sm text-gray-600">Planned Start</p>
                  <p className="font-medium text-gray-900">
                    {new Date(batch.planned_start_date).toLocaleDateString()}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-600">Planned End</p>
                  <p className="font-medium text-gray-900">
                    {new Date(batch.planned_end_date).toLocaleDateString()}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-600">Target Quantity</p>
                  <p className="font-medium text-gray-900">
                    {batch.target_quantity.toLocaleString()} {batch.uom}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-600">Yield</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full"
                        style={{ width: `${batch.yield_percentage || 0}%` }}
                      />
                    </div>
                    <span className="font-medium text-gray-900">
                      {batch.yield_percentage ? `${batch.yield_percentage.toFixed(1)}%` : 'N/A'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              
              <div className="space-y-2">
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => setShowMaterialModal(true)}
                >
                  <Package className="w-4 h-4 mr-2" />
                  Record Material Consumption
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => setShowYieldModal(true)}
                >
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Record Yield
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => setShowQCModal(true)}
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Trigger In-Process QC
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => setShowDeviationModal(true)}
                >
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Log Deviation
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => setShowCommentModal(true)}
                >
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Add Comment
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Complete Stage Modal */}
      <Modal
        isOpen={showCompleteModal}
        onClose={() => {
          setShowCompleteModal(false);
          setSelectedStage(null);
        }}
        title={`Complete ${selectedStage?.stage_name}`}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              QC Status
            </label>
            <select
              value={completeForm.qc_status}
              onChange={(e) => setCompleteForm({ ...completeForm, qc_status: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="passed">Passed</option>
              <option value="failed">Failed</option>
              <option value="pending">Pending</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Parameters (JSON)
            </label>
            <textarea
              value={completeForm.parameters}
              onChange={(e) => setCompleteForm({ ...completeForm, parameters: e.target.value })}
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder='{"temperature": 25, "humidity": 45}'
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Notes
            </label>
            <textarea
              value={completeForm.notes}
              onChange={(e) => setCompleteForm({ ...completeForm, notes: e.target.value })}
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Add completion notes..."
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button onClick={handleCompleteStage} className="flex-1">
              Complete Stage
            </Button>
            <Button 
              onClick={() => {
                setShowCompleteModal(false);
                setSelectedStage(null);
              }}
              variant="outline"
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      {/* Log Deviation Modal */}
      <Modal
        isOpen={showDeviationModal}
        onClose={() => setShowDeviationModal(false)}
        title="Log Deviation"
      >
        <div className="space-y-4">
          <Input
            label="Stage Name"
            value={deviationForm.stage_name}
            onChange={(e) => setDeviationForm({ ...deviationForm, stage_name: e.target.value })}
            placeholder="e.g., Coating"
          />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Deviation Type
              </label>
              <select
                value={deviationForm.deviation_type}
                onChange={(e) => setDeviationForm({ ...deviationForm, deviation_type: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="process">Process</option>
                <option value="equipment">Equipment</option>
                <option value="material">Material</option>
                <option value="documentation">Documentation</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Severity
              </label>
              <select
                value={deviationForm.severity}
                onChange={(e) => setDeviationForm({ ...deviationForm, severity: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              value={deviationForm.description}
              onChange={(e) => setDeviationForm({ ...deviationForm, description: e.target.value })}
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Describe the deviation..."
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Root Cause
            </label>
            <textarea
              value={deviationForm.root_cause}
              onChange={(e) => setDeviationForm({ ...deviationForm, root_cause: e.target.value })}
              rows={2}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Identify root cause..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Corrective Action
            </label>
            <textarea
              value={deviationForm.corrective_action}
              onChange={(e) => setDeviationForm({ ...deviationForm, corrective_action: e.target.value })}
              rows={2}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Describe corrective action taken..."
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button onClick={handleLogDeviation} className="flex-1">
              Log Deviation
            </Button>
            <Button 
              onClick={() => setShowDeviationModal(false)}
              variant="outline"
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      {/* Record Material Consumption Modal */}
      <Modal
        isOpen={showMaterialModal}
        onClose={() => setShowMaterialModal(false)}
        title="Record Material Consumption"
      >
        <div className="space-y-4">
          <Input
            label="Stage Name *"
            value={materialForm.stage_name}
            onChange={(e) => setMaterialForm({ ...materialForm, stage_name: e.target.value })}
            placeholder="e.g., Dispensing, Compression"
            required
          />

          <Input
            label="Material Name *"
            value={materialForm.material_name}
            onChange={(e) => setMaterialForm({ ...materialForm, material_name: e.target.value })}
            placeholder="e.g., Ibuprofen API"
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Planned Quantity *"
              type="number"
              step="0.01"
              value={materialForm.planned_quantity}
              onChange={(e) => setMaterialForm({ ...materialForm, planned_quantity: e.target.value })}
              placeholder="100"
              required
            />
            <Input
              label="Actual Quantity *"
              type="number"
              step="0.01"
              value={materialForm.actual_quantity}
              onChange={(e) => setMaterialForm({ ...materialForm, actual_quantity: e.target.value })}
              placeholder="98.5"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Unit *</label>
              <select
                value={materialForm.unit}
                onChange={(e) => setMaterialForm({ ...materialForm, unit: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="kg">Kilograms (kg)</option>
                <option value="g">Grams (g)</option>
                <option value="mg">Milligrams (mg)</option>
                <option value="L">Liters (L)</option>
                <option value="mL">Milliliters (mL)</option>
                <option value="units">Units</option>
              </select>
            </div>
            <Input
              label="Batch Number"
              value={materialForm.batch_number}
              onChange={(e) => setMaterialForm({ ...materialForm, batch_number: e.target.value })}
              placeholder="RM-2024-001"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <Input
              label="Temperature (°C)"
              type="number"
              step="0.1"
              value={materialForm.temperature}
              onChange={(e) => setMaterialForm({ ...materialForm, temperature: e.target.value })}
              placeholder="25.0"
            />
            <Input
              label="Humidity (%)"
              type="number"
              step="0.1"
              value={materialForm.humidity}
              onChange={(e) => setMaterialForm({ ...materialForm, humidity: e.target.value })}
              placeholder="45.0"
            />
            <Input
              label="Timestamp"
              type="datetime-local"
              value={materialForm.timestamp}
              onChange={(e) => setMaterialForm({ ...materialForm, timestamp: e.target.value })}
            />
          </div>

          <Input
            label="Operator Name"
            value={materialForm.operator}
            onChange={(e) => setMaterialForm({ ...materialForm, operator: e.target.value })}
            placeholder="John Doe"
          />

          <div className="flex gap-3 pt-4">
            <Button onClick={handleRecordMaterial} className="flex-1">
              Record Material
            </Button>
            <Button 
              onClick={() => setShowMaterialModal(false)}
              variant="outline"
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      {/* Record Yield Modal */}
      <Modal
        isOpen={showYieldModal}
        onClose={() => setShowYieldModal(false)}
        title="Record Yield"
      >
        <div className="space-y-4">
          <Input
            label="Stage Name *"
            value={yieldForm.stage_name}
            onChange={(e) => setYieldForm({ ...yieldForm, stage_name: e.target.value })}
            placeholder="e.g., Compression, Coating"
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Planned Quantity *"
              type="number"
              step="1"
              value={yieldForm.planned_quantity}
              onChange={(e) => {
                const planned = e.target.value;
                const actual = yieldForm.actual_quantity;
                const yieldPct = actual && planned ? ((parseFloat(actual) / parseFloat(planned)) * 100).toFixed(2) : '';
                setYieldForm({ ...yieldForm, planned_quantity: planned, yield_percentage: yieldPct });
              }}
              placeholder="75000"
              required
            />
            <Input
              label="Actual Quantity *"
              type="number"
              step="1"
              value={yieldForm.actual_quantity}
              onChange={(e) => {
                const actual = e.target.value;
                const planned = yieldForm.planned_quantity;
                const yieldPct = actual && planned ? ((parseFloat(actual) / parseFloat(planned)) * 100).toFixed(2) : '';
                setYieldForm({ ...yieldForm, actual_quantity: actual, yield_percentage: yieldPct });
              }}
              placeholder="72500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Unit *</label>
              <select
                value={yieldForm.unit}
                onChange={(e) => setYieldForm({ ...yieldForm, unit: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="tablets">Tablets</option>
                <option value="capsules">Capsules</option>
                <option value="vials">Vials</option>
                <option value="bottles">Bottles</option>
                <option value="kg">Kilograms</option>
                <option value="L">Liters</option>
              </select>
            </div>
            <Input
              label="Yield %"
              type="text"
              value={yieldForm.yield_percentage}
              readOnly
              placeholder="Auto-calculated"
              className="bg-gray-50"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Weight (kg)"
              type="number"
              step="0.01"
              value={yieldForm.weight}
              onChange={(e) => setYieldForm({ ...yieldForm, weight: e.target.value })}
              placeholder="50.25"
            />
            <Input
              label="Time Taken (HH:MM)"
              type="text"
              value={yieldForm.time_taken}
              onChange={(e) => setYieldForm({ ...yieldForm, time_taken: e.target.value })}
              placeholder="02:30"
            />
          </div>

          <Input
            label="Operator Name"
            value={yieldForm.operator}
            onChange={(e) => setYieldForm({ ...yieldForm, operator: e.target.value })}
            placeholder="Jane Smith"
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Remarks</label>
            <textarea
              value={yieldForm.remarks}
              onChange={(e) => setYieldForm({ ...yieldForm, remarks: e.target.value })}
              rows={2}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Any observations or notes..."
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button onClick={handleRecordYield} className="flex-1">
              Record Yield
            </Button>
            <Button 
              onClick={() => setShowYieldModal(false)}
              variant="outline"
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      {/* Trigger In-Process QC Modal */}
      <Modal
        isOpen={showQCModal}
        onClose={() => setShowQCModal(false)}
        title="Trigger In-Process QC"
      >
        <div className="space-y-4">
          <Input
            label="Stage Name *"
            value={qcForm.stage_name}
            onChange={(e) => setQCForm({ ...qcForm, stage_name: e.target.value })}
            placeholder="e.g., Compression, Coating"
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Test Type *</label>
              <select
                value={qcForm.test_type}
                onChange={(e) => setQCForm({ ...qcForm, test_type: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="visual">Visual Inspection</option>
                <option value="weight">Weight Test</option>
                <option value="thickness">Thickness Test</option>
                <option value="hardness">Hardness Test</option>
                <option value="friability">Friability Test</option>
                <option value="disintegration">Disintegration Test</option>
                <option value="dissolution">Dissolution Test</option>
                <option value="content_uniformity">Content Uniformity</option>
              </select>
            </div>
            <Input
              label="Sample Size"
              type="number"
              value={qcForm.sample_size}
              onChange={(e) => setQCForm({ ...qcForm, sample_size: e.target.value })}
              placeholder="20"
            />
          </div>

          <div className="border-t pt-4">
            <h4 className="font-medium text-gray-900 mb-3">Test Parameters</h4>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Weight (mg)"
                type="number"
                step="0.1"
                value={qcForm.parameters.weight}
                onChange={(e) => setQCForm({ 
                  ...qcForm, 
                  parameters: { ...qcForm.parameters, weight: e.target.value }
                })}
                placeholder="500.5"
              />
              <Input
                label="Thickness (mm)"
                type="number"
                step="0.01"
                value={qcForm.parameters.thickness}
                onChange={(e) => setQCForm({ 
                  ...qcForm, 
                  parameters: { ...qcForm.parameters, thickness: e.target.value }
                })}
                placeholder="4.5"
              />
              <Input
                label="Hardness (kp)"
                type="number"
                step="0.1"
                value={qcForm.parameters.hardness}
                onChange={(e) => setQCForm({ 
                  ...qcForm, 
                  parameters: { ...qcForm.parameters, hardness: e.target.value }
                })}
                placeholder="8.5"
              />
              <Input
                label="Friability (%)"
                type="number"
                step="0.01"
                value={qcForm.parameters.friability}
                onChange={(e) => setQCForm({ 
                  ...qcForm, 
                  parameters: { ...qcForm.parameters, friability: e.target.value }
                })}
                placeholder="0.25"
              />
              <Input
                label="Disintegration (min)"
                type="number"
                step="0.1"
                value={qcForm.parameters.disintegration_time}
                onChange={(e) => setQCForm({ 
                  ...qcForm, 
                  parameters: { ...qcForm.parameters, disintegration_time: e.target.value }
                })}
                placeholder="15"
              />
              <Input
                label="Dissolution (%)"
                type="number"
                step="0.1"
                value={qcForm.parameters.dissolution}
                onChange={(e) => setQCForm({ 
                  ...qcForm, 
                  parameters: { ...qcForm.parameters, dissolution: e.target.value }
                })}
                placeholder="85"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Result *</label>
            <select
              value={qcForm.result}
              onChange={(e) => setQCForm({ ...qcForm, result: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="passed">Passed</option>
              <option value="failed">Failed</option>
              <option value="conditional">Conditional Pass</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Observations</label>
            <textarea
              value={qcForm.observations}
              onChange={(e) => setQCForm({ ...qcForm, observations: e.target.value })}
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Record any observations during testing..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Tested By"
              value={qcForm.tested_by}
              onChange={(e) => setQCForm({ ...qcForm, tested_by: e.target.value })}
              placeholder="QC Analyst Name"
            />
            <Input
              label="Timestamp"
              type="datetime-local"
              value={qcForm.timestamp}
              onChange={(e) => setQCForm({ ...qcForm, timestamp: e.target.value })}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button onClick={handleTriggerQC} className="flex-1">
              Record QC Test
            </Button>
            <Button 
              onClick={() => setShowQCModal(false)}
              variant="outline"
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      {/* Add Comment Modal */}
      <Modal
        isOpen={showCommentModal}
        onClose={() => setShowCommentModal(false)}
        title="Add Comment"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Comment *</label>
            <textarea
              value={commentForm.comment}
              onChange={(e) => setCommentForm({ ...commentForm, comment: e.target.value })}
              rows={4}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Add your comment here..."
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
              <select
                value={commentForm.category}
                onChange={(e) => setCommentForm({ ...commentForm, category: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="general">General</option>
                <option value="quality">Quality</option>
                <option value="process">Process</option>
                <option value="equipment">Equipment</option>
                <option value="safety">Safety</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
              <select
                value={commentForm.priority}
                onChange={(e) => setCommentForm({ ...commentForm, priority: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button onClick={handleAddComment} className="flex-1">
              Add Comment
            </Button>
            <Button 
              onClick={() => setShowCommentModal(false)}
              variant="outline"
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default BatchDetailPage;
