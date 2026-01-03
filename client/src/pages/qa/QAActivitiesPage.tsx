import React, { useEffect, useState } from 'react';
import { Plus, Eye, Edit, Trash2, Search, FileText, User, Calendar } from 'lucide-react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface QAActivity {
  activity_id: string;
  title: string;
  description?: string;
  category?: string;
  priority?: string;
  assignee?: string;
  due_date?: string;
  status: string;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

const QAActivitiesPage: React.FC = () => {
  const [activities, setActivities] = useState<QAActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showView, setShowView] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [selected, setSelected] = useState<QAActivity | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    priority: 'MEDIUM',
    assignee: '',
    due_date: '',
    status: 'PENDING'
  });

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/qa-management/activities');
      if (res.data?.success) setActivities(res.data.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load activities');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const res = await api.post('/qa-management/activities', form);
      if (res.data?.success) {
        toast.success('Activity created');
        setShowCreate(false);
        setForm({ title: '', description: '', category: '', priority: 'MEDIUM', assignee: '', due_date: '', status: 'PENDING' });
        load();
      }
    } catch (err) {
      toast.error('Failed to create activity');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setFormLoading(true);
    try {
      const res = await api.put(`/qa-management/activities/${selected.activity_id}`, form);
      if (res.data?.success) {
        toast.success('Activity updated');
        setShowEdit(false);
        setSelected(null);
        load();
      }
    } catch (err) {
      toast.error('Failed to update activity');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this activity?')) return;
    try {
      const res = await api.delete(`/qa-management/activities/${id}`);
      if (res.data?.success) {
        toast.success('Deleted');
        load();
      }
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  const openCreate = () => {
    setForm({ title: '', description: '', category: '', priority: 'MEDIUM', assignee: '', due_date: '', status: 'PENDING' });
    setShowCreate(true);
  };

  const openView = (a: QAActivity) => {
    setSelected(a);
    setShowView(true);
  };

  const openEdit = (a: QAActivity) => {
    setSelected(a);
    setForm({
      title: a.title || '',
      description: a.description || '',
      category: a.category || '',
      priority: a.priority || 'MEDIUM',
      assignee: a.assignee || '',
      due_date: a.due_date ? new Date(a.due_date).toISOString().split('T')[0] : '',
      status: a.status || 'PENDING'
    });
    setShowEdit(true);
  };

  const filtered = activities.filter(a =>
    a.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.assignee?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getPriorityClass = (p?: string) => {
    switch ((p || '').toUpperCase()) {
      case 'CRITICAL': return 'bg-red-100 text-red-700';
      case 'HIGH': return 'bg-orange-100 text-orange-700';
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-800';
      case 'LOW': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusClass = (s?: string) => {
    switch ((s || '').toUpperCase()) {
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-700';
      case 'COMPLETED': return 'bg-green-100 text-green-700';
      case 'PLANNED': return 'bg-gray-100 text-gray-700';
      case 'PENDING': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="space-y-6 text-black">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">QA Activities Tracker</h1>
          <p className="text-gray-600">Track and manage quality assurance activities and assignments</p>
        </div>

        <div className="flex items-center gap-3">
          <Button onClick={openCreate} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" /> New Activity
          </Button>
        </div>
      </div>

      {/* Filters row */}
      <div className="flex items-center gap-3">
        <div className="flex-1 grid grid-cols-4 gap-3">
          <div className="relative col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              className="pl-10 pr-4 py-2 border rounded-lg w-full"
              placeholder="Search activities..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          <input className="border rounded-lg p-2" placeholder="Filter by assignee" />
          <input className="border rounded-lg p-2" placeholder="Filter by category" />
          <input className="border rounded-lg p-2" placeholder="Filter by status" />
        </div>

        <div className="ml-auto">
          <Button variant="outline" size="sm">
            Export
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-6 text-center">Loading...</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left">ACTIVITY</th>
                <th className="px-6 py-3 text-left">ASSIGNEE</th>
                <th className="px-6 py-3 text-left">DUE DATE</th>
                <th className="px-6 py-3 text-left">PRIORITY</th>
                <th className="px-6 py-3 text-left">STATUS</th>
                <th className="px-6 py-3 text-left">CATEGORY</th>
                <th className="px-6 py-3 text-left">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="p-6 text-center text-gray-500">No activities found.</td></tr>
              ) : filtered.map(a => (
                <tr key={a.activity_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="font-medium text-gray-900">{a.title}</div>
                    <div className="text-xs text-gray-500 flex items-center gap-2 mt-1">
                      <FileText className="h-3 w-3 text-gray-400" />
                      <span>{a.description ? a.description.substring(0, 80) : 'No description'}</span>
                      {/* Example CAPA link – if related data exists show it */}
                      {/* Replace below with actual related capa link when available */}
                      <a className="text-xs text-blue-600 ml-2 hover:underline" href="#">
                        CAPA-2024-001
                      </a>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                        <User className="h-4 w-4 text-gray-600" />
                      </div>
                      <div>
                        <div className="text-sm text-gray-900">{a.assignee || 'Unassigned'}</div>
                        <div className="text-xs text-gray-500">{a.created_by || ''}</div>
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-gray-700">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      <span>{a.due_date ? new Date(a.due_date).toLocaleDateString() : '-'}</span>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${getPriorityClass(a.priority)}`}>
                      {a.priority || 'MEDIUM'}
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${getStatusClass(a.status)}`}>
                      {a.status || 'PENDING'}
                    </span>
                  </td>

                  <td className="px-6 py-4 text-gray-700">{a.category || 'Investigation'}</td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => openView(a)} className="p-1 text-blue-600 hover:text-blue-800" title="View"><Eye className="h-4 w-4" /></button>
                      <button onClick={() => openEdit(a)} className="p-1 text-green-600 hover:text-green-800" title="Edit"><Edit className="h-4 w-4" /></button>
                      <button onClick={() => handleDelete(a.activity_id)} className="p-1 text-red-600 hover:text-red-800" title="Delete"><Trash2 className="h-4 w-4" /></button>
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
        <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create QA Activity" size="md">
          <form onSubmit={handleCreate} className="space-y-4">
            <Input label="Title *" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
            <Input label="Description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} textarea />
            <Input label="Assignee" value={form.assignee} onChange={e => setForm(f => ({ ...f, assignee: e.target.value }))} />
            <Select label="Category" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} options={[
              { value: '', label: 'Select' },
              { value: 'Investigation', label: 'Investigation' },
              { value: 'Training', label: 'Training' },
              { value: 'Documentation', label: 'Documentation' }
            ]} />
            <Select label="Priority" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))} options={[
              { value: 'LOW', label: 'Low' },
              { value: 'MEDIUM', label: 'Medium' },
              { value: 'HIGH', label: 'High' },
              { value: 'CRITICAL', label: 'Critical' }
            ]} />
            <Input label="Due Date" type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button type="submit" loading={formLoading}>Create</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* View Modal */}
      {showView && selected && (
        <Modal isOpen={showView} onClose={() => setShowView(false)} title="Activity Details" size="md">
          <div className="space-y-3">
            <div><strong>Title:</strong> {selected.title}</div>
            <div><strong>Description:</strong> {selected.description || '-'}</div>
            <div><strong>Category:</strong> {selected.category || '-'}</div>
            <div><strong>Priority:</strong> {selected.priority || '-'}</div>
            <div><strong>Assignee:</strong> {selected.assignee || '-'}</div>
            <div><strong>Due Date:</strong> {selected.due_date ? new Date(selected.due_date).toLocaleDateString() : '-'}</div>
            <div><strong>Status:</strong> {selected.status}</div>
          </div>
        </Modal>
      )}

      {/* Edit Modal */}
      {showEdit && selected && (
        <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit QA Activity" size="md">
          <form onSubmit={handleEdit} className="space-y-4">
            <Input label="Title *" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
            <Input label="Description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} textarea />
            <Input label="Assignee" value={form.assignee} onChange={e => setForm(f => ({ ...f, assignee: e.target.value }))} />
            <Select label="Priority" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))} options={[
              { value: 'LOW', label: 'Low' },
              { value: 'MEDIUM', label: 'Medium' },
              { value: 'HIGH', label: 'High' },
              { value: 'CRITICAL', label: 'Critical' }
            ]} />
            <Input label="Due Date" type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
            <Select label="Status" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} options={[
              { value: 'PENDING', label: 'Pending' },
              { value: 'IN_PROGRESS', label: 'In Progress' },
              { value: 'COMPLETED', label: 'Completed' },
              { value: 'CANCELLED', label: 'Cancelled' }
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

export default QAActivitiesPage;
