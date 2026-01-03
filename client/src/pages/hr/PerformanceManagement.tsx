import React, { useEffect, useState } from 'react';
import { Plus, Eye, Edit, Trash2, Search, Star, TrendingUp, Users, Award, Target } from 'lucide-react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface PerformanceReview {
  review_id: string;
  employee_id: string;
  reviewer_id?: string;
  review_period: string;
  review_type: string;
  review_date: string;
  due_date?: string;
  status: string;
  overall_rating?: number;
  goal_completion?: number;
  technical_skills?: number;
  communication?: number;
  teamwork?: number;
  leadership?: number;
  initiative?: number;
  punctuality?: number;
  goals_achieved?: string;
  goals_missed?: string;
  strengths?: string;
  areas_improvement?: string;
  next_goals?: string;
  employee_comments?: string;
  manager_comments?: string;
  hr_comments?: string;
  training_needs?: string;
  career_aspirations?: string;
  promotion_ready: boolean;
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

const PerformanceManagement: React.FC = () => {
  const [reviews, setReviews] = useState<PerformanceReview[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showView, setShowView] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [selected, setSelected] = useState<PerformanceReview | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Filters
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');

  const [stats, setStats] = useState({
    totalReviews: 0,
    completed: 0,
    overdue: 0,
    highPerformers: 0,
    avgRating: 0
  });

  const [form, setForm] = useState({
    employee_id: '',
    review_period: '',
    review_type: 'QUARTERLY',
    review_date: new Date().toISOString().split('T')[0],
    due_date: '',
    overall_rating: '',
    goal_completion: '',
    technical_skills: '',
    communication: '',
    teamwork: '',
    leadership: '',
    initiative: '',
    punctuality: '',
    goals_achieved: '',
    goals_missed: '',
    strengths: '',
    areas_improvement: '',
    next_goals: '',
    manager_comments: '',
    training_needs: '',
    career_aspirations: '',
    promotion_ready: false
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
  }, [searchTerm, employeeFilter, statusFilter, typeFilter, yearFilter]);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (employeeFilter) params.append('employee_id', employeeFilter);
      if (statusFilter) params.append('status', statusFilter);
      if (typeFilter) params.append('review_type', typeFilter);
      if (yearFilter) params.append('year', yearFilter);

      const res = await api.get(`/employees/performance?${params.toString()}`);
      if (res.data?.success) {
        setReviews(res.data.data || []);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load performance reviews');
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
      const res = await api.get('/employees/performance/stats');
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
      const res = await api.post('/employees/performance', {
        ...form,
        overall_rating: form.overall_rating ? parseFloat(form.overall_rating) : null,
        goal_completion: form.goal_completion ? parseFloat(form.goal_completion) : null,
        technical_skills: form.technical_skills ? parseFloat(form.technical_skills) : null,
        communication: form.communication ? parseFloat(form.communication) : null,
        teamwork: form.teamwork ? parseFloat(form.teamwork) : null,
        leadership: form.leadership ? parseFloat(form.leadership) : null,
        initiative: form.initiative ? parseFloat(form.initiative) : null,
        punctuality: form.punctuality ? parseFloat(form.punctuality) : null
      });
      
      if (res.data?.success) {
        toast.success('Performance review created successfully');
        setShowCreate(false);
        resetForm();
        load();
        loadStats();
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.error || 'Failed to create performance review');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setFormLoading(true);
    try {
      const res = await api.put(`/employees/performance/${selected.review_id}`, {
        ...form,
        overall_rating: form.overall_rating ? parseFloat(form.overall_rating) : null,
        goal_completion: form.goal_completion ? parseFloat(form.goal_completion) : null,
        technical_skills: form.technical_skills ? parseFloat(form.technical_skills) : null,
        communication: form.communication ? parseFloat(form.communication) : null,
        teamwork: form.teamwork ? parseFloat(form.teamwork) : null,
        leadership: form.leadership ? parseFloat(form.leadership) : null,
        initiative: form.initiative ? parseFloat(form.initiative) : null,
        punctuality: form.punctuality ? parseFloat(form.punctuality) : null
      });
      
      if (res.data?.success) {
        toast.success('Performance review updated successfully');
        setShowEdit(false);
        setSelected(null);
        resetForm();
        load();
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.error || 'Failed to update performance review');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this performance review?')) return;
    try {
      const res = await api.delete(`/employees/performance/${id}`);
      if (res.data?.success) {
        toast.success('Performance review deleted successfully');
        load();
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.error || 'Failed to delete performance review');
    }
  };

  const openCreate = () => {
    resetForm();
    setShowCreate(true);
  };

  const openView = (review: PerformanceReview) => {
    setSelected(review);
    setShowView(true);
  };

  const openEdit = (review: PerformanceReview) => {
    setSelected(review);
    setForm({
      employee_id: review.employee_id,
      review_period: review.review_period,
      review_type: review.review_type,
      review_date: new Date(review.review_date).toISOString().split('T')[0],
      due_date: review.due_date ? new Date(review.due_date).toISOString().split('T')[0] : '',
      overall_rating: review.overall_rating?.toString() || '',
      goal_completion: review.goal_completion?.toString() || '',
      technical_skills: review.technical_skills?.toString() || '',
      communication: review.communication?.toString() || '',
      teamwork: review.teamwork?.toString() || '',
      leadership: review.leadership?.toString() || '',
      initiative: review.initiative?.toString() || '',
      punctuality: review.punctuality?.toString() || '',
      goals_achieved: review.goals_achieved || '',
      goals_missed: review.goals_missed || '',
      strengths: review.strengths || '',
      areas_improvement: review.areas_improvement || '',
      next_goals: review.next_goals || '',
      manager_comments: review.manager_comments || '',
      training_needs: review.training_needs || '',
      career_aspirations: review.career_aspirations || '',
      promotion_ready: review.promotion_ready
    });
    setShowEdit(true);
  };

  const resetForm = () => {
    setForm({
      employee_id: '',
      review_period: '',
      review_type: 'QUARTERLY',
      review_date: new Date().toISOString().split('T')[0],
      due_date: '',
      overall_rating: '',
      goal_completion: '',
      technical_skills: '',
      communication: '',
      teamwork: '',
      leadership: '',
      initiative: '',
      punctuality: '',
      goals_achieved: '',
      goals_missed: '',
      strengths: '',
      areas_improvement: '',
      next_goals: '',
      manager_comments: '',
      training_needs: '',
      career_aspirations: '',
      promotion_ready: false
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'bg-green-100 text-green-700';
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-700';
      case 'OVERDUE': return 'bg-red-100 text-red-700';
      case 'DRAFT': return 'bg-gray-100 text-gray-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getRatingColor = (rating?: number) => {
    if (!rating) return 'text-gray-400';
    if (rating >= 4.5) return 'text-green-600';
    if (rating >= 3.5) return 'text-blue-600';
    if (rating >= 2.5) return 'text-yellow-600';
    return 'text-red-600';
  };

  const renderStars = (rating?: number) => {
    const stars = [];
    const fullStars = Math.floor(rating || 0);
    const hasHalf = (rating || 0) % 1 !== 0;
    
    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(<Star key={i} className="h-4 w-4 fill-current" />);
      } else if (i === fullStars && hasHalf) {
        stars.push(<Star key={i} className="h-4 w-4 fill-current opacity-50" />);
      } else {
        stars.push(<Star key={i} className="h-4 w-4" />);
      }
    }
    
    return <div className={`flex ${getRatingColor(rating)}`}>{stars}</div>;
  };

  const filtered = reviews.filter(review => {
    const searchLower = searchTerm.toLowerCase();
    return (
      review.employee?.first_name.toLowerCase().includes(searchLower) ||
      review.employee?.last_name.toLowerCase().includes(searchLower) ||
      review.employee?.employee_code.toLowerCase().includes(searchLower) ||
      review.review_period.toLowerCase().includes(searchLower)
    );
  });

  return (
    <div className="space-y-6 text-black">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Performance Management</h1>
          <p className="text-gray-600">Track and manage employee performance reviews</p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={openCreate} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" /> New Review
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white border rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-blue-600">{stats.totalReviews}</div>
            <div className="text-sm text-gray-600">Total Reviews</div>
          </div>
          <Target className="h-8 w-8 text-blue-600" />
        </div>
        <div className="bg-green-50 border border-green-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-green-700">{stats.completed}</div>
            <div className="text-sm text-green-700">Completed</div>
          </div>
          <TrendingUp className="h-8 w-8 text-green-700" />
        </div>
        <div className="bg-red-50 border border-red-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-red-700">{stats.overdue}</div>
            <div className="text-sm text-red-700">Overdue</div>
          </div>
          <svg className="h-8 w-8 text-red-700" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M12 2v10l6 6" strokeWidth="2" strokeLinecap="round"/>
            <circle cx="12" cy="12" r="10" strokeWidth="2"/>
          </svg>
        </div>
        <div className="bg-purple-50 border border-purple-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-purple-700">{stats.highPerformers}</div>
            <div className="text-sm text-purple-700">High Performers</div>
          </div>
          <Award className="h-8 w-8 text-purple-700" />
        </div>
        <div className="bg-yellow-50 border border-yellow-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-yellow-700">{stats.avgRating}</div>
            <div className="text-sm text-yellow-700">Avg Rating</div>
          </div>
          <Star className="h-8 w-8 text-yellow-700" />
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              className="pl-10 pr-4 py-2 border rounded-lg w-full"
              placeholder="Search reviews..."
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
              { value: 'IN_PROGRESS', label: 'In Progress' },
              { value: 'COMPLETED', label: 'Completed' },
              { value: 'OVERDUE', label: 'Overdue' }
            ]}
          />
          <Select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value)}
            options={[
              { value: '', label: 'All Types' },
              { value: 'QUARTERLY', label: 'Quarterly' },
              { value: 'HALF_YEARLY', label: 'Half Yearly' },
              { value: 'ANNUAL', label: 'Annual' },
              { value: 'PROBATION', label: 'Probation' }
            ]}
          />
          <Input
            type="text"
            value={yearFilter}
            onChange={e => setYearFilter(e.target.value)}
            placeholder="Year (2024)"
          />
        </div>
      </div>

      {/* Reviews Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="p-6 text-center">Loading...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left">EMPLOYEE</th>
                  <th className="px-6 py-3 text-left">REVIEW PERIOD</th>
                  <th className="px-6 py-3 text-left">TYPE</th>
                  <th className="px-6 py-3 text-left">RATING</th>
                  <th className="px-6 py-3 text-left">STATUS</th>
                  <th className="px-6 py-3 text-left">DUE DATE</th>
                  <th className="px-6 py-3 text-left">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-gray-500">
                      No performance reviews found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((review) => (
                    <tr key={review.review_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <div className="font-medium">{review.employee?.first_name} {review.employee?.last_name}</div>
                          <div className="text-xs text-gray-500">{review.employee?.employee_code} • {review.employee?.department}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium">{review.review_period}</div>
                        <div className="text-xs text-gray-500">{new Date(review.review_date).toLocaleDateString()}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-700">
                          {review.review_type}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {renderStars(review.overall_rating)}
                          <span className="text-sm text-gray-600">
                            {review.overall_rating ? review.overall_rating.toFixed(1) : '-'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${getStatusColor(review.status)}`}>
                          {review.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm">
                          {review.due_date ? new Date(review.due_date).toLocaleDateString() : '-'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openView(review)}
                            className="p-1 text-blue-600 hover:text-blue-800"
                            title="View"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => openEdit(review)}
                            className="p-1 text-green-600 hover:text-green-800"
                            title="Edit"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(review.review_id)}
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
        <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create Performance Review" size="lg">
          <form onSubmit={handleCreate} className="space-y-6">
            {/* Basic Information */}
            <div>
              <h3 className="text-lg font-medium mb-4">Review Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  label="Review Period *"
                  value={form.review_period}
                  onChange={e => setForm(f => ({ ...f, review_period: e.target.value }))}
                  placeholder="Q1_2024"
                  required
                />
                <Select
                  label="Review Type *"
                  value={form.review_type}
                  onChange={e => setForm(f => ({ ...f, review_type: e.target.value }))}
                  options={[
                    { value: 'QUARTERLY', label: 'Quarterly' },
                    { value: 'HALF_YEARLY', label: 'Half Yearly' },
                    { value: 'ANNUAL', label: 'Annual' },
                    { value: 'PROBATION', label: 'Probation' }
                  ]}
                  required
                />
                <Input
                  label="Review Date *"
                  type="date"
                  value={form.review_date}
                  onChange={e => setForm(f => ({ ...f, review_date: e.target.value }))}
                  required
                />
                <Input
                  label="Due Date"
                  type="date"
                  value={form.due_date}
                  onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))}
                />
              </div>
            </div>

            {/* Performance Ratings */}
            <div>
              <h3 className="text-lg font-medium mb-4">Performance Ratings (1-5 scale)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Overall Rating"
                  type="number"
                  min="1"
                  max="5"
                  step="0.1"
                  value={form.overall_rating}
                  onChange={e => setForm(f => ({ ...f, overall_rating: e.target.value }))}
                />
                <Input
                  label="Goal Completion (%)"
                  type="number"
                  min="0"
                  max="100"
                  value={form.goal_completion}
                  onChange={e => setForm(f => ({ ...f, goal_completion: e.target.value }))}
                />
                <Input
                  label="Technical Skills"
                  type="number"
                  min="1"
                  max="5"
                  step="0.1"
                  value={form.technical_skills}
                  onChange={e => setForm(f => ({ ...f, technical_skills: e.target.value }))}
                />
                <Input
                  label="Communication"
                  type="number"
                  min="1"
                  max="5"
                  step="0.1"
                  value={form.communication}
                  onChange={e => setForm(f => ({ ...f, communication: e.target.value }))}
                />
              </div>
            </div>

            {/* Review Content */}
            <div>
              <h3 className="text-lg font-medium mb-4">Review Comments</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Goals Achieved</label>
                  <textarea
                    className="w-full rounded-md border border-gray-300 p-3"
                    rows={3}
                    value={form.goals_achieved}
                    onChange={e => setForm(f => ({ ...f, goals_achieved: e.target.value }))}
                    placeholder="List the goals that were successfully achieved..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Strengths</label>
                  <textarea
                    className="w-full rounded-md border border-gray-300 p-3"
                    rows={3}
                    value={form.strengths}
                    onChange={e => setForm(f => ({ ...f, strengths: e.target.value }))}
                    placeholder="Highlight the employee's key strengths..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Areas for Improvement</label>
                  <textarea
                    className="w-full rounded-md border border-gray-300 p-3"
                    rows={3}
                    value={form.areas_improvement}
                    onChange={e => setForm(f => ({ ...f, areas_improvement: e.target.value }))}
                    placeholder="Identify areas where the employee can improve..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Manager Comments</label>
                  <textarea
                    className="w-full rounded-md border border-gray-300 p-3"
                    rows={3}
                    value={form.manager_comments}
                    onChange={e => setForm(f => ({ ...f, manager_comments: e.target.value }))}
                    placeholder="Manager's overall assessment and feedback..."
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={form.promotion_ready}
                  onChange={e => setForm(f => ({ ...f, promotion_ready: e.target.checked }))}
                  className="mr-2"
                />
                <span className="text-sm font-medium">Ready for Promotion</span>
              </label>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={formLoading}>
                Create Review
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* View Modal */}
      {showView && selected && (
        <Modal isOpen={showView} onClose={() => setShowView(false)} title="Performance Review Details" size="lg">
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h2 className="text-lg font-bold">{selected.employee?.first_name} {selected.employee?.last_name}</h2>
                <p className="text-gray-600">{selected.employee?.employee_code} • {selected.employee?.department}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-medium mb-3">Review Information</h3>
                <div className="space-y-2 text-sm">
                  <div><strong>Period:</strong> {selected.review_period}</div>
                  <div><strong>Type:</strong> {selected.review_type}</div>
                  <div><strong>Status:</strong> <span className={`px-2 py-1 rounded text-xs ${getStatusColor(selected.status)}`}>{selected.status}</span></div>
                  <div><strong>Review Date:</strong> {new Date(selected.review_date).toLocaleDateString()}</div>
                </div>
              </div>
              <div>
                <h3 className="font-medium mb-3">Performance Ratings</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Overall Rating:</span>
                    <div className="flex items-center gap-2">
                      {renderStars(selected.overall_rating)}
                      <span>{selected.overall_rating || '-'}</span>
                    </div>
                  </div>
                  <div><strong>Goal Completion:</strong> {selected.goal_completion || '-'}%</div>
                  <div><strong>Technical Skills:</strong> {selected.technical_skills || '-'}</div>
                  <div><strong>Communication:</strong> {selected.communication || '-'}</div>
                </div>
              </div>
            </div>

            {selected.strengths && (
              <div>
                <h3 className="font-medium mb-2">Strengths</h3>
                <p className="text-sm text-gray-600">{selected.strengths}</p>
              </div>
            )}

            {selected.areas_improvement && (
              <div>
                <h3 className="font-medium mb-2">Areas for Improvement</h3>
                <p className="text-sm text-gray-600">{selected.areas_improvement}</p>
              </div>
            )}

            {selected.manager_comments && (
              <div>
                <h3 className="font-medium mb-2">Manager Comments</h3>
                <p className="text-sm text-gray-600">{selected.manager_comments}</p>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Edit Modal */}
      {showEdit && selected && (
        <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit Performance Review" size="lg">
          <form onSubmit={handleEdit} className="space-y-6">
            {/* Similar form structure as create modal but with edit data */}
            <div>
              <h3 className="text-lg font-medium mb-4">Review Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  label="Review Period *"
                  value={form.review_period}
                  onChange={e => setForm(f => ({ ...f, review_period: e.target.value }))}
                  required
                />
                <Input
                  label="Overall Rating"
                  type="number"
                  min="1"
                  max="5"
                  step="0.1"
                  value={form.overall_rating}
                  onChange={e => setForm(f => ({ ...f, overall_rating: e.target.value }))}
                />
                <Input
                  label="Goal Completion (%)"
                  type="number"
                  min="0"
                  max="100"
                  value={form.goal_completion}
                  onChange={e => setForm(f => ({ ...f, goal_completion: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Manager Comments</label>
              <textarea
                className="w-full rounded-md border border-gray-300 p-3"
                rows={4}
                value={form.manager_comments}
                onChange={e => setForm(f => ({ ...f, manager_comments: e.target.value }))}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowEdit(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={formLoading}>
                Update Review
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default PerformanceManagement;
