import React, { useEffect, useState } from 'react';
import { Plus, Eye, Edit, Trash2, Search, User, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface TrainingRecord {
  training_id: string;
  training_number: string;
  employee_id?: string;
  employee_name: string;
  department?: string;
  training_title: string;
  training_type?: string;
  category?: string;
  instructor?: string;
  scheduled_date?: string;
  training_hours?: number;
  location?: string;
  passing_score?: number;
  status?: string;
  notes?: string;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

const QATrainingRecordsPage: React.FC = () => {
  const [trainings, setTrainings] = useState<TrainingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showView, setShowView] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [selected, setSelected] = useState<TrainingRecord | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  const [form, setForm] = useState({
    employee_id: '',
    employee_name: '',
    department: '',
    training_title: '',
    training_type: '',
    category: '',
    instructor: '',
    scheduled_date: '',
    training_hours: '',
    location: '',
    passing_score: '',
    status: 'SCHEDULED',
    notes: ''
  });

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/qa-management/training');
      if (res.data?.success) setTrainings(res.data.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load training records');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      // Prepare payload, parse numeric & date fields
      const payload: any = {
        employee_id: form.employee_id || null,
        employee_name: form.employee_name,
        department: form.department || null,
        training_title: form.training_title,
        training_type: form.training_type || null,
        category: form.category || null,
        instructor: form.instructor || null,
        scheduled_date: form.scheduled_date || null,
        training_hours: form.training_hours ? parseInt(form.training_hours, 10) : null,
        location: form.location || null,
        passing_score: form.passing_score ? parseInt(form.passing_score, 10) : null,
        status: form.status,
        notes: form.notes || null,
        created_by: 'Admin User'
      };
      const res = await api.post('/qa-management/training', payload);
      if (res.data?.success) {
        toast.success('Training record created');
        setShowCreate(false);
        resetForm();
        load();
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to create training record');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setFormLoading(true);
    try {
      const payload: any = {
        employee_id: form.employee_id || null,
        employee_name: form.employee_name,
        department: form.department || null,
        training_title: form.training_title,
        training_type: form.training_type || null,
        category: form.category || null,
        instructor: form.instructor || null,
        scheduled_date: form.scheduled_date || null,
        training_hours: form.training_hours ? parseInt(form.training_hours, 10) : null,
        location: form.location || null,
        passing_score: form.passing_score ? parseInt(form.passing_score, 10) : null,
        status: form.status,
        notes: form.notes || null
      };
      const res = await api.put(`/qa-management/training/${selected.training_id}`, payload);
      if (res.data?.success) {
        toast.success('Training record updated');
        setShowEdit(false);
        setSelected(null);
        resetForm();
        load();
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to update training record');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this training record?')) return;
    try {
      const res = await api.delete(`/qa-management/training/${id}`);
      if (res.data?.success) {
        toast.success('Deleted');
        load();
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete training record');
    }
  };

  const openCreate = () => {
    resetForm();
    setShowCreate(true);
  };

  const openView = (t: TrainingRecord) => {
    setSelected(t);
    setShowView(true);
  };

  const openEdit = (t: TrainingRecord) => {
    setSelected(t);
    setForm({
      employee_id: t.employee_id || '',
      employee_name: t.employee_name || '',
      department: t.department || '',
      training_title: t.training_title || '',
      training_type: t.training_type || '',
      category: t.category || '',
      instructor: t.instructor || '',
      scheduled_date: t.scheduled_date ? new Date(t.scheduled_date).toISOString().split('T')[0] : '',
      training_hours: t.training_hours ? String(t.training_hours) : '',
      location: t.location || '',
      passing_score: t.passing_score ? String(t.passing_score) : '',
      status: t.status || 'SCHEDULED',
      notes: t.notes || ''
    });
    setShowEdit(true);
  };

  const resetForm = () => {
    setForm({
      employee_id: '',
      employee_name: '',
      department: '',
      training_title: '',
      training_type: '',
      category: '',
      instructor: '',
      scheduled_date: '',
      training_hours: '',
      location: '',
      passing_score: '',
      status: 'SCHEDULED',
      notes: ''
    });
  };

  // Compute stats
  const stats = {
    completed: trainings.filter(t => (t.status || '').toUpperCase() === 'COMPLETED').length,
    pending: trainings.filter(t => ['SCHEDULED', 'PENDING'].includes((t.status || '').toUpperCase())).length,
    certified: trainings.filter(t => (t.status || '').toUpperCase() === 'CERTIFIED').length,
    expired: trainings.filter(t => {
      if (!t.scheduled_date) return false;
      const sd = new Date(t.scheduled_date);
      return sd.getTime() < Date.now() && (t.status || '').toUpperCase() !== 'COMPLETED';
    }).length
  };

  const getStatusClasses = (status?: string) => {
    const s = (status || '').toUpperCase();
    if (s === 'COMPLETED') return 'bg-green-50 text-green-700';
    if (s === 'SCHEDULED' || s === 'PENDING') return 'bg-yellow-50 text-yellow-800';
    if (s === 'CERTIFIED') return 'bg-blue-50 text-blue-700';
    if (s === 'EXPIRED') return 'bg-red-50 text-red-700';
    return 'bg-gray-50 text-gray-700';
  };

  const filtered = trainings.filter(t =>
    t.training_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.employee_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (t.department || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 text-black">
      {/* Header + CTA */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Training Records</h1>
          <p className="text-gray-600">Manage employee training and compliance tracking</p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={() => setShowCreate(true)} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" /> Schedule Training
          </Button>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-green-50 border border-green-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-green-700">{stats.completed}</div>
            <div className="text-sm text-green-700">Completed</div>
          </div>
          <CheckCircle className="h-8 w-8 text-green-700" />
        </div>
        <div className="bg-yellow-50 border border-yellow-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-yellow-800">{stats.pending}</div>
            <div className="text-sm text-yellow-800">Pending</div>
          </div>
          <svg className="h-8 w-8 text-yellow-700" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 8v4l3 3" /></svg>
        </div>
        <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-blue-700">{stats.certified}</div>
            <div className="text-sm text-blue-700">Certified</div>
          </div>
          <svg className="h-8 w-8 text-blue-700" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 2l3 7h7l-5.6 4 2 7L12 16l-6.4 4 2-7L2 9h7z" /></svg>
        </div>
        <div className="bg-red-50 border border-red-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-red-700">{stats.expired}</div>
            <div className="text-sm text-red-700">Expired</div>
          </div>
          <AlertCircle className="h-8 w-8 text-red-700" />
        </div>
      </div>

      {/* Filters row */}
      <div className="flex items-center gap-3">
        <div className="flex-1 grid grid-cols-6 gap-3 items-center">
          <div className="relative col-span-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              className="pl-10 pr-4 py-2 border rounded-lg w-full"
              placeholder="Search training records..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          <input className="col-span-1 border rounded-lg p-2" placeholder="Filter by employee" />
          <input className="col-span-1 border rounded-lg p-2" placeholder="Filter by training title" />
          <input className="col-span-1 border rounded-lg p-2" placeholder="Filter by status" />
        </div>
        <div>
          <Button variant="outline" size="sm">Export</Button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow p-0 overflow-hidden">
        {loading ? (
          <div className="p-6 text-center">Loading...</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left">EMPLOYEE</th>
                <th className="px-6 py-3 text-left">TRAINING DETAILS</th>
                <th className="px-6 py-3 text-left">INSTRUCTOR</th>
                <th className="px-6 py-3 text-left">STATUS</th>
                <th className="px-6 py-3 text-left">DATES</th>
                <th className="px-6 py-3 text-left">SCORE</th>
                <th className="px-6 py-3 text-left">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="p-6 text-center text-gray-500">No training records found.</td></tr>
              ) : filtered.map((t) => (
                <tr key={t.training_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="font-medium">{t.employee_name}</div>
                    <div className="text-xs text-gray-500">{t.employee_id || 'EMP---'} • {t.department || '—'}</div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="font-medium">{t.training_title}</div>
                    <div className="text-xs text-gray-500 flex items-center gap-2 mt-1">
                      <FileText className="h-3 w-3 text-gray-400" />
                      <span>{t.training_type || 'Training'} • {t.training_hours ? `${t.training_hours}h` : '-'}</span>
                      {t.location && <span className="ml-2 text-xs text-gray-400">• {t.location}</span>}
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                        <User className="h-4 w-4 text-gray-600" />
                      </div>
                      <div>
                        <div className="text-sm">{t.instructor || '-'}</div>
                        <div className="text-xs text-gray-400">{t.created_by || ''}</div>
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${getStatusClasses(t.status)}`}>
                      {t.status || 'SCHEDULED'}
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-700">
                      {t.scheduled_date ? new Date(t.scheduled_date).toLocaleDateString() : '-'}
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      {t.created_at ? `Created: ${new Date(t.created_at).toLocaleDateString()}` : ''}
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    {t.passing_score ? (
                      <div className="text-sm text-green-700 font-medium">{t.passing_score}%</div>
                    ) : (
                      <div className="text-xs text-gray-500">Pending</div>
                    )}
                    <div className="text-xs text-gray-400">Pass: 80%</div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => openView(t)} className="p-1 text-blue-600 hover:text-blue-800" title="View"><Eye className="h-4 w-4" /></button>
                      <button onClick={() => openEdit(t)} className="p-1 text-green-600 hover:text-green-800" title="Edit"><Edit className="h-4 w-4" /></button>
                      <button onClick={() => handleDelete(t.training_id)} className="p-1 text-red-600 hover:text-red-800" title="Delete"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create Training Record" size="md">
          <form onSubmit={handleCreate} className="space-y-4">
            <Input label="Employee Name *" value={form.employee_name} onChange={e => setForm(f => ({ ...f, employee_name: e.target.value }))} required />
            <Input label="Training Title *" value={form.training_title} onChange={e => setForm(f => ({ ...f, training_title: e.target.value }))} required />
            <Select label="Category" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} options={[
              { value: '', label: 'Select' },
              { value: 'ONBOARDING', label: 'Onboarding' },
              { value: 'SOP', label: 'SOP' },
              { value: 'REFRESHER', label: 'Refresher' }
            ]} />
            <Input label="Scheduled Date" type="date" value={form.scheduled_date} onChange={e => setForm(f => ({ ...f, scheduled_date: e.target.value }))} />
            <Input label="Training Hours" type="number" value={form.training_hours} onChange={e => setForm(f => ({ ...f, training_hours: e.target.value }))} />
            <Input label="Instructor" value={form.instructor} onChange={e => setForm(f => ({ ...f, instructor: e.target.value }))} />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button type="submit" loading={formLoading}>Create</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* View Modal */}
      {showView && selected && (
        <Modal isOpen={showView} onClose={() => setShowView(false)} title="Training Details" size="md">
          <div className="space-y-3">
            <div><strong>Training #:</strong> {selected.training_number}</div>
            <div><strong>Title:</strong> {selected.training_title}</div>
            <div><strong>Employee:</strong> {selected.employee_name}</div>
            <div><strong>Department:</strong> {selected.department || '-'}</div>
            <div><strong>Scheduled:</strong> {selected.scheduled_date ? new Date(selected.scheduled_date).toLocaleDateString() : '-'}</div>
            <div><strong>Status:</strong> {selected.status}</div>
            <div><strong>Instructor:</strong> {selected.instructor || '-'}</div>
            {selected.notes && <div><strong>Notes:</strong> {selected.notes}</div>}
          </div>
        </Modal>
      )}

      {/* Edit Modal */}
      {showEdit && selected && (
        <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit Training Record" size="md">
          <form onSubmit={handleEdit} className="space-y-4">
            <Input label="Employee Name *" value={form.employee_name} onChange={e => setForm(f => ({ ...f, employee_name: e.target.value }))} required />
            <Input label="Training Title *" value={form.training_title} onChange={e => setForm(f => ({ ...f, training_title: e.target.value }))} required />
            <Select label="Category" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} options={[
              { value: '', label: 'Select' },
              { value: 'ONBOARDING', label: 'Onboarding' },
              { value: 'SOP', label: 'SOP' },
              { value: 'REFRESHER', label: 'Refresher' }
            ]} />
            <Input label="Scheduled Date" type="date" value={form.scheduled_date} onChange={e => setForm(f => ({ ...f, scheduled_date: e.target.value }))} />
            <Input label="Training Hours" type="number" value={form.training_hours} onChange={e => setForm(f => ({ ...f, training_hours: e.target.value }))} />
            <Input label="Instructor" value={form.instructor} onChange={e => setForm(f => ({ ...f, instructor: e.target.value }))} />
            <Select label="Status" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} options={[
              { value: 'SCHEDULED', label: 'Scheduled' },
              { value: 'COMPLETED', label: 'Completed' },
              { value: 'CERTIFIED', label: 'Certified' },
              { value: 'EXPIRED', label: 'Expired' }
            ]} />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowEdit(false)}>Cancel</Button>
              <Button type="submit" loading={formLoading}>Save</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default QATrainingRecordsPage;
