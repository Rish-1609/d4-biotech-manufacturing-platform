import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
 
interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface Material {
  qc_material_id: string;
  material_name: string;
  material_code: string;
  material_type: string;
  category?: string;
  supplier?: string;
  quality_status: string;
}
 
const CreateTaskModal: React.FC<CreateTaskModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    priority: 'MEDIUM',
    assigned_to: '', // team
    assigned_employee: '', // employee_name (from dropdown)
    department: '',
    due_date: '',
    estimated_hours: '',
    risk_level: '',
    material_id: '', // New field for selected material
    // New calendar and recurring fields
    scheduled_date: '',
    is_recurring: false,
    recurrence_pattern: '',
    recurrence_interval: 1,
    recurrence_end_date: '',
    calendar_tags: [] as string[],
    // Enhanced fields
    notes: '',
    bmr_number: '',
    bpr_number: '',
    po_number: '',
    equipment_number: ''
  });
  const [checklistItems, setChecklistItems] = useState<Array<{ text: string; completed: boolean }>>([]);
  const [newChecklistItem, setNewChecklistItem] = useState('');
  const [newCalendarTag, setNewCalendarTag] = useState('');
  const [loading, setLoading] = useState(false);

  // New: employees list
  const [employees, setEmployees] = useState<Array<{ assignment_id: string; employee_name: string }>>([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);

  // New: materials list
  const [materials, setMaterials] = useState<Material[]>([]);
  const [materialsLoading, setMaterialsLoading] = useState(false);

  // Enhanced: equipment and PO lists
  const [equipment, setEquipment] = useState<Array<{ equipment_id: string; equipment_code: string; equipment_name: string }>>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<Array<{ po_id: string; po_number: string }>>([]);
  const [equipmentLoading, setEquipmentLoading] = useState(false);
  const [poLoading, setPoLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    // fetch employee assignments to populate dropdown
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

    // fetch materials from Materials and QC
    const fetchMaterials = async () => {
      try {
        setMaterialsLoading(true);
        const res = await fetch('/api/materialsandqc');
        const data = await res.json();
        if (data.success) {
          setMaterials(data.data);
        } else {
          setMaterials([]);
        }
      } catch (err) {
        console.error('Failed to load materials', err);
        setMaterials([]);
      } finally {
        setMaterialsLoading(false);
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
    fetchMaterials();
    fetchEquipment();
    fetchPurchaseOrders();
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch('/api/qa-assignment/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...formData,
          // ensure checklist is serialized as expected by backend
          checklist_items: checklistItems
        })
      });

      if (response.ok) {
        onSuccess();
      } else {
        const err = await response.json().catch(() => null);
        console.error('Create task failed', err);
      }
    } catch (error) {
      console.error('Error creating task:', error);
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Create New QA Task</h2>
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
              placeholder="Enter task title"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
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
                <option value="BMR">BMR (Batch Manufacturing Record)</option>
                <option value="BPR">BPR (Batch Production Record)</option>
                <option value="Equipment Qualification & Maintenance">Equipment Qualification & Maintenance</option>
                <option value="Quality Control">Quality Control</option>
                <option value="Calibration">Calibration</option>
                <option value="Validation">Validation</option>
                <option value="Process Validation">Process Validation</option>
                <option value="Documentation Review">Documentation Review</option>
                <option value="Audit Management">Audit Management</option>
                <option value="Investigation">Investigation</option>
                <option value="Change Control">Change Control</option>
                <option value="Training & Compliance">Training & Compliance</option>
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

          {/* Material Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Select Material (optional)
            </label>
            <select
              value={formData.material_id}
              onChange={(e) => setFormData(prev => ({ ...prev, material_id: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">{materialsLoading ? 'Loading materials...' : 'Select material (optional)'}</option>
              {materials.map(material => (
                <option key={material.qc_material_id} value={material.qc_material_id}>
                  {material.material_name} ({material.material_code}) - {material.material_type.replace('_', ' ')}
                  {material.category && ` - ${material.category}`}
                  {material.supplier && ` - ${material.supplier}`}
                </option>
              ))}
            </select>
            {formData.material_id && (
              <div className="mt-1 text-xs text-gray-500">
                Selected material will be associated with this QA task
              </div>
            )}
          </div>

          {/* Show selected material name if present */}
          {formData.material_id && (
            <div>
              <label className="block text-sm font-medium text-gray-700">Selected Material</label>
              <div className="mt-1 text-gray-900 font-semibold">
                {materials.find(m => m.qc_material_id === formData.material_id)?.material_name || '-'}
              </div>
            </div>
          )}

          {/* Assignment and Department */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Assigned Team
              </label>
              <input
                type="text"
                value={formData.assigned_to}
                onChange={(e) => setFormData(prev => ({ ...prev, assigned_to: e.target.value }))}
                placeholder="Team name (e.g., Quality Control)"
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
                placeholder="Department"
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
                placeholder="Hours"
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

          {/* Calendar Scheduling Section */}
          <div className="border-t pt-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">📅 Calendar Scheduling</h3>
            
            {/* Scheduled Date */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Scheduled Date
                </label>
                <input
                  type="date"
                  value={formData.scheduled_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, scheduled_date: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              {/* Is Recurring Checkbox */}
              <div className="flex items-center pt-6">
                <input
                  type="checkbox"
                  id="is_recurring"
                  checked={formData.is_recurring}
                  onChange={(e) => setFormData(prev => ({ ...prev, is_recurring: e.target.checked }))}
                  className="mr-2"
                />
                <label htmlFor="is_recurring" className="text-sm font-medium text-gray-700">
                  Make this a recurring task
                </label>
              </div>
            </div>

            {/* Recurring Task Settings */}
            {formData.is_recurring && (
              <div className="bg-blue-50 p-4 rounded-lg space-y-4">
                <h4 className="text-sm font-medium text-blue-900">Recurring Task Settings</h4>
                
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Repeat Every
                    </label>
                    <select
                      value={formData.recurrence_pattern}
                      onChange={(e) => setFormData(prev => ({ ...prev, recurrence_pattern: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select pattern</option>
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Interval
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="12"
                      value={formData.recurrence_interval}
                      onChange={(e) => setFormData(prev => ({ ...prev, recurrence_interval: parseInt(e.target.value) || 1 }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={formData.recurrence_end_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, recurrence_end_date: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Calendar Tags */}
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Calendar Tags
              </label>
              <div className="flex flex-wrap gap-2 mb-2">
                {formData.calendar_tags.map((tag, index) => (
                  <span key={index} className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                    {tag}
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ 
                        ...prev, 
                        calendar_tags: prev.calendar_tags.filter((_, i) => i !== index) 
                      }))}
                      className="ml-1 text-blue-600 hover:text-blue-800"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={newCalendarTag}
                  onChange={(e) => setNewCalendarTag(e.target.value)}
                  placeholder="Add calendar tag..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (newCalendarTag.trim() && !formData.calendar_tags.includes(newCalendarTag.trim())) {
                        setFormData(prev => ({ 
                          ...prev, 
                          calendar_tags: [...prev.calendar_tags, newCalendarTag.trim()]
                        }));
                        setNewCalendarTag('');
                      }
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newCalendarTag.trim() && !formData.calendar_tags.includes(newCalendarTag.trim())) {
                      setFormData(prev => ({ 
                        ...prev, 
                        calendar_tags: [...prev.calendar_tags, newCalendarTag.trim()]
                      }));
                      setNewCalendarTag('');
                    }
                  }}
                  className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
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
              placeholder="Detailed task description..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Checklist Items */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Checklist Items
            </label>
            <div className="space-y-2">
              {checklistItems.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <span className="text-sm">{item.text}</span>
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
              Create Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateTaskModal;
