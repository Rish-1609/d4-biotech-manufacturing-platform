import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, FileText, Wrench, Package, Hash } from 'lucide-react';

interface QATask {
  task_id: string;
  task_number: string;
  title: string;
  description?: string;
  category: string;
  priority: string;
  status: string;
  assigned_to: string;
  assigned_employee?: string;
  department?: string;
  due_date?: string;
  estimated_hours?: number;
  progress_percentage: number;
  risk_level?: string;
  checklist_items?: any[];
  // Enhanced fields
  notes?: string;
  bmr_number?: string;
  bpr_number?: string;
  po_number?: string;
  equipment_number?: string;
}

interface EditTaskModalProps {
  isOpen: boolean;
  task: QATask;
  onClose: () => void;
  onSuccess: () => void;
}

const EditTaskModal: React.FC<EditTaskModalProps> = ({ isOpen, task, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    priority: 'MEDIUM',
    status: 'NOT_STARTED',
    assigned_to: '',
    assigned_employee: '',
    department: '',
    due_date: '',
    estimated_hours: '',
    progress_percentage: 0,
    risk_level: '',
    // Enhanced fields
    notes: '',
    bmr_number: '',
    bpr_number: '',
    po_number: '',
    equipment_number: ''
  });
  const [checklistItems, setChecklistItems] = useState<Array<{ text: string; completed: boolean }>>([]);
  const [newChecklistItem, setNewChecklistItem] = useState('');
  const [loading, setLoading] = useState(false);

  // New: employees list
  const [employees, setEmployees] = useState<Array<{ assignment_id: string; employee_name: string }>>([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  
  // Enhanced: equipment and PO lists
  const [equipment, setEquipment] = useState<Array<{ equipment_id: string; equipment_code: string; equipment_name: string }>>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<Array<{ po_id: string; po_number: string }>>([]);
  const [equipmentLoading, setEquipmentLoading] = useState(false);
  const [poLoading, setPoLoading] = useState(false);

  useEffect(() => {
    // fetch employees whenever modal opens
    if (!isOpen) return;
    
    const fetchEmployees = async () => {
      try {
        setEmployeesLoading(true);
        const res = await fetch('/api/qa-assignment/assignments');
        const data = await res.json();
        if (data.success) {
          setEmployees(data.data.map((a: any) => ({ assignment_id: a.assignment_id, employee_name: a.employee_name })));
        } else {
          setEmployees([]);
        }
      } catch (err) {
        console.error('Failed to load employees', err);
        setEmployees([]);
      } finally {
        setEmployeesLoading(false);
      }
    };

    const fetchEquipment = async () => {
      try {
        setEquipmentLoading(true);
        const res = await fetch('/api/qa-assignment/equipment');
        const data = await res.json();
        if (data.success) {
          setEquipment(data.data.map((e: any) => ({ 
            equipment_id: e.equipment_id, 
            equipment_code: e.equipment_code, 
            equipment_name: e.equipment_name 
          })));
        } else {
          setEquipment([]);
        }
      } catch (err) {
        console.error('Failed to load equipment', err);
        setEquipment([]);
      } finally {
        setEquipmentLoading(false);
      }
    };

    const fetchPurchaseOrders = async () => {
      try {
        setPoLoading(true);
        const res = await fetch('/api/qa-assignment/purchase-orders');
        const data = await res.json();
        if (data.success) {
          setPurchaseOrders(data.data.map((p: any) => ({ 
            po_id: p.po_id, 
            po_number: p.po_number 
          })));
        } else {
          setPurchaseOrders([]);
        }
      } catch (err) {
        console.error('Failed to load purchase orders', err);
        setPurchaseOrders([]);
      } finally {
        setPoLoading(false);
      }
    };

    fetchEmployees();
    fetchEquipment();
    fetchPurchaseOrders();
  }, [isOpen]);

  useEffect(() => {
    if (task) {
      setFormData({
        title: task.title || '',
        description: task.description || '',
        category: task.category || '',
        priority: task.priority || 'MEDIUM',
        status: task.status || 'NOT_STARTED',
        assigned_to: task.assigned_to || '',
        assigned_employee: task.assigned_employee || '',
        department: task.department || '',
        due_date: task.due_date ? task.due_date.split('T')[0] : '',
        estimated_hours: task.estimated_hours?.toString() || '',
        progress_percentage: task.progress_percentage || 0,
        risk_level: task.risk_level || '',
        // Enhanced fields
        notes: task.notes || '',
        bmr_number: task.bmr_number || '',
        bpr_number: task.bpr_number || '',
        po_number: task.po_number || '',
        equipment_number: task.equipment_number || ''
      });
      setChecklistItems(task.checklist_items || []);
    }
  }, [task]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`/api/qa-assignment/tasks/${task.task_id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...formData,
          estimated_hours: formData.estimated_hours ? parseInt(formData.estimated_hours) : null,
          checklist_items: checklistItems
        })
      });

      if (response.ok) {
        onSuccess();
      } else {
        const err = await response.json().catch(() => null);
        console.error('Update task failed', err);
      }
    } catch (error) {
      console.error('Error updating task:', error);
    } finally {
      setLoading(false);
    }
  };

  const addChecklistItem = () => {
    if (newChecklistItem.trim()) {
      setChecklistItems([...checklistItems, { text: newChecklistItem.trim(), completed: false }]);
      setNewChecklistItem('');
    }
  };

  const removeChecklistItem = (index: number) => {
    setChecklistItems(checklistItems.filter((_, i) => i !== index));
  };

  const toggleChecklistItem = (index: number) => {
    const updatedItems = [...checklistItems];
    updatedItems[index].completed = !updatedItems[index].completed;
    setChecklistItems(updatedItems);
  };

  // Helper function to determine which enhanced fields to show
  const shouldShowBMR = () => formData.category === 'BMR';
  const shouldShowBPR = () => formData.category === 'BPR';
  const shouldShowPO = () => formData.category === 'Incoming Material Inspection' || formData.category.includes('Material');
  const shouldShowEquipment = () => formData.category === 'Equipment Qualification & Maintenance' || formData.category === 'Calibration';

  if (!isOpen || !task) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Edit Task - {task.task_number}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Task Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Status and Progress */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status *
              </label>
              <select
                required
                value={formData.status}
                onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="NOT_STARTED">Not Started</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="ON_HOLD">On Hold</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Progress Percentage
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={formData.progress_percentage}
                onChange={(e) => setFormData(prev => ({ ...prev, progress_percentage: parseInt(e.target.value) || 0 }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Category and Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category *
              </label>
              <select
                required
                value={formData.category}
                onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select category</option>
                <option value="Equipment Qualification & Maintenance">Equipment Qualification & Maintenance</option>
                <option value="Quality Control">Quality Control</option>
                <option value="Incoming Material Inspection">Incoming Material Inspection</option>
                <option value="Batch Release Review">Batch Release Review</option>
                <option value="Supplier Audit Preparation">Supplier Audit Preparation</option>
                <option value="BMR">BMR - Batch Manufacturing Record</option>
                <option value="BPR">BPR - Batch Production Record</option>
                <option value="Calibration">Calibration</option>
                <option value="Validation">Validation</option>
                <option value="Documentation Review">Documentation Review</option>
                <option value="Training & Compliance">Training & Compliance</option>
                <option value="Investigation">Investigation</option>
                <option value="Change Control">Change Control</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Priority *
              </label>
              <select
                required
                value={formData.priority}
                onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
          </div>

          {/* Assignment */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Assigned Team
              </label>
              <input
                type="text"
                value={formData.assigned_to}
                onChange={(e) => setFormData(prev => ({ ...prev, assigned_to: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Assigned Employee
              </label>
              <select
                value={formData.assigned_employee}
                onChange={(e) => setFormData(prev => ({ ...prev, assigned_employee: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{employeesLoading ? 'Loading employees...' : 'Select employee (optional)'}</option>
                {employees.map(emp => (
                  <option key={emp.assignment_id} value={emp.employee_name}>
                    {emp.employee_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Department, Due Date, Hours */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Department
              </label>
              <input
                type="text"
                value={formData.department}
                onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={formData.due_date}
                onChange={(e) => setFormData(prev => ({ ...prev, due_date: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Estimated Hours
              </label>
              <input
                type="number"
                min="1"
                value={formData.estimated_hours}
                onChange={(e) => setFormData(prev => ({ ...prev, estimated_hours: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Risk Level */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Risk Level
            </label>
            <select
              value={formData.risk_level}
              onChange={(e) => setFormData(prev => ({ ...prev, risk_level: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select risk level</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Enhanced Task Fields - Notes (always shown) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Add task notes or additional information..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Category-specific Fields */}
          {(shouldShowBMR() || shouldShowBPR() || shouldShowPO() || shouldShowEquipment()) && (
            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-blue-900 mb-3 flex items-center">
                <Hash className="h-4 w-4 mr-2" />
                Category-Specific Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* BMR Number */}
                {shouldShowBMR() && (
                  <div>
                    <label className="block text-sm font-medium text-blue-700 mb-1">
                      BMR Number
                    </label>
                    <input
                      type="text"
                      value={formData.bmr_number}
                      onChange={(e) => setFormData(prev => ({ ...prev, bmr_number: e.target.value }))}
                      placeholder="Enter BMR number..."
                      className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                    />
                  </div>
                )}

                {/* BPR Number */}
                {shouldShowBPR() && (
                  <div>
                    <label className="block text-sm font-medium text-blue-700 mb-1">
                      BPR Number
                    </label>
                    <input
                      type="text"
                      value={formData.bpr_number}
                      onChange={(e) => setFormData(prev => ({ ...prev, bpr_number: e.target.value }))}
                      placeholder="Enter BPR number..."
                      className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                    />
                  </div>
                )}

                {/* PO Number */}
                {shouldShowPO() && (
                  <div>
                    <label className="block text-sm font-medium text-blue-700 mb-1">
                      PO Number
                    </label>
                    <select
                      value={formData.po_number}
                      onChange={(e) => setFormData(prev => ({ ...prev, po_number: e.target.value }))}
                      className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                    >
                      <option value="">{poLoading ? 'Loading POs...' : 'Select PO (optional)'}</option>
                      {purchaseOrders.map(po => (
                        <option key={po.po_id} value={po.po_number}>
                          {po.po_number}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Equipment Number */}
                {shouldShowEquipment() && (
                  <div>
                    <label className="block text-sm font-medium text-blue-700 mb-1">
                      Equipment Number
                    </label>
                    <select
                      value={formData.equipment_number}
                      onChange={(e) => setFormData(prev => ({ ...prev, equipment_number: e.target.value }))}
                      className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                    >
                      <option value="">{equipmentLoading ? 'Loading equipment...' : 'Select equipment (optional)'}</option>
                      {equipment.map(eq => (
                        <option key={eq.equipment_id} value={eq.equipment_code}>
                          {eq.equipment_code} - {eq.equipment_name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Checklist Items */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Checklist Items
            </label>
            <div className="space-y-2">
              {checklistItems.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={item.completed}
                      onChange={() => toggleChecklistItem(index)}
                      className="rounded"
                    />
                    <span className={`text-sm ${item.completed ? 'line-through text-gray-500' : ''}`}>
                      {item.text}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeChecklistItem(index)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={newChecklistItem}
                  onChange={(e) => setNewChecklistItem(e.target.value)}
                  placeholder="Add checklist item..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addChecklistItem();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={addChecklistItem}
                  className="px-3 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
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
              Update Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditTaskModal;
