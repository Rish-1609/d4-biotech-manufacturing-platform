import React, { useEffect, useState } from 'react';
import { Plus, Eye, Edit, Trash2, Search, User, Phone, Mail, MapPin, Briefcase, Filter, ChevronDown, X } from 'lucide-react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface Employee {
  employee_id: string;
  employee_code: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  preferred_name?: string;
  date_of_birth?: string;
  gender?: string;
  marital_status?: string;
  nationality?: string;
  email: string;
  phone?: string;
  alternate_phone?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relationship?: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  hire_date: string;
  employee_type: string;
  employment_status: string;
  job_title: string;
  department?: string;
  reporting_manager?: string;
  work_location?: string;
  employee_level?: string;
  salary?: number;
  currency: string;
  pay_frequency?: string;
  bank_account_number?: string;
  bank_name?: string;
  ifsc_code?: string;
  pan_number?: string;
  annual_leave_days: number;
  sick_leave_days: number;
  profile_picture?: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
  documents?: any[];
}

const EmployeeManagement: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showView, setShowView] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [selected, setSelected] = useState<Employee | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    onLeave: 0,
    terminated: 0
  });

  // Filters
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [departments, setDepartments] = useState<string[]>([]);

  const [form, setForm] = useState<Partial<Employee>>({
    first_name: '',
    last_name: '',
    email: '',
    hire_date: '',
    employee_type: 'FULL_TIME',
    employment_status: 'ACTIVE',
    job_title: '',
    currency: 'INR',
    annual_leave_days: 21,
    sick_leave_days: 12
  });

  useEffect(() => {
    load();
    loadDepartments();
  }, []);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (departmentFilter) params.append('department', departmentFilter);
      if (statusFilter) params.append('employment_status', statusFilter);
      if (typeFilter) params.append('employee_type', typeFilter);

      const res = await api.get(`/employees?${params.toString()}`);
      if (res.data?.success) {
        setEmployees(res.data.data.employees || []);
        setStats(res.data.data.stats || stats);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load employees');
    } finally {
      setLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      const res = await api.get('/employees/lookup/departments');
      if (res.data?.success) {
        setDepartments(res.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load departments:', err);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      load();
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [searchTerm, departmentFilter, statusFilter, typeFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const res = await api.post('/employees', form);
      if (res.data?.success) {
        toast.success('Employee created successfully');
        setShowCreate(false);
        resetForm();
        load();
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.error || 'Failed to create employee');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setFormLoading(true);
    try {
      const res = await api.put(`/employees/${selected.employee_id}`, form);
      if (res.data?.success) {
        toast.success('Employee updated successfully');
        setShowEdit(false);
        setSelected(null);
        resetForm();
        load();
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.error || 'Failed to update employee');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this employee? This action cannot be undone.')) return;
    try {
      const res = await api.delete(`/employees/${id}`);
      if (res.data?.success) {
        toast.success('Employee deleted successfully');
        load();
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.error || 'Failed to delete employee');
    }
  };

  const openCreate = () => {
    resetForm();
    setShowCreate(true);
  };

  const openView = (employee: Employee) => {
    setSelected(employee);
    setShowView(true);
  };

  const openEdit = (employee: Employee) => {
    setSelected(employee);
    setForm({
      ...employee,
      date_of_birth: employee.date_of_birth ? new Date(employee.date_of_birth).toISOString().split('T')[0] : '',
      hire_date: employee.hire_date ? new Date(employee.hire_date).toISOString().split('T')[0] : ''
    });
    setShowEdit(true);
  };

  const resetForm = () => {
    setForm({
      first_name: '',
      last_name: '',
      email: '',
      hire_date: '',
      employee_type: 'FULL_TIME',
      employment_status: 'ACTIVE',
      job_title: '',
      currency: 'INR',
      annual_leave_days: 21,
      sick_leave_days: 12
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-100 text-green-700';
      case 'INACTIVE': return 'bg-gray-100 text-gray-700';
      case 'ON_LEAVE': return 'bg-yellow-100 text-yellow-700';
      case 'TERMINATED': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'FULL_TIME': return 'bg-blue-100 text-blue-700';
      case 'PART_TIME': return 'bg-purple-100 text-purple-700';
      case 'CONTRACT': return 'bg-orange-100 text-orange-700';
      case 'INTERN': return 'bg-pink-100 text-pink-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const filtered = employees.filter(emp => {
    const searchLower = searchTerm.toLowerCase();
    return (
      emp.first_name.toLowerCase().includes(searchLower) ||
      emp.last_name.toLowerCase().includes(searchLower) ||
      emp.employee_code.toLowerCase().includes(searchLower) ||
      emp.email.toLowerCase().includes(searchLower) ||
      emp.job_title.toLowerCase().includes(searchLower) ||
      (emp.department || '').toLowerCase().includes(searchLower)
    );
  });

  return (
    <div className="space-y-6 text-black">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Employee Management</h1>
          <p className="text-gray-600">Manage employee information and records</p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={openCreate} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" /> Add Employee
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white border rounded-lg p-4">
          <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
          <div className="text-sm text-gray-600">Total Employees</div>
        </div>
        <div className="bg-green-50 border border-green-100 rounded-lg p-4">
          <div className="text-2xl font-bold text-green-700">{stats.active}</div>
          <div className="text-sm text-green-700">Active</div>
        </div>
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4">
          <div className="text-2xl font-bold text-gray-700">{stats.inactive}</div>
          <div className="text-sm text-gray-700">Inactive</div>
        </div>
        <div className="bg-yellow-50 border border-yellow-100 rounded-lg p-4">
          <div className="text-2xl font-bold text-yellow-700">{stats.onLeave}</div>
          <div className="text-sm text-yellow-700">On Leave</div>
        </div>
        <div className="bg-red-50 border border-red-100 rounded-lg p-4">
          <div className="text-2xl font-bold text-red-700">{stats.terminated}</div>
          <div className="text-sm text-red-700">Terminated</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              className="pl-10 pr-4 py-2 border rounded-lg w-full"
              placeholder="Search employees..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          <Select
            value={departmentFilter}
            onChange={e => setDepartmentFilter(e.target.value)}
            options={[
              { value: '', label: 'All Departments' },
              ...departments.map(dept => ({ value: dept, label: dept }))
            ]}
          />
          <Select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            options={[
              { value: '', label: 'All Status' },
              { value: 'ACTIVE', label: 'Active' },
              { value: 'INACTIVE', label: 'Inactive' },
              { value: 'ON_LEAVE', label: 'On Leave' },
              { value: 'TERMINATED', label: 'Terminated' }
            ]}
          />
          <Select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value)}
            options={[
              { value: '', label: 'All Types' },
              { value: 'FULL_TIME', label: 'Full Time' },
              { value: 'PART_TIME', label: 'Part Time' },
              { value: 'CONTRACT', label: 'Contract' },
              { value: 'INTERN', label: 'Intern' }
            ]}
          />
        </div>
      </div>

      {/* Employee Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="p-6 text-center">Loading...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left">EMPLOYEE</th>
                  <th className="px-6 py-3 text-left">CONTACT</th>
                  <th className="px-6 py-3 text-left">POSITION</th>
                  <th className="px-6 py-3 text-left">EMPLOYMENT</th>
                  <th className="px-6 py-3 text-left">STATUS</th>
                  <th className="px-6 py-3 text-left">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-gray-500">
                      No employees found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((employee) => (
                    <tr key={employee.employee_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <User className="h-5 w-5 text-blue-600" />
                          </div>
                          <div>
                            <div className="font-medium">{employee.first_name} {employee.last_name}</div>
                            <div className="text-xs text-gray-500">{employee.employee_code}</div>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1 text-sm">
                            <Mail className="h-3 w-3 text-gray-400" />
                            <span>{employee.email}</span>
                          </div>
                          {employee.phone && (
                            <div className="flex items-center gap-1 text-sm text-gray-500">
                              <Phone className="h-3 w-3 text-gray-400" />
                              <span>{employee.phone}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div>
                          <div className="font-medium">{employee.job_title}</div>
                          <div className="text-xs text-gray-500">{employee.department || '-'}</div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${getTypeColor(employee.employee_type)}`}>
                            {employee.employee_type.replace('_', ' ')}
                          </span>
                          <div className="text-xs text-gray-500">
                            Hired: {new Date(employee.hire_date).toLocaleDateString()}
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${getStatusColor(employee.employment_status)}`}>
                          {employee.employment_status.replace('_', ' ')}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openView(employee)}
                            className="p-1 text-blue-600 hover:text-blue-800"
                            title="View"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => openEdit(employee)}
                            className="p-1 text-green-600 hover:text-green-800"
                            title="Edit"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(employee.employee_id)}
                            className="p-1 text-red-600 hover:text-red-800"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Add New Employee" size="lg">
          <form onSubmit={handleCreate} className="space-y-6">
            {/* Basic Information */}
            <div>
              <h3 className="text-lg font-medium mb-4">Basic Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="First Name *"
                  value={form.first_name || ''}
                  onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))}
                  required
                />
                <Input
                  label="Last Name *"
                  value={form.last_name || ''}
                  onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))}
                  required
                />
                <Input
                  label="Middle Name"
                  value={form.middle_name || ''}
                  onChange={e => setForm(f => ({ ...f, middle_name: e.target.value }))}
                />
                <Input
                  label="Preferred Name"
                  value={form.preferred_name || ''}
                  onChange={e => setForm(f => ({ ...f, preferred_name: e.target.value }))}
                />
                <Input
                  label="Date of Birth"
                  type="date"
                  value={form.date_of_birth || ''}
                  onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))}
                />
                <Select
                  label="Gender"
                  value={form.gender || ''}
                  onChange={e => setForm(f => ({ ...f, gender: e.target.value }))}
                  options={[
                    { value: '', label: 'Select Gender' },
                    { value: 'MALE', label: 'Male' },
                    { value: 'FEMALE', label: 'Female' },
                    { value: 'OTHER', label: 'Other' }
                  ]}
                />
              </div>
            </div>

            {/* Contact Information */}
            <div>
              <h3 className="text-lg font-medium mb-4">Contact Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Email *"
                  type="email"
                  value={form.email || ''}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  required
                />
                <Input
                  label="Phone"
                  value={form.phone || ''}
                  onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                />
                <Input
                  label="Address"
                  value={form.address || ''}
                  onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                />
                <Input
                  label="City"
                  value={form.city || ''}
                  onChange={e => setForm(f => ({ ...f, city: e.target.value }))}
                />
              </div>
            </div>

            {/* Employment Information */}
            <div>
              <h3 className="text-lg font-medium mb-4">Employment Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Job Title *"
                  value={form.job_title || ''}
                  onChange={e => setForm(f => ({ ...f, job_title: e.target.value }))}
                  required
                />
                <Input
                  label="Department"
                  value={form.department || ''}
                  onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
                />
                <Input
                  label="Hire Date *"
                  type="date"
                  value={form.hire_date || ''}
                  onChange={e => setForm(f => ({ ...f, hire_date: e.target.value }))}
                  required
                />
                <Select
                  label="Employee Type *"
                  value={form.employee_type || 'FULL_TIME'}
                  onChange={e => setForm(f => ({ ...f, employee_type: e.target.value }))}
                  options={[
                    { value: 'FULL_TIME', label: 'Full Time' },
                    { value: 'PART_TIME', label: 'Part Time' },
                    { value: 'CONTRACT', label: 'Contract' },
                    { value: 'INTERN', label: 'Intern' }
                  ]}
                  required
                />
                <Select
                  label="Employment Status *"
                  value={form.employment_status || 'ACTIVE'}
                  onChange={e => setForm(f => ({ ...f, employment_status: e.target.value }))}
                  options={[
                    { value: 'ACTIVE', label: 'Active' },
                    { value: 'INACTIVE', label: 'Inactive' },
                    { value: 'ON_LEAVE', label: 'On Leave' },
                    { value: 'TERMINATED', label: 'Terminated' }
                  ]}
                  required
                />
                <Input
                  label="Reporting Manager"
                  value={form.reporting_manager || ''}
                  onChange={e => setForm(f => ({ ...f, reporting_manager: e.target.value }))}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={formLoading}>
                Create Employee
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* View Modal */}
      {showView && selected && (
        <Modal isOpen={showView} onClose={() => setShowView(false)} title="Employee Details" size="lg">
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center">
                <User className="h-8 w-8 text-blue-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold">{selected.first_name} {selected.last_name}</h2>
                <p className="text-gray-600">{selected.employee_code}</p>
                <p className="text-sm text-gray-500">{selected.job_title} • {selected.department}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-medium mb-3">Contact Information</h3>
                <div className="space-y-2 text-sm">
                  <div><strong>Email:</strong> {selected.email}</div>
                  <div><strong>Phone:</strong> {selected.phone || '-'}</div>
                  <div><strong>Address:</strong> {selected.address || '-'}</div>
                </div>
              </div>
              <div>
                <h3 className="font-medium mb-3">Employment Details</h3>
                <div className="space-y-2 text-sm">
                  <div><strong>Type:</strong> {selected.employee_type}</div>
                  <div><strong>Status:</strong> {selected.employment_status}</div>
                  <div><strong>Hire Date:</strong> {new Date(selected.hire_date).toLocaleDateString()}</div>
                  <div><strong>Manager:</strong> {selected.reporting_manager || '-'}</div>
                </div>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit Modal */}
      {showEdit && selected && (
        <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit Employee" size="lg">
          <form onSubmit={handleEdit} className="space-y-6">
            {/* Basic Information */}
            <div>
              <h3 className="text-lg font-medium mb-4">Basic Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="First Name *"
                  value={form.first_name || ''}
                  onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))}
                  required
                />
                <Input
                  label="Last Name *"
                  value={form.last_name || ''}
                  onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))}
                  required
                />
                <Input
                  label="Email *"
                  type="email"
                  value={form.email || ''}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  required
                />
                <Input
                  label="Phone"
                  value={form.phone || ''}
                  onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                />
              </div>
            </div>

            {/* Employment Information */}
            <div>
              <h3 className="text-lg font-medium mb-4">Employment Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Job Title *"
                  value={form.job_title || ''}
                  onChange={e => setForm(f => ({ ...f, job_title: e.target.value }))}
                  required
                />
                <Input
                  label="Department"
                  value={form.department || ''}
                  onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
                />
                <Select
                  label="Employee Type *"
                  value={form.employee_type || 'FULL_TIME'}
                  onChange={e => setForm(f => ({ ...f, employee_type: e.target.value }))}
                  options={[
                    { value: 'FULL_TIME', label: 'Full Time' },
                    { value: 'PART_TIME', label: 'Part Time' },
                    { value: 'CONTRACT', label: 'Contract' },
                    { value: 'INTERN', label: 'Intern' }
                  ]}
                  required
                />
                <Select
                  label="Employment Status *"
                  value={form.employment_status || 'ACTIVE'}
                  onChange={e => setForm(f => ({ ...f, employment_status: e.target.value }))}
                  options={[
                    { value: 'ACTIVE', label: 'Active' },
                    { value: 'INACTIVE', label: 'Inactive' },
                    { value: 'ON_LEAVE', label: 'On Leave' },
                    { value: 'TERMINATED', label: 'Terminated' }
                  ]}
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowEdit(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={formLoading}>
                Update Employee
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default EmployeeManagement;
