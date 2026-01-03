import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, User, Calendar, Eye } from 'lucide-react';
import AddEmployeeModal from './AddEmployeeModal';
import EditEmployeeModal from './EditEmployeeModal';

interface QAAssignment {
  assignment_id: string;
  employee_name: string;
  email: string;
  role: string;
  department: string;
  location?: string;
  shift?: string;
  experience_level?: string;
  status: string;
  workload_percentage: number;
  active_tasks: number;
  completed_tasks: number;
  skills?: string[];
  certifications?: string[];
  next_training_due?: string;
}

interface EmployeeAssignmentsViewProps {
  onStatsUpdate: () => void;
}

const EmployeeAssignmentsView: React.FC<EmployeeAssignmentsViewProps> = ({ onStatsUpdate }) => {
  const [assignments, setAssignments] = useState<QAAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<QAAssignment | null>(null);

  useEffect(() => {
    fetchAssignments();
  }, [filterStatus, filterDepartment, filterRole]);

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filterStatus) params.append('status', filterStatus);
      if (filterDepartment) params.append('department', filterDepartment);
      if (filterRole) params.append('role', filterRole);

      const response = await fetch(`/api/qa-assignment/assignments?${params}`);
      const data = await response.json();
      if (data.success) {
        setAssignments(data.data);
      }
    } catch (error) {
      console.error('Error fetching assignments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEmployee = async (assignmentId: string) => {
    if (!window.confirm('Are you sure you want to delete this employee assignment?')) return;

    try {
      const response = await fetch(`/api/qa-assignment/assignments/${assignmentId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchAssignments();
        onStatsUpdate();
      }
    } catch (error) {
      console.error('Error deleting assignment:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'AVAILABLE': return 'bg-green-100 text-green-800';
      case 'BUSY': return 'bg-yellow-100 text-yellow-800';
      case 'UNAVAILABLE': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredAssignments = assignments.filter(assignment =>
    assignment.employee_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    assignment.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    assignment.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header with Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search employees, roles, or skills..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="BUSY">Busy</option>
            <option value="UNAVAILABLE">Unavailable</option>
          </select>

          <select
            value={filterDepartment}
            onChange={(e) => setFilterDepartment(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Departments</option>
            <option value="Quality Assurance">Quality Assurance</option>
            <option value="Quality Control">Quality Control</option>
            <option value="Validation">Validation</option>
          </select>

          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Roles</option>
            <option value="QA Manager">QA Manager</option>
            <option value="QC Analyst Sr.">QC Analyst Sr.</option>
            <option value="Validation Specialist">Validation Specialist</option>
            <option value="Microbiologist">Microbiologist</option>
          </select>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Add Employee</span>
        </button>
      </div>

      {/* Employee Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading employees...</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left font-medium text-gray-900">Employee</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">Role & Department</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">Status</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">Workload</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">Current Tasks</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">Skills & Certifications</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">Next Training</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredAssignments.length > 0 ? (
                filteredAssignments.map((assignment) => (
                  <tr key={assignment.assignment_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-medium">
                          {assignment.employee_name.charAt(0)}
                        </div>
                        <div className="ml-3">
                          <div className="font-medium text-gray-900">{assignment.employee_name}</div>
                          <div className="text-sm text-gray-500">{assignment.email}</div>
                          {assignment.location && (
                            <div className="text-xs text-gray-500">{assignment.location}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <div className="font-medium text-gray-900">{assignment.role}</div>
                        <div className="text-sm text-gray-500">{assignment.department}</div>
                        {assignment.shift && (
                          <div className="text-xs text-gray-500">{assignment.shift} • {assignment.experience_level}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 rounded text-xs font-medium ${getStatusColor(assignment.status)}`}>
                        {assignment.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                          <div 
                            className={`h-2 rounded-full ${
                              assignment.workload_percentage >= 75 ? 'bg-red-500' :
                              assignment.workload_percentage >= 50 ? 'bg-yellow-500' :
                              'bg-green-500'
                            }`}
                            style={{ width: `${assignment.workload_percentage}%` }}
                          ></div>
                        </div>
                        <span className="text-sm font-medium text-gray-900">
                          {assignment.workload_percentage}%
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-center">
                        <div className="text-lg font-bold text-gray-900">{assignment.active_tasks}</div>
                        <div className="text-xs text-gray-500">active</div>
                        <div className="text-xs text-gray-500">{assignment.completed_tasks} completed</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm font-medium text-gray-900">Skills:</div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {assignment.skills && assignment.skills.length > 0 ? (
                            assignment.skills.slice(0, 3).map((skill, index) => (
                              <span key={index} className="inline-flex px-2 py-1 rounded text-xs bg-blue-100 text-blue-800">
                                {skill}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-gray-400">No skills listed</span>
                          )}
                          {assignment.skills && assignment.skills.length > 3 && (
                            <span className="text-xs text-gray-500">+{assignment.skills.length - 3} more</span>
                          )}
                        </div>
                        <div className="text-sm font-medium text-gray-900 mt-2">Certifications:</div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {assignment.certifications && assignment.certifications.length > 0 ? (
                            assignment.certifications.slice(0, 2).map((cert, index) => (
                              <span key={index} className="inline-flex px-2 py-1 rounded text-xs bg-green-100 text-green-800">
                                {cert}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-gray-400">No certifications</span>
                          )}
                          {assignment.certifications && assignment.certifications.length > 2 && (
                            <span className="text-xs text-gray-500">+{assignment.certifications.length - 2} more</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {assignment.next_training_due ? (
                        <div className="flex items-center text-gray-600">
                          <Calendar className="h-4 w-4 mr-1" />
                          <span className="text-sm">
                            {new Date(assignment.next_training_due).toLocaleDateString()}
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button
                          title="Edit Employee"
                          onClick={() => {
                            setSelectedEmployee(assignment);
                            setShowEditModal(true);
                          }}
                          className="text-blue-600 hover:text-blue-800 p-1"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          title="Delete Employee"
                          onClick={() => handleDeleteEmployee(assignment.assignment_id)}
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
                  <td colSpan={8} className="px-6 py-8 text-center text-gray-500">
                    No employees found. Click "Add Employee" to add your first team member.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Employee Modal */}
      {showAddModal && (
        <AddEmployeeModal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            fetchAssignments();
            onStatsUpdate();
          }}
        />
      )}

      {/* Edit Employee Modal */}
      {showEditModal && selectedEmployee && (
        <EditEmployeeModal
          isOpen={showEditModal}
          employee={selectedEmployee}
          onClose={() => {
            setShowEditModal(false);
            setSelectedEmployee(null);
          }}
          onSuccess={() => {
            setShowEditModal(false);
            setSelectedEmployee(null);
            fetchAssignments();
            onStatsUpdate();
          }}
        />
      )}
    </div>
  );
};

export default EmployeeAssignmentsView;
