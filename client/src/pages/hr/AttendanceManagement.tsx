import React, { useEffect, useState } from 'react';
import { Plus, Eye, Edit, Trash2, Search, Clock, Calendar, Users, TrendingUp, AlertCircle } from 'lucide-react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface AttendanceRecord {
  attendance_id: string;
  employee_id: string;
  date: string;
  check_in?: string;
  check_out?: string;
  total_hours?: number;
  break_duration?: number;
  overtime_hours?: number;
  status: string;
  attendance_type: string;
  location?: string;
  device_id?: string;
  remarks?: string;
  approved_by?: string;
  employee?: {
    employee_id: string;
    employee_code: string;
    first_name: string;
    last_name: string;
    department?: string;
    job_title?: string;
  };
}

interface Employee {
  employee_id: string;
  first_name: string;
  last_name: string;
  employee_code: string;
  department?: string;
}

const AttendanceManagement: React.FC = () => {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showView, setShowView] = useState(false);
  const [selected, setSelected] = useState<AttendanceRecord | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Filters
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFromFilter, setDateFromFilter] = useState('');
  const [dateToFilter, setDateToFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');

  const [stats, setStats] = useState({
    totalRecords: 0,
    presentToday: 0,
    avgHoursPerDay: 0,
    attendanceRate: 0,
    lateCount: 0
  });

  const [form, setForm] = useState({
    employee_id: '',
    date: new Date().toISOString().split('T')[0],
    check_in: '',
    check_out: '',
    status: 'PRESENT',
    attendance_type: 'REGULAR',
    location: '',
    remarks: ''
  });

  useEffect(() => {
    load();
    loadEmployees();
    loadStats();
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      load();
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [searchTerm, employeeFilter, statusFilter, dateFromFilter, dateToFilter, departmentFilter]);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (employeeFilter) params.append('employee_id', employeeFilter);
      if (statusFilter) params.append('status', statusFilter);
      if (dateFromFilter) params.append('date_from', dateFromFilter);
      if (dateToFilter) params.append('date_to', dateToFilter);
      if (departmentFilter) params.append('department', departmentFilter);

      const res = await api.get(`/employees/attendance?${params.toString()}`);
      if (res.data?.success) {
        setRecords(res.data.data || []);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load attendance records');
    } finally {
      setLoading(false);
    }
  };

  const loadEmployees = async () => {
    try {
      const res = await api.get('/employees');
      if (res.data?.success) {
        setEmployees(res.data.data.employees || []);
      }
    } catch (err) {
      console.error('Failed to load employees:', err);
    }
  };

  const loadStats = async () => {
    try {
      const res = await api.get('/employees/attendance/stats');
      if (res.data?.success) {
        setStats(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const res = await api.post('/employees/attendance', form);
      if (res.data?.success) {
        toast.success('Attendance record created successfully');
        setShowCreate(false);
        resetForm();
        load();
        loadStats();
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.error || 'Failed to create attendance record');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setFormLoading(true);
    try {
      const res = await api.put(`/employees/attendance/${selected.attendance_id}`, form);
      if (res.data?.success) {
        toast.success('Attendance record updated successfully');
        setShowEdit(false);
        setSelected(null);
        resetForm();
        load();
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.error || 'Failed to update attendance record');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this attendance record?')) return;
    try {
      const res = await api.delete(`/employees/attendance/${id}`);
      if (res.data?.success) {
        toast.success('Attendance record deleted successfully');
        load();
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.error || 'Failed to delete attendance record');
    }
  };

  const openCreate = () => {
    resetForm();
    setShowCreate(true);
  };

  const openView = (record: AttendanceRecord) => {
    setSelected(record);
    setShowView(true);
  };

  const openEdit = (record: AttendanceRecord) => {
    setSelected(record);
    setForm({
      employee_id: record.employee_id,
      date: new Date(record.date).toISOString().split('T')[0],
      check_in: record.check_in ? new Date(record.check_in).toTimeString().slice(0, 5) : '',
      check_out: record.check_out ? new Date(record.check_out).toTimeString().slice(0, 5) : '',
      status: record.status,
      attendance_type: record.attendance_type,
      location: record.location || '',
      remarks: record.remarks || ''
    });
    setShowEdit(true);
  };

  const resetForm = () => {
    setForm({
      employee_id: '',
      date: new Date().toISOString().split('T')[0],
      check_in: '',
      check_out: '',
      status: 'PRESENT',
      attendance_type: 'REGULAR',
      location: '',
      remarks: ''
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PRESENT': return 'bg-green-100 text-green-700';
      case 'ABSENT': return 'bg-red-100 text-red-700';
      case 'LATE': return 'bg-yellow-100 text-yellow-700';
      case 'HALF_DAY': return 'bg-orange-100 text-orange-700';
      case 'WORK_FROM_HOME': return 'bg-blue-100 text-blue-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const filtered = records.filter(record => {
    const searchLower = searchTerm.toLowerCase();
    return (
      record.employee?.first_name.toLowerCase().includes(searchLower) ||
      record.employee?.last_name.toLowerCase().includes(searchLower) ||
      record.employee?.employee_code.toLowerCase().includes(searchLower)
    );
  });

  const formatTime = (timeString?: string) => {
    if (!timeString) return '-';
    return new Date(timeString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatHours = (hours?: number) => {
    if (!hours) return '-';
    return `${hours.toFixed(1)}h`;
  };

  return (
    <div className="space-y-6 text-black">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Attendance Management</h1>
          <p className="text-gray-600">Track and manage employee attendance records</p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={openCreate} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" /> Quick Entry
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white border rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-blue-600">{stats.totalRecords}</div>
            <div className="text-sm text-gray-600">Total Records</div>
          </div>
          <Calendar className="h-8 w-8 text-blue-600" />
        </div>
        <div className="bg-green-50 border border-green-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-green-700">{stats.attendanceRate}%</div>
            <div className="text-sm text-green-700">Attendance Rate</div>
          </div>
          <TrendingUp className="h-8 w-8 text-green-700" />
        </div>
        <div className="bg-purple-50 border border-purple-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-purple-700">{stats.avgHoursPerDay}h</div>
            <div className="text-sm text-purple-700">Avg Hours/Day</div>
          </div>
          <Clock className="h-8 w-8 text-purple-700" />
        </div>
        <div className="bg-red-50 border border-red-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-red-700">{stats.lateCount}</div>
            <div className="text-sm text-red-700">Late Arrivals</div>
          </div>
          <AlertCircle className="h-8 w-8 text-red-700" />
        </div>
        <div className="bg-orange-50 border border-orange-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-orange-700">{stats.presentToday}</div>
            <div className="text-sm text-orange-700">Present Today</div>
          </div>
          <Users className="h-8 w-8 text-orange-700" />
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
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
            value={employeeFilter}
            onChange={e => setEmployeeFilter(e.target.value)}
            options={[
              { value: '', label: 'All Employees' },
              ...employees.map(emp => ({ 
                value: emp.employee_id, 
                label: `${emp.first_name} ${emp.last_name}` 
              }))
            ]}
          />
          <Select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            options={[
              { value: '', label: 'All Status' },
              { value: 'PRESENT', label: 'Present' },
              { value: 'ABSENT', label: 'Absent' },
              { value: 'LATE', label: 'Late' },
              { value: 'HALF_DAY', label: 'Half Day' },
              { value: 'WORK_FROM_HOME', label: 'Work From Home' }
            ]}
          />
          <Input
            type="date"
            value={dateFromFilter}
            onChange={e => setDateFromFilter(e.target.value)}
            placeholder="From Date"
          />
          <Input
            type="date"
            value={dateToFilter}
            onChange={e => setDateToFilter(e.target.value)}
            placeholder="To Date"
          />
          <Button 
            variant="outline" 
            onClick={() => {
              setEmployeeFilter('');
              setStatusFilter('');
              setDateFromFilter('');
              setDateToFilter('');
              setDepartmentFilter('');
              setSearchTerm('');
            }}
          >
            Clear
          </Button>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="p-6 text-center">Loading...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left">EMPLOYEE</th>
                  <th className="px-6 py-3 text-left">DATE</th>
                  <th className="px-6 py-3 text-left">CHECK IN</th>
                  <th className="px-6 py-3 text-left">CHECK OUT</th>
                  <th className="px-6 py-3 text-left">TOTAL HOURS</th>
                  <th className="px-6 py-3 text-left">STATUS</th>
                  <th className="px-6 py-3 text-left">REMARKS</th>
                  <th className="px-6 py-3 text-left">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-gray-500">
                      No attendance records found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((record) => (
                    <tr key={record.attendance_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <div className="font-medium">{record.employee?.first_name} {record.employee?.last_name}</div>
                          <div className="text-xs text-gray-500">{record.employee?.employee_code} • {record.employee?.department}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium">{new Date(record.date).toLocaleDateString()}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm">{formatTime(record.check_in)}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm">{formatTime(record.check_out)}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm">{formatHours(record.total_hours)}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${getStatusColor(record.status)}`}>
                          {record.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-500">{record.remarks || '-'}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openView(record)}
                            className="p-1 text-blue-600 hover:text-blue-800"
                            title="View"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => openEdit(record)}
                            className="p-1 text-green-600 hover:text-green-800"
                            title="Edit"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(record.attendance_id)}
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
        <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Quick Attendance Entry" size="md">
          <form onSubmit={handleCreate} className="space-y-4">
            <Select
              label="Employee *"
              value={form.employee_id}
              onChange={e => setForm(f => ({ ...f, employee_id: e.target.value }))}
              options={[
                { value: '', label: 'Select Employee' },
                ...employees.map(emp => ({ 
                  value: emp.employee_id, 
                  label: `${emp.first_name} ${emp.last_name} (${emp.employee_code})` 
                }))
              ]}
              required
            />
            <Input
              label="Date *"
              type="date"
              value={form.date}
              onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
              required
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Check In"
                type="time"
                value={form.check_in}
                onChange={e => setForm(f => ({ ...f, check_in: e.target.value }))}
              />
              <Input
                label="Check Out"
                type="time"
                value={form.check_out}
                onChange={e => setForm(f => ({ ...f, check_out: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Status *"
                value={form.status}
                onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                options={[
                  { value: 'PRESENT', label: 'Present' },
                  { value: 'ABSENT', label: 'Absent' },
                  { value: 'LATE', label: 'Late' },
                  { value: 'HALF_DAY', label: 'Half Day' },
                  { value: 'WORK_FROM_HOME', label: 'Work From Home' }
                ]}
                required
              />
              <Input
                label="Location"
                value={form.location}
                onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                placeholder="Office/WFH"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Remarks</label>
              <textarea
                className="w-full rounded-md border border-gray-300 p-3"
                rows={2}
                value={form.remarks}
                onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))}
                placeholder="Optional remarks..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={formLoading}>
                Add Attendance
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* View Modal */}
      {showView && selected && (
        <Modal isOpen={showView} onClose={() => setShowView(false)} title="Attendance Details" size="md">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h2 className="text-lg font-bold">{selected.employee?.first_name} {selected.employee?.last_name}</h2>
                <p className="text-gray-600">{selected.employee?.employee_code} • {selected.employee?.department}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div><strong>Date:</strong> {new Date(selected.date).toLocaleDateString()}</div>
              <div><strong>Status:</strong> <span className={`px-2 py-1 rounded text-xs ${getStatusColor(selected.status)}`}>{selected.status}</span></div>
              <div><strong>Check In:</strong> {formatTime(selected.check_in)}</div>
              <div><strong>Check Out:</strong> {formatTime(selected.check_out)}</div>
              <div><strong>Total Hours:</strong> {formatHours(selected.total_hours)}</div>
              <div><strong>Location:</strong> {selected.location || '-'}</div>
            </div>

            {selected.remarks && (
              <div>
                <strong>Remarks:</strong>
                <p className="text-gray-600 mt-1">{selected.remarks}</p>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Edit Modal */}
      {showEdit && selected && (
        <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit Attendance Record" size="md">
          <form onSubmit={handleEdit} className="space-y-4">
            <Select
              label="Employee *"
              value={form.employee_id}
              onChange={e => setForm(f => ({ ...f, employee_id: e.target.value }))}
              options={[
                { value: '', label: 'Select Employee' },
                ...employees.map(emp => ({ 
                  value: emp.employee_id, 
                  label: `${emp.first_name} ${emp.last_name}` 
                }))
              ]}
              required
            />
            <Input
              label="Date *"
              type="date"
              value={form.date}
              onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
              required
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Check In"
                type="time"
                value={form.check_in}
                onChange={e => setForm(f => ({ ...f, check_in: e.target.value }))}
              />
              <Input
                label="Check Out"
                type="time"
                value={form.check_out}
                onChange={e => setForm(f => ({ ...f, check_out: e.target.value }))}
              />
            </div>
            <Select
              label="Status *"
              value={form.status}
              onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
              options={[
                { value: 'PRESENT', label: 'Present' },
                { value: 'ABSENT', label: 'Absent' },
                { value: 'LATE', label: 'Late' },
                { value: 'HALF_DAY', label: 'Half Day' },
                { value: 'WORK_FROM_HOME', label: 'Work From Home' }
              ]}
              required
            />
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Remarks</label>
              <textarea
                className="w-full rounded-md border border-gray-300 p-3"
                rows={2}
                value={form.remarks}
                onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowEdit(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={formLoading}>
                Update Record
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default AttendanceManagement;
