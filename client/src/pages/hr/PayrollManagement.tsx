import React, { useEffect, useState } from 'react';
import { Plus, Eye, Edit, Trash2, Search, DollarSign, Calendar, Users, TrendingUp, Settings } from 'lucide-react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface PayrollRecord {
  payroll_id: string;
  employee_id: string;
  pay_period: string;
  pay_date: string;
  basic_salary: number;
  allowances: number;
  overtime_pay: number;
  bonus: number;
  commission: number;
  gross_salary: number;
  income_tax: number;
  provident_fund: number;
  professional_tax: number;
  insurance: number;
  loan_deduction: number;
  other_deductions: number;
  total_deductions: number;
  net_salary: number;
  status: string;
  payment_method?: string;
  payment_reference?: string;
  paid_date?: string;
  working_days?: number;
  actual_days?: number;
  leave_days?: number;
  overtime_hours?: number;
  notes?: string;
  employee?: {
    employee_id: string;
    employee_code: string;
    first_name: string;
    last_name: string;
    department?: string;
    job_title?: string;
  };
  grade?: {
    grade_name: string;
    grade_level: number;
  };
}

interface PayrollGrade {
  grade_id: string;
  grade_name: string;
  grade_level: number;
  min_salary: number;
  max_salary: number;
  currency: string;
  description?: string;
  benefits?: string;
  employees?: any[];
}

interface Employee {
  employee_id: string;
  first_name: string;
  last_name: string;
  employee_code: string;
  department?: string;
}

const PayrollManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'payroll' | 'grades'>('payroll');
  const [payrollRecords, setPayrollRecords] = useState<PayrollRecord[]>([]);
  const [payrollGrades, setPayrollGrades] = useState<PayrollGrade[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modals
  const [showCreatePayroll, setShowCreatePayroll] = useState(false);
  const [showEditPayroll, setShowEditPayroll] = useState(false);
  const [showViewPayroll, setShowViewPayroll] = useState(false);
  const [showCreateGrade, setShowCreateGrade] = useState(false);
  const [showEditGrade, setShowEditGrade] = useState(false);
  
  const [selectedPayroll, setSelectedPayroll] = useState<PayrollRecord | null>(null);
  const [selectedGrade, setSelectedGrade] = useState<PayrollGrade | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Filters
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [periodFilter, setPeriodFilter] = useState('');

  const [stats, setStats] = useState({
    totalPayrolls: 0,
    processed: 0,
    totalPayout: 0,
    avgSalary: 0
  });

  const [payrollForm, setPayrollForm] = useState({
    employee_id: '',
    pay_period: new Date().toISOString().slice(0, 7), // YYYY-MM
    pay_date: new Date().toISOString().split('T')[0],
    basic_salary: '',
    allowances: '',
    overtime_pay: '',
    bonus: '',
    commission: '',
    income_tax: '',
    provident_fund: '',
    professional_tax: '',
    insurance: '',
    loan_deduction: '',
    other_deductions: '',
    working_days: '',
    actual_days: '',
    leave_days: '',
    overtime_hours: '',
    payment_method: 'BANK_TRANSFER',
    notes: ''
  });

  const [gradeForm, setGradeForm] = useState({
    grade_name: '',
    grade_level: '',
    min_salary: '',
    max_salary: '',
    description: '',
    benefits: ''
  });

  useEffect(() => {
    loadData();
    loadEmployees();
    loadStats();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'payroll') {
      const timeoutId = setTimeout(() => {
        loadPayrollRecords();
      }, 300);
      return () => clearTimeout(timeoutId);
    }
  }, [searchTerm, employeeFilter, statusFilter, periodFilter]);

  const loadData = async () => {
    if (activeTab === 'payroll') {
      await loadPayrollRecords();
    } else {
      await loadPayrollGrades();
    }
  };

  const loadPayrollRecords = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (employeeFilter) params.append('employee_id', employeeFilter);
      if (statusFilter) params.append('status', statusFilter);
      if (periodFilter) params.append('pay_period', periodFilter);

      const res = await api.get(`/employees/payroll?${params.toString()}`);
      if (res.data?.success) {
        setPayrollRecords(res.data.data || []);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load payroll records');
    } finally {
      setLoading(false);
    }
  };

  const loadPayrollGrades = async () => {
    setLoading(true);
    try {
      const res = await api.get('/employees/payroll/grades');
      if (res.data?.success) {
        setPayrollGrades(res.data.data || []);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load payroll grades');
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
      const res = await api.get('/employees/payroll/stats');
      if (res.data?.success) {
        setStats(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  };

  const handleCreatePayroll = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const res = await api.post('/employees/payroll', {
        ...payrollForm,
        basic_salary: parseFloat(payrollForm.basic_salary) || 0,
        allowances: parseFloat(payrollForm.allowances) || 0,
        overtime_pay: parseFloat(payrollForm.overtime_pay) || 0,
        bonus: parseFloat(payrollForm.bonus) || 0,
        commission: parseFloat(payrollForm.commission) || 0,
        income_tax: parseFloat(payrollForm.income_tax) || 0,
        provident_fund: parseFloat(payrollForm.provident_fund) || 0,
        professional_tax: parseFloat(payrollForm.professional_tax) || 0,
        insurance: parseFloat(payrollForm.insurance) || 0,
        loan_deduction: parseFloat(payrollForm.loan_deduction) || 0,
        other_deductions: parseFloat(payrollForm.other_deductions) || 0,
        working_days: parseInt(payrollForm.working_days) || null,
        actual_days: parseInt(payrollForm.actual_days) || null,
        leave_days: parseInt(payrollForm.leave_days) || 0,
        overtime_hours: parseFloat(payrollForm.overtime_hours) || 0
      });
      
      if (res.data?.success) {
        toast.success('Payroll record created successfully');
        setShowCreatePayroll(false);
        resetPayrollForm();
        loadPayrollRecords();
        loadStats();
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.error || 'Failed to create payroll record');
    } finally {
      setFormLoading(false);
    }
  };

  const handleCreateGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const res = await api.post('/employees/payroll/grades', {
        ...gradeForm,
        grade_level: parseInt(gradeForm.grade_level),
        min_salary: parseFloat(gradeForm.min_salary),
        max_salary: parseFloat(gradeForm.max_salary)
      });
      
      if (res.data?.success) {
        toast.success('Payroll grade created successfully');
        setShowCreateGrade(false);
        resetGradeForm();
        loadPayrollGrades();
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.error || 'Failed to create payroll grade');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEditPayroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPayroll) return;
    setFormLoading(true);
    try {
      const res = await api.put(`/employees/payroll/${selectedPayroll.payroll_id}`, {
        ...payrollForm,
        basic_salary: parseFloat(payrollForm.basic_salary) || 0,
        allowances: parseFloat(payrollForm.allowances) || 0,
        overtime_pay: parseFloat(payrollForm.overtime_pay) || 0,
        bonus: parseFloat(payrollForm.bonus) || 0,
        commission: parseFloat(payrollForm.commission) || 0,
        income_tax: parseFloat(payrollForm.income_tax) || 0,
        provident_fund: parseFloat(payrollForm.provident_fund) || 0,
        professional_tax: parseFloat(payrollForm.professional_tax) || 0,
        insurance: parseFloat(payrollForm.insurance) || 0,
        loan_deduction: parseFloat(payrollForm.loan_deduction) || 0,
        other_deductions: parseFloat(payrollForm.other_deductions) || 0,
        working_days: parseInt(payrollForm.working_days) || null,
        actual_days: parseInt(payrollForm.actual_days) || null,
        leave_days: parseInt(payrollForm.leave_days) || 0,
        overtime_hours: parseFloat(payrollForm.overtime_hours) || 0
      });
      
      if (res.data?.success) {
        toast.success('Payroll record updated successfully');
        setShowEditPayroll(false);
        setSelectedPayroll(null);
        resetPayrollForm();
        loadPayrollRecords();
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.error || 'Failed to update payroll record');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeletePayroll = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this payroll record?')) return;
    try {
      const res = await api.delete(`/employees/payroll/${id}`);
      if (res.data?.success) {
        toast.success('Payroll record deleted successfully');
        loadPayrollRecords();
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.error || 'Failed to delete payroll record');
    }
  };

  const handleDeleteGrade = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this payroll grade?')) return;
    try {
      const res = await api.delete(`/employees/payroll/grades/${id}`);
      if (res.data?.success) {
        toast.success('Payroll grade deleted successfully');
        loadPayrollGrades();
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.error || 'Failed to delete payroll grade');
    }
  };

  const openCreatePayroll = () => {
    resetPayrollForm();
    setShowCreatePayroll(true);
  };

  const openEditPayroll = (record: PayrollRecord) => {
    setSelectedPayroll(record);
    setPayrollForm({
      employee_id: record.employee_id,
      pay_period: record.pay_period,
      pay_date: new Date(record.pay_date).toISOString().split('T')[0],
      basic_salary: record.basic_salary.toString(),
      allowances: record.allowances.toString(),
      overtime_pay: record.overtime_pay.toString(),
      bonus: record.bonus.toString(),
      commission: record.commission.toString(),
      income_tax: record.income_tax.toString(),
      provident_fund: record.provident_fund.toString(),
      professional_tax: record.professional_tax.toString(),
      insurance: record.insurance.toString(),
      loan_deduction: record.loan_deduction.toString(),
      other_deductions: record.other_deductions.toString(),
      working_days: record.working_days?.toString() || '',
      actual_days: record.actual_days?.toString() || '',
      leave_days: record.leave_days?.toString() || '0',
      overtime_hours: record.overtime_hours?.toString() || '0',
      payment_method: record.payment_method || 'BANK_TRANSFER',
      notes: record.notes || ''
    });
    setShowEditPayroll(true);
  };

  const openViewPayroll = (record: PayrollRecord) => {
    setSelectedPayroll(record);
    setShowViewPayroll(true);
  };

  const openCreateGrade = () => {
    resetGradeForm();
    setShowCreateGrade(true);
  };

  const openEditGrade = (grade: PayrollGrade) => {
    setSelectedGrade(grade);
    setGradeForm({
      grade_name: grade.grade_name,
      grade_level: grade.grade_level.toString(),
      min_salary: grade.min_salary.toString(),
      max_salary: grade.max_salary.toString(),
      description: grade.description || '',
      benefits: grade.benefits || ''
    });
    setShowEditGrade(true);
  };

  const resetPayrollForm = () => {
    setPayrollForm({
      employee_id: '',
      pay_period: new Date().toISOString().slice(0, 7),
      pay_date: new Date().toISOString().split('T')[0],
      basic_salary: '',
      allowances: '',
      overtime_pay: '',
      bonus: '',
      commission: '',
      income_tax: '',
      provident_fund: '',
      professional_tax: '',
      insurance: '',
      loan_deduction: '',
      other_deductions: '',
      working_days: '',
      actual_days: '',
      leave_days: '',
      overtime_hours: '',
      payment_method: 'BANK_TRANSFER',
      notes: ''
    });
  };

  const resetGradeForm = () => {
    setGradeForm({
      grade_name: '',
      grade_level: '',
      min_salary: '',
      max_salary: '',
      description: '',
      benefits: ''
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PAID': return 'bg-green-100 text-green-700';
      case 'APPROVED': return 'bg-blue-100 text-blue-700';
      case 'DRAFT': return 'bg-gray-100 text-gray-700';
      case 'CANCELLED': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  const filtered = payrollRecords.filter(record => {
    const searchLower = searchTerm.toLowerCase();
    return (
      record.employee?.first_name.toLowerCase().includes(searchLower) ||
      record.employee?.last_name.toLowerCase().includes(searchLower) ||
      record.employee?.employee_code.toLowerCase().includes(searchLower) ||
      record.pay_period.toLowerCase().includes(searchLower)
    );
  });

  const filteredGrades = payrollGrades.filter(grade => {
    const searchLower = searchTerm.toLowerCase();
    return (
      grade.grade_name.toLowerCase().includes(searchLower) ||
      (grade.description || '').toLowerCase().includes(searchLower)
    );
  });

  return (
    <div className="space-y-6 text-black">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Payroll Management</h1>
          <p className="text-gray-600">Manage employee payroll and salary grades</p>
        </div>
        <div className="flex items-center gap-3">
          {activeTab === 'payroll' && (
            <Button onClick={openCreatePayroll} className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" /> Process Payroll
            </Button>
          )}
          {activeTab === 'grades' && (
            <Button onClick={openCreateGrade} className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" /> Add Grade
            </Button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-blue-600">{stats.totalPayrolls}</div>
            <div className="text-sm text-gray-600">Total Records</div>
          </div>
          <Calendar className="h-8 w-8 text-blue-600" />
        </div>
        <div className="bg-green-50 border border-green-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-green-700">{stats.processed}</div>
            <div className="text-sm text-green-700">Processed</div>
          </div>
          <TrendingUp className="h-8 w-8 text-green-700" />
        </div>
        <div className="bg-purple-50 border border-purple-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-purple-700">{formatCurrency(stats.totalPayout)}</div>
            <div className="text-sm text-purple-700">Total Payout</div>
          </div>
          <DollarSign className="h-8 w-8 text-purple-700" />
        </div>
        <div className="bg-orange-50 border border-orange-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-orange-700">{formatCurrency(stats.avgSalary)}</div>
            <div className="text-sm text-orange-700">Avg Salary</div>
          </div>
          <Users className="h-8 w-8 text-orange-700" />
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { key: 'payroll', label: 'Payroll Records', icon: DollarSign },
            { key: 'grades', label: 'Salary Grades', icon: Settings }
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
                activeTab === tab.key
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Payroll Records Tab */}
      {activeTab === 'payroll' && (
        <>
          {/* Filters */}
          <div className="bg-white rounded-lg shadow p-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  className="pl-10 pr-4 py-2 border rounded-lg w-full"
                  placeholder="Search payroll..."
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
                  { value: 'DRAFT', label: 'Draft' },
                  { value: 'APPROVED', label: 'Approved' },
                  { value: 'PAID', label: 'Paid' },
                  { value: 'CANCELLED', label: 'Cancelled' }
                ]}
              />
              <Input
                type="month"
                value={periodFilter}
                onChange={e => setPeriodFilter(e.target.value)}
                placeholder="Pay Period"
              />
            </div>
          </div>

          {/* Payroll Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            {loading ? (
              <div className="p-6 text-center">Loading...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left">EMPLOYEE</th>
                      <th className="px-6 py-3 text-left">PAY PERIOD</th>
                      <th className="px-6 py-3 text-left">GROSS SALARY</th>
                      <th className="px-6 py-3 text-left">DEDUCTIONS</th>
                      <th className="px-6 py-3 text-left">NET SALARY</th>
                      <th className="px-6 py-3 text-left">STATUS</th>
                      <th className="px-6 py-3 text-left">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-6 text-center text-gray-500">
                          No payroll records found.
                        </td>
                      </tr>
                    ) : (
                      filtered.map((record) => (
                        <tr key={record.payroll_id} className="hover:bg-gray-50">
                          <td className="px-6 py-4">
                            <div>
                              <div className="font-medium">{record.employee?.first_name} {record.employee?.last_name}</div>
                              <div className="text-xs text-gray-500">{record.employee?.employee_code} • {record.employee?.department}</div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-medium">{record.pay_period}</div>
                            <div className="text-xs text-gray-500">{new Date(record.pay_date).toLocaleDateString()}</div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-medium">{formatCurrency(record.gross_salary)}</div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm">{formatCurrency(record.total_deductions)}</div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-bold text-green-600">{formatCurrency(record.net_salary)}</div>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${getStatusColor(record.status)}`}>
                              {record.status}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => openViewPayroll(record)}
                                className="p-1 text-blue-600 hover:text-blue-800"
                                title="View"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => openEditPayroll(record)}
                                className="p-1 text-green-600 hover:text-green-800"
                                title="Edit"
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDeletePayroll(record.payroll_id)}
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
        </>
      )}

      {/* Grades Tab */}
      {activeTab === 'grades' && (
        <>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                className="pl-10 pr-4 py-2 border rounded-lg w-full"
                placeholder="Search grades..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredGrades.map((grade) => (
              <div key={grade.grade_id} className="bg-white border rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold">{grade.grade_name}</h3>
                  <span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-700">
                    Level {grade.grade_level}
                  </span>
                </div>
                <div className="space-y-2 mb-4">
                  <div><strong>Salary Range:</strong> {formatCurrency(grade.min_salary)} - {formatCurrency(grade.max_salary)}</div>
                  <div><strong>Employees:</strong> {grade.employees?.length || 0}</div>
                  {grade.description && <div><strong>Description:</strong> {grade.description}</div>}
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditGrade(grade)}
                  >
                    <Edit className="h-3 w-3 mr-1" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDeleteGrade(grade.grade_id)}
                    className="text-red-600 hover:text-red-800"
                  >
                    <Trash2 className="h-3 w-3 mr-1" />
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Create Payroll Modal */}
      {showCreatePayroll && (
        <Modal isOpen={showCreatePayroll} onClose={() => setShowCreatePayroll(false)} title="Process Payroll" size="lg">
          <form onSubmit={handleCreatePayroll} className="space-y-6">
            {/* Basic Info */}
            <div>
              <h3 className="text-lg font-medium mb-4">Payroll Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select
                  label="Employee *"
                  value={payrollForm.employee_id}
                  onChange={e => setPayrollForm(f => ({ ...f, employee_id: e.target.value }))}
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
                  label="Pay Period *"
                  type="month"
                  value={payrollForm.pay_period}
                  onChange={e => setPayrollForm(f => ({ ...f, pay_period: e.target.value }))}
                  required
                />
                <Input
                  label="Pay Date *"
                  type="date"
                  value={payrollForm.pay_date}
                  onChange={e => setPayrollForm(f => ({ ...f, pay_date: e.target.value }))}
                  required
                />
              </div>
            </div>

            {/* Earnings */}
            <div>
              <h3 className="text-lg font-medium mb-4">Earnings</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Basic Salary *"
                  type="number"
                  min="0"
                  step="0.01"
                  value={payrollForm.basic_salary}
                  onChange={e => setPayrollForm(f => ({ ...f, basic_salary: e.target.value }))}
                  required
                />
                <Input
                  label="Allowances"
                  type="number"
                  min="0"
                  step="0.01"
                  value={payrollForm.allowances}
                  onChange={e => setPayrollForm(f => ({ ...f, allowances: e.target.value }))}
                />
                <Input
                  label="Overtime Pay"
                  type="number"
                  min="0"
                  step="0.01"
                  value={payrollForm.overtime_pay}
                  onChange={e => setPayrollForm(f => ({ ...f, overtime_pay: e.target.value }))}
                />
                <Input
                  label="Bonus"
                  type="number"
                  min="0"
                  step="0.01"
                  value={payrollForm.bonus}
                  onChange={e => setPayrollForm(f => ({ ...f, bonus: e.target.value }))}
                />
              </div>
            </div>

            {/* Deductions */}
            <div>
              <h3 className="text-lg font-medium mb-4">Deductions</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Income Tax"
                  type="number"
                  min="0"
                  step="0.01"
                  value={payrollForm.income_tax}
                  onChange={e => setPayrollForm(f => ({ ...f, income_tax: e.target.value }))}
                />
                <Input
                  label="Provident Fund"
                  type="number"
                  min="0"
                  step="0.01"
                  value={payrollForm.provident_fund}
                  onChange={e => setPayrollForm(f => ({ ...f, provident_fund: e.target.value }))}
                />
                <Input
                  label="Professional Tax"
                  type="number"
                  min="0"
                  step="0.01"
                  value={payrollForm.professional_tax}
                  onChange={e => setPayrollForm(f => ({ ...f, professional_tax: e.target.value }))}
                />
                <Input
                  label="Insurance"
                  type="number"
                  min="0"
                  step="0.01"
                  value={payrollForm.insurance}
                  onChange={e => setPayrollForm(f => ({ ...f, insurance: e.target.value }))}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCreatePayroll(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={formLoading}>
                Process Payroll
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Create Grade Modal */}
      {showCreateGrade && (
        <Modal isOpen={showCreateGrade} onClose={() => setShowCreateGrade(false)} title="Add Salary Grade" size="md">
          <form onSubmit={handleCreateGrade} className="space-y-4">
            <Input
              label="Grade Name *"
              value={gradeForm.grade_name}
              onChange={e => setGradeForm(f => ({ ...f, grade_name: e.target.value }))}
              placeholder="Grade A"
              required
            />
            <Input
              label="Grade Level *"
              type="number"
              min="1"
              value={gradeForm.grade_level}
              onChange={e => setGradeForm(f => ({ ...f, grade_level: e.target.value }))}
              required
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Minimum Salary *"
                type="number"
                min="0"
                step="0.01"
                value={gradeForm.min_salary}
                onChange={e => setGradeForm(f => ({ ...f, min_salary: e.target.value }))}
                required
              />
              <Input
                label="Maximum Salary *"
                type="number"
                min="0"
                step="0.01"
                value={gradeForm.max_salary}
                onChange={e => setGradeForm(f => ({ ...f, max_salary: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Description</label>
              <textarea
                className="w-full rounded-md border border-gray-300 p-3"
                rows={3}
                value={gradeForm.description}
                onChange={e => setGradeForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Grade description..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCreateGrade(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={formLoading}>
                Create Grade
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* View Payroll Modal */}
      {showViewPayroll && selectedPayroll && (
        <Modal isOpen={showViewPayroll} onClose={() => setShowViewPayroll(false)} title="Payroll Details" size="lg">
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h2 className="text-lg font-bold">{selectedPayroll.employee?.first_name} {selectedPayroll.employee?.last_name}</h2>
                <p className="text-gray-600">{selectedPayroll.employee?.employee_code} • {selectedPayroll.pay_period}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-medium mb-3">Earnings</h3>
                <div className="space-y-2 text-sm">
                  <div><strong>Basic Salary:</strong> {formatCurrency(selectedPayroll.basic_salary)}</div>
                  <div><strong>Allowances:</strong> {formatCurrency(selectedPayroll.allowances)}</div>
                  <div><strong>Overtime Pay:</strong> {formatCurrency(selectedPayroll.overtime_pay)}</div>
                  <div><strong>Bonus:</strong> {formatCurrency(selectedPayroll.bonus)}</div>
                  <div className="border-t pt-2"><strong>Gross Salary:</strong> {formatCurrency(selectedPayroll.gross_salary)}</div>
                </div>
              </div>
              <div>
                <h3 className="font-medium mb-3">Deductions</h3>
                <div className="space-y-2 text-sm">
                  <div><strong>Income Tax:</strong> {formatCurrency(selectedPayroll.income_tax)}</div>
                  <div><strong>Provident Fund:</strong> {formatCurrency(selectedPayroll.provident_fund)}</div>
                  <div><strong>Professional Tax:</strong> {formatCurrency(selectedPayroll.professional_tax)}</div>
                  <div><strong>Insurance:</strong> {formatCurrency(selectedPayroll.insurance)}</div>
                  <div className="border-t pt-2"><strong>Total Deductions:</strong> {formatCurrency(selectedPayroll.total_deductions)}</div>
                </div>
              </div>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="text-center">
                <div className="text-sm text-green-700">Net Salary</div>
                <div className="text-2xl font-bold text-green-800">{formatCurrency(selectedPayroll.net_salary)}</div>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit Payroll Modal - Similar to create but with selected data */}
      {showEditPayroll && selectedPayroll && (
        <Modal isOpen={showEditPayroll} onClose={() => setShowEditPayroll(false)} title="Edit Payroll Record" size="lg">
          <form onSubmit={handleEditPayroll} className="space-y-4">
            {/* Similar form structure as create but with edit data */}
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Basic Salary *"
                type="number"
                min="0"
                step="0.01"
                value={payrollForm.basic_salary}
                onChange={e => setPayrollForm(f => ({ ...f, basic_salary: e.target.value }))}
                required
              />
              <Input
                label="Allowances"
                type="number"
                min="0"
                step="0.01"
                value={payrollForm.allowances}
                onChange={e => setPayrollForm(f => ({ ...f, allowances: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowEditPayroll(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={formLoading}>
                Update Payroll
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Grade Modal */}
      {showEditGrade && selectedGrade && (
        <Modal isOpen={showEditGrade} onClose={() => setShowEditGrade(false)} title="Edit Salary Grade" size="md">
          <form onSubmit={async (e) => {
            e.preventDefault();
            setFormLoading(true);
            try {
              const res = await api.put(`/employees/payroll/grades/${selectedGrade.grade_id}`, {
                ...gradeForm,
                grade_level: parseInt(gradeForm.grade_level),
                min_salary: parseFloat(gradeForm.min_salary),
                max_salary: parseFloat(gradeForm.max_salary)
              });
              
              if (res.data?.success) {
                toast.success('Grade updated successfully');
                setShowEditGrade(false);
                setSelectedGrade(null);
                resetGradeForm();
                loadPayrollGrades();
              }
            } catch (err: any) {
              console.error(err);
              toast.error(err?.response?.data?.error || 'Failed to update grade');
            } finally {
              setFormLoading(false);
            }
          }} className="space-y-4">
            <Input
              label="Grade Name *"
              value={gradeForm.grade_name}
              onChange={e => setGradeForm(f => ({ ...f, grade_name: e.target.value }))}
              required
            />
            <Input
              label="Grade Level *"
              type="number"
              min="1"
              value={gradeForm.grade_level}
              onChange={e => setGradeForm(f => ({ ...f, grade_level: e.target.value }))}
              required
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Minimum Salary *"
                type="number"
                min="0"
                step="0.01"
                value={gradeForm.min_salary}
                onChange={e => setGradeForm(f => ({ ...f, min_salary: e.target.value }))}
                required
              />
              <Input
                label="Maximum Salary *"
                type="number"
                min="0"
                step="0.01"
                value={gradeForm.max_salary}
                onChange={e => setGradeForm(f => ({ ...f, max_salary: e.target.value }))}
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowEditGrade(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={formLoading}>
                Update Grade
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default PayrollManagement;
