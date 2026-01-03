import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  AlertCircle,
  TrendingUp,
  Package,
  Clock
} from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const statusOptions = [
  { value: 'all', label: 'All Statuses' },
  { value: 'planned', label: 'Planned' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'qc-hold', label: 'QC Hold' },
  { value: 'completed', label: 'Completed' }
];

const priorityOptions = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' }
];

const ProductionWorkspace: React.FC = () => {
  const navigate = useNavigate();
  const [batches, setBatches] = useState<any[]>([]);
  const [filteredBatches, setFilteredBatches] = useState<any[]>([]);
  const [productionOrders, setProductionOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showNewBatchModal, setShowNewBatchModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [stats, setStats] = useState({
    total_batches: 0,
    in_progress: 0,
    completed: 0,
    planned: 0
  });

  const [newBatch, setNewBatch] = useState({
    product_name: '',
    product_code: '',
    plant_location: 'Plant A - Mumbai',
    target_quantity: '',
    uom: 'tablets',
    priority: 'medium',
    assigned_to: '',
    planned_start_date: '',
    planned_end_date: '',
    notes: '',
    production_order_id: '',
    stages: [
      { stage_name: 'Dispensing', stage_type: 'production', assigned_operator: '' },
      { stage_name: 'Compression', stage_type: 'production', assigned_operator: '' },
      { stage_name: 'Coating', stage_type: 'production', assigned_operator: '' },
      { stage_name: 'Drying', stage_type: 'production', assigned_operator: '' },
      { stage_name: 'Packaging', stage_type: 'production', assigned_operator: '' }
    ]
  });

  useEffect(() => {
    fetchBatches();
    fetchStats();
    fetchProductionOrders();
  }, []);

  useEffect(() => {
    filterBatches();
  }, [batches, searchTerm, statusFilter]);

  const fetchProductionOrders = async () => {
    try {
      const response = await api.get('/production/orders');
      setProductionOrders(response.data.data || []);
    } catch (error) {
      console.error('Error fetching production orders:', error);
    }
  };

  const fetchBatches = async () => {
    try {
      setLoading(true);
      const response = await api.get('/production-workspace/batches');
      if (response.data.success) {
        setBatches(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching batches:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/production-workspace/stats');
      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const filterBatches = () => {
    let filtered = [...batches];

    if (searchTerm) {
      filtered = filtered.filter(batch =>
        batch.batch_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
        batch.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        batch.product_code.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(batch => batch.status === statusFilter);
    }

    setFilteredBatches(filtered);
  };

  const handleCreateBatch = async () => {
    try {
      const batchData = {
        ...newBatch,
        production_order_id: selectedOrder?.order_id || newBatch.production_order_id || null
      };
      
      const response = await api.post('/production-workspace/batches', batchData);
      if (response.data.success) {
        setShowNewBatchModal(false);
        setSelectedOrder(null);
        fetchBatches();
        fetchStats();
        // Reset form
        setNewBatch({
          product_name: '',
          product_code: '',
          plant_location: 'Plant A - Mumbai',
          target_quantity: '',
          uom: 'tablets',
          priority: 'medium',
          assigned_to: '',
          planned_start_date: '',
          planned_end_date: '',
          notes: '',
          production_order_id: '',
          stages: [
            { stage_name: 'Dispensing', stage_type: 'production', assigned_operator: '' },
            { stage_name: 'Compression', stage_type: 'production', assigned_operator: '' },
            { stage_name: 'Coating', stage_type: 'production', assigned_operator: '' },
            { stage_name: 'Drying', stage_type: 'production', assigned_operator: '' },
            { stage_name: 'Packaging', stage_type: 'production', assigned_operator: '' }
          ]
        });
      }
    } catch (error) {
      console.error('Error creating batch:', error);
      alert('Failed to create batch');
    }
  };

  const handleCreateBatchFromOrder = (order: any) => {
    // Pre-fill form from production order
    const firstItem = order.order_items?.[0];
    setSelectedOrder(order);
    setNewBatch({
      ...newBatch,
      product_name: firstItem?.product_name || order.customer_name,
      product_code: firstItem?.sku_product || '',
      target_quantity: firstItem?.quantity?.toString() || '',
      uom: firstItem?.uom || 'tablets',
      priority: order.priority?.toLowerCase() || 'medium',
      planned_start_date: new Date().toISOString().split('T')[0],
      planned_end_date: order.due_date?.split('T')[0] || '',
      production_order_id: order.order_id,
      notes: `Batch for order ${order.order_number}`,
      stages: [
        { stage_name: 'Dispensing', stage_type: 'production', assigned_operator: '' },
        { stage_name: 'Compression', stage_type: 'production', assigned_operator: '' },
        { stage_name: 'Coating', stage_type: 'production', assigned_operator: '' },
        { stage_name: 'Drying', stage_type: 'production', assigned_operator: '' },
        { stage_name: 'Packaging', stage_type: 'production', assigned_operator: '' }
      ]
    });
    setShowNewBatchModal(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'green';
      case 'in-progress': return 'blue';
      case 'qc-hold': return 'orange';
      case 'planned': return 'gray';
      case 'critical': return 'red';
      default: return 'gray';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'red';
      case 'high': return 'orange';
      case 'medium': return 'blue';
      case 'low': return 'gray';
      default: return 'gray';
    }
  };

  const handleBatchClick = (batchId: string) => {
    navigate(`/dashboard/production-workspace/${batchId}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Production Workspace</h1>
          <p className="text-gray-600 mt-1">Manage and track production batches</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Batches</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{stats.total_batches}</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-lg">
                <Package className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">In Progress</p>
                <p className="text-2xl font-bold text-blue-600 mt-1">{stats.in_progress}</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-lg">
                <TrendingUp className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Completed</p>
                <p className="text-2xl font-bold text-green-600 mt-1">{stats.completed}</p>
              </div>
              <div className="bg-green-100 p-3 rounded-lg">
                <Package className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Planned</p>
                <p className="text-2xl font-bold text-gray-600 mt-1">{stats.planned}</p>
              </div>
              <div className="bg-gray-100 p-3 rounded-lg">
                <Clock className="w-6 h-6 text-gray-600" />
              </div>
            </div>
          </div>
        </div>
        {/* Production Orders Ready for Batching */}
        {productionOrders.filter(order => order.status !== 'COMPLETED' && order.status !== 'CANCELLED').length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Production Orders Ready for Batching</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {productionOrders
                .filter(order => order.status !== 'COMPLETED' && order.status !== 'CANCELLED')
                .slice(0, 6)
                .map(order => (
                  <div
                    key={order.order_id}
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-gray-900">{order.order_number}</h3>
                        <p className="text-sm text-gray-600">{order.customer_name}</p>
                      </div>
                      <Badge variant={
                        order.priority === 'HIGH' || order.priority === 'URGENT' ? 'red' :
                        order.priority === 'MEDIUM' ? 'blue' : 'gray'
                      }>
                        {order.priority}
                      </Badge>
                    </div>
                    <div className="text-sm text-gray-600 mb-3">
                      Due: {new Date(order.due_date).toLocaleDateString()}
                    </div>
                    <Button
                      onClick={() => handleCreateBatchFromOrder(order)}
                      size="sm"
                      className="w-full"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Create Batch
                    </Button>
                  </div>
                ))}
            </div>
          </div>
        )}
        {/* Search and Filters */}
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="flex-1 w-full md:w-auto">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search batches..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            
            <div className="flex gap-3 w-full md:w-auto">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {statusOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <Button onClick={() => setShowNewBatchModal(true)} className="whitespace-nowrap">
                <Plus className="w-4 h-4 mr-2" />
                New Batch
              </Button>
            </div>
          </div>
        </div>

        {/* Batch Cards Grid */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-600 mt-4">Loading batches...</p>
          </div>
        ) : filteredBatches.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No batches found</h3>
            <p className="text-gray-600 mb-4">Get started by creating your first production batch</p>
            <Button onClick={() => setShowNewBatchModal(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create Batch
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredBatches.map((batch) => (
              <div
                key={batch.batch_id}
                onClick={() => handleBatchClick(batch.batch_id)}
                className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow cursor-pointer"
              >
                {/* Batch Header */}
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">{batch.batch_number}</h3>
                    <p className="text-sm text-gray-600">{batch.product_code}</p>
                  </div>
                  <Badge variant={getStatusColor(batch.status)}>
                    {batch.status}
                  </Badge>
                </div>

                {/* Product Name */}
                <h4 className="text-base font-semibold text-gray-800 mb-3">{batch.product_name}</h4>

                {/* Location and Quantity */}
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Plant Location:</span>
                    <span className="font-medium text-gray-900">{batch.plant_location}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Target Quantity:</span>
                    <span className="font-medium text-gray-900">
                      {batch.target_quantity.toLocaleString()} {batch.uom}
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mb-4">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">Progress</span>
                    <span className="font-medium text-gray-900">{batch.calculated_progress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all"
                      style={{ width: `${batch.calculated_progress}%` }}
                    />
                  </div>
                </div>

                {/* Dates */}
                <div className="space-y-1 mb-4 pb-4 border-b border-gray-200">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Start Date:</span>
                    <span className="font-medium text-gray-700">
                      {new Date(batch.planned_start_date).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">End Date:</span>
                    <span className="font-medium text-gray-700">
                      {new Date(batch.planned_end_date).toLocaleDateString()}
                    </span>
                  </div>
                  {batch.actual_start_date && (
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Actual Start:</span>
                      <span className="font-medium text-blue-600">
                        {new Date(batch.actual_start_date).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>

                {/* Current Stage */}
                <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                  <div className="flex items-center gap-2">
                    <Badge variant={getPriorityColor(batch.priority)} className="text-xs">
                      {batch.priority}
                    </Badge>
                    <span className="text-sm text-gray-600">Stage:</span>
                    <span className="text-sm font-medium text-gray-900">{batch.current_stage}</span>
                  </div>
                  
                  {batch.deviation_count > 0 && (
                    <div className="flex items-center gap-1 text-orange-600">
                      <AlertCircle className="w-4 h-4" />
                      <span className="text-xs font-medium">{batch.deviation_count}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* New Batch Modal */}
      <Modal
        isOpen={showNewBatchModal}
        onClose={() => setShowNewBatchModal(false)}
        title="Create New Production Batch"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Product Name"
              value={newBatch.product_name}
              onChange={(e) => setNewBatch({ ...newBatch, product_name: e.target.value })}
              required
            />
            <Input
              label="Product Code"
              value={newBatch.product_code}
              onChange={(e) => setNewBatch({ ...newBatch, product_code: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Plant Location"
              value={newBatch.plant_location}
              onChange={(e) => setNewBatch({ ...newBatch, plant_location: e.target.value })}
              options={[
                { value: 'Plant A - Mumbai', label: 'Plant A - Mumbai' },
                { value: 'Plant B - Hyderabad', label: 'Plant B - Hyderabad' },
                { value: 'Plant C - Ahmedabad', label: 'Plant C - Ahmedabad' }
              ]}
            />
            <Select
              label="Priority"
              value={newBatch.priority}
              onChange={(e) => setNewBatch({ ...newBatch, priority: e.target.value })}
              options={priorityOptions}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Target Quantity"
              type="number"
              value={newBatch.target_quantity}
              onChange={(e) => setNewBatch({ ...newBatch, target_quantity: e.target.value })}
              required
            />
            <Select
              label="Unit of Measure"
              value={newBatch.uom}
              onChange={(e) => setNewBatch({ ...newBatch, uom: e.target.value })}
              options={[
                { value: 'tablets', label: 'Tablets' },
                { value: 'capsules', label: 'Capsules' },
                { value: 'vials', label: 'Vials' },
                { value: 'bottles', label: 'Bottles' }
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Planned Start Date"
              type="date"
              value={newBatch.planned_start_date}
              onChange={(e) => setNewBatch({ ...newBatch, planned_start_date: e.target.value })}
              required
            />
            <Input
              label="Planned End Date"
              type="date"
              value={newBatch.planned_end_date}
              onChange={(e) => setNewBatch({ ...newBatch, planned_end_date: e.target.value })}
              required
            />
          </div>

          <Input
            label="Assigned To (Email)"
            value={newBatch.assigned_to}
            onChange={(e) => setNewBatch({ ...newBatch, assigned_to: e.target.value })}
            placeholder="operator@company.com"
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Production Stages
            </label>
            <div className="bg-gray-50 p-4 rounded-lg space-y-2">
              {newBatch.stages.map((stage, index) => (
                <div key={index} className="flex items-center gap-2 text-sm">
                  <span className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-medium">
                    {index + 1}
                  </span>
                  <span className="flex-1 font-medium text-gray-900">{stage.stage_name}</span>
                  <Badge variant="gray" className="text-xs">{stage.stage_type}</Badge>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Notes
            </label>
            <textarea
              value={newBatch.notes}
              onChange={(e) => setNewBatch({ ...newBatch, notes: e.target.value })}
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Add any additional notes..."
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button onClick={handleCreateBatch} className="flex-1">
              Create Batch
            </Button>
            <Button 
              onClick={() => setShowNewBatchModal(false)} 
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

export default ProductionWorkspace;
