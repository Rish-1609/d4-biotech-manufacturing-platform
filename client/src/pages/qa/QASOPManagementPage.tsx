import React, { useState, useEffect } from 'react';
import { Plus, Eye, Edit, FileText, Clock, CheckCircle, AlertCircle, Users, X } from 'lucide-react';
import api from '../../services/api';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';

const QASOPManagementPage: React.FC = () => {
  const [sops, setSOPs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedSOP, setSelectedSOP] = useState<any>(null);
  const [form, setForm] = useState({
    title: '',
    category: '',
    criticality: '',
    training_required: false,
    estimated_time: ''
  });

  useEffect(() => {
    loadSOPs();
  }, []);

  const loadSOPs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/sop');
      setSOPs(res.data.data || []);
    } catch (e) {}
    setLoading(false);
  };

  const handleCreateSOP = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/sop', { ...form, content: '<p>Start writing SOP...</p>', created_by: 'Admin User' });
    setShowCreateModal(false);
    setForm({ title: '', category: '', criticality: '', training_required: false, estimated_time: '' });
    loadSOPs();
  };

  const handleEditSOP = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.put(`/sop/${selectedSOP.sop_id}`, form);
    setShowEditModal(false);
    setSelectedSOP(null);
    loadSOPs();
  };

  return (
    <div className="space-y-6 text-black">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">SOP Management</h1>
        <Button onClick={() => setShowCreateModal(true)}><Plus className="h-4 w-4 mr-2" />New SOP</Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div>Loading...</div>
        ) : sops.map(sop => (
          <div key={sop.sop_id} className="bg-white border rounded-lg p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold">{sop.sop_number}</span>
              <span className="text-xs">{sop.status}</span>
            </div>
            <div className="font-bold text-lg">{sop.title}</div>
            <div className="text-xs text-gray-500">{sop.category}</div>
            <div className="flex gap-2 mt-2">
              <Button size="sm" variant="outline" onClick={() => { setSelectedSOP(sop); setShowEditModal(true); }}><Edit className="h-4 w-4" />Edit</Button>
            </div>
          </div>
        ))}
      </div>
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create SOP">
        <form onSubmit={handleCreateSOP} className="space-y-4">
          <input className="w-full border p-2" placeholder="Title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
          <input className="w-full border p-2" placeholder="Category" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} required />
          <select className="w-full border p-2" value={form.criticality} onChange={e => setForm(f => ({ ...f, criticality: e.target.value }))} required>
            <option value="">Criticality</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <label><input type="checkbox" checked={form.training_required} onChange={e => setForm(f => ({ ...f, training_required: e.target.checked }))} /> Training Required</label>
          <input className="w-full border p-2" type="number" placeholder="Estimated Time (min)" value={form.estimated_time} onChange={e => setForm(f => ({ ...f, estimated_time: e.target.value }))} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>Cancel</Button>
            <Button type="submit">Create SOP</Button>
          </div>
        </form>
      </Modal>
      <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Edit SOP">
        <form onSubmit={handleEditSOP} className="space-y-4">
          <input className="w-full border p-2" placeholder="Title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
          <input className="w-full border p-2" placeholder="Category" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} required />
          <select className="w-full border p-2" value={form.criticality} onChange={e => setForm(f => ({ ...f, criticality: e.target.value }))} required>
            <option value="">Criticality</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <label><input type="checkbox" checked={form.training_required} onChange={e => setForm(f => ({ ...f, training_required: e.target.checked }))} /> Training Required</label>
          <input className="w-full border p-2" type="number" placeholder="Estimated Time (min)" value={form.estimated_time} onChange={e => setForm(f => ({ ...f, estimated_time: e.target.value }))} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>Cancel</Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default QASOPManagementPage;
