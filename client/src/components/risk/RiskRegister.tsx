import React, { useState, useEffect } from 'react';
import { Plus, Search, Eye, Edit, Trash2, AlertTriangle } from 'lucide-react';
import IdentifyRiskModal from './IdentifyRiskModal';

interface Risk {
  risk_id: string;
  risk_number: string;
  title: string;
  category: string;
  probability: number;
  impact: number;
  risk_score: number;
  risk_level: string;
  owner: string;
  status: string;
  created_at: string;
}

const RiskRegister: React.FC = () => {
  const [risks, setRisks] = useState<Risk[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterLevel, setFilterLevel] = useState('');
  const [showIdentifyModal, setShowIdentifyModal] = useState(false);

  // New: view / edit / mitigation state
  const [selectedRisk, setSelectedRisk] = useState<Risk | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showMitigationModal, setShowMitigationModal] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '',
    category: '',
    owner: '',
    probability: 1,
    impact: 1,
    description: '',
    status: ''
  });
  const [mitigationForm, setMitigationForm] = useState({
    mitigation_action: '',
    assigned_to: '',
    target_date: ''
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchRisks();
  }, []);

  const fetchRisks = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filterCategory) params.append('category', filterCategory);
      if (filterLevel) params.append('risk_level', filterLevel);

      const response = await fetch(`/api/risk/risks?${params}`);
      const data = await response.json();
      if (data.success) {
        setRisks(data.data);
      }
    } catch (error) {
      console.error('Error fetching risks:', error);
    } finally {
      setLoading(false);
    }
  };

  // --- NEW: button handlers ---
  const openViewRisk = async (riskId: string) => {
    try {
      const res = await fetch(`/api/risk/risks/${riskId}`);
      const data = await res.json();
      if (data.success) {
        setSelectedRisk(data.data);
        setShowViewModal(true);
      } else {
        alert('Failed to load risk details');
      }
    } catch (err) {
      console.error('openViewRisk error', err);
      alert('Error loading risk');
    }
  };

  const openEditRisk = async (riskId: string) => {
    try {
      const res = await fetch(`/api/risk/risks/${riskId}`);
      const data = await res.json();
      if (data.success) {
        const r = data.data;
        setSelectedRisk(r);
        setEditForm({
          title: r.title || '',
          category: r.category || '',
          owner: r.owner || '',
          probability: r.probability ?? 1,
          impact: r.impact ?? 1,
          description: r.description || '',
          status: r.status || ''
        });
        setShowEditModal(true);
      } else {
        alert('Failed to load risk for edit');
      }
    } catch (err) {
      console.error('openEditRisk error', err);
      alert('Error loading risk for edit');
    }
  };

  const handleSaveEdit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedRisk) return;
    setSaving(true);
    try {
      const payload: any = {
        title: editForm.title,
        category: editForm.category,
        owner: editForm.owner,
        probability: Number(editForm.probability),
        impact: Number(editForm.impact),
        description: editForm.description,
        status: editForm.status
      };
      const res = await fetch(`/api/risk/risks/${selectedRisk.risk_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setShowEditModal(false);
        await fetchRisks();
      } else {
        const err = await res.json();
        alert(err?.error || 'Failed to update risk');
      }
    } catch (err) {
      console.error('handleSaveEdit error', err);
      alert('Error saving risk');
    } finally {
      setSaving(false);
    }
  };

  const openAddMitigation = (risk: Risk) => {
    setSelectedRisk(risk);
    setMitigationForm({
      mitigation_action: '',
      assigned_to: '',
      target_date: ''
    });
    setShowMitigationModal(true);
  };

  const handleAddMitigation = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedRisk) return;
    setSaving(true);
    try {
      const body = {
        risk_id: selectedRisk.risk_id,
        mitigation_action: mitigationForm.mitigation_action,
        assigned_to: mitigationForm.assigned_to || null,
        target_date: mitigationForm.target_date ? new Date(mitigationForm.target_date).toISOString() : null
      };
      const res = await fetch('/api/risk/mitigations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (res.ok) {
        setShowMitigationModal(false);
        // optional: refresh list or risk details
        await fetchRisks();
      } else {
        const err = await res.json();
        alert(err?.error || 'Failed to create mitigation');
      }
    } catch (err) {
      console.error('handleAddMitigation error', err);
      alert('Error creating mitigation');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRisk = async (riskId: string) => {
    if (!window.confirm('Are you sure you want to delete this risk?')) return;

    try {
      const response = await fetch(`/api/risk/risks/${riskId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchRisks();
      }
    } catch (error) {
      console.error('Error deleting risk:', error);
    }
  };

  const getRiskLevelBadge = (level: string) => {
    const colors = {
      'Critical': 'bg-red-100 text-red-800',
      'High': 'bg-orange-100 text-orange-800',
      'Medium': 'bg-yellow-100 text-yellow-800',
      'Low': 'bg-green-100 text-green-800'
    };
    return colors[level as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      'OPEN': 'bg-red-100 text-red-800',
      'MITIGATED': 'bg-green-100 text-green-800',
      'ACCEPTED': 'bg-blue-100 text-blue-800',
      'TRANSFERRED': 'bg-purple-100 text-purple-800',
      'CLOSED': 'bg-gray-100 text-gray-800'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const filteredRisks = risks.filter(risk => 
    risk.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    risk.risk_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    risk.owner?.toLowerCase().includes(searchTerm.toLowerCase())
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
              placeholder="Search risks..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Categories</option>
            <option value="Product Quality">Product Quality</option>
            <option value="Data Integrity">Data Integrity</option>
            <option value="Supply Chain">Supply Chain</option>
            <option value="Equipment">Equipment</option>
            <option value="Operational">Operational</option>
          </select>

          <select
            value={filterLevel}
            onChange={(e) => setFilterLevel(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Levels</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        <button
          onClick={() => setShowIdentifyModal(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Identify Risk</span>
        </button>
      </div>

      {/* Risk Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading risks...</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left font-medium text-gray-900">Risk ID</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">Title</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">Category</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">Owner</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">Probability</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">Impact</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">Risk Score</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">Risk Level</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">Status</th>
                <th className="px-6 py-3 text-left font-medium text-gray-900">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredRisks.length > 0 ? (
                filteredRisks.map((risk) => (
                  <tr key={risk.risk_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-blue-600">{risk.risk_number}</td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{risk.title}</div>
                    </td>
                    <td className="px-6 py-4 text-gray-600">{risk.category}</td>
                    <td className="px-6 py-4 text-gray-600">{risk.owner || 'Unassigned'}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                        {risk.probability}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded text-xs">
                        {risk.impact}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold">{risk.risk_score}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getRiskLevelBadge(risk.risk_level)}`}>
                        {risk.risk_level}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusBadge(risk.status)}`}>
                        {risk.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button
                          title="View Details"
                          onClick={() => openViewRisk(risk.risk_id)}
                          className="text-blue-600 hover:text-blue-800 p-1"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          title="Edit"
                          onClick={() => openEditRisk(risk.risk_id)}
                          className="text-green-600 hover:text-green-800 p-1"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          title="Add Mitigation"
                          onClick={() => openAddMitigation(risk)}
                          className="text-orange-600 hover:text-orange-800 p-1"
                        >
                          <AlertTriangle className="h-4 w-4" />
                        </button>
                        <button
                          title="Delete"
                          onClick={() => handleDeleteRisk(risk.risk_id)}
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
                  <td colSpan={10} className="px-6 py-8 text-center text-gray-500">
                    No risks found. Click "Identify Risk" to add your first risk.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Identify Risk Modal */}
      {showIdentifyModal && (
        <IdentifyRiskModal
          isOpen={showIdentifyModal}
          onClose={() => setShowIdentifyModal(false)}
          onSuccess={() => {
            setShowIdentifyModal(false);
            fetchRisks();
          }}
        />
      )}

      {/* --- VIEW RISK MODAL --- */}
      {showViewModal && selectedRisk && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start">
              <h3 className="text-lg font-semibold">{selectedRisk.risk_number} — {selectedRisk.title}</h3>
              <button onClick={() => setShowViewModal(false)} className="text-gray-500">Close</button>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <div><strong>Category:</strong> {selectedRisk.category}</div>
              <div><strong>Owner:</strong> {selectedRisk.owner || 'Unassigned'}</div>
              <div><strong>Probability:</strong> {selectedRisk.probability}</div>
              <div><strong>Impact:</strong> {selectedRisk.impact}</div>
              <div><strong>Risk Score:</strong> {selectedRisk.risk_score}</div>
              <div><strong>Risk Level:</strong> {selectedRisk.risk_level}</div>
              <div><strong>Status:</strong> {selectedRisk.status}</div>
              <div><strong>Description:</strong>
                <div className="mt-1 text-gray-700 whitespace-pre-line">{selectedRisk.description || '-'}</div>
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => { setShowViewModal(false); openEditRisk(selectedRisk.risk_id); }} className="px-4 py-2 bg-green-600 text-white rounded">Edit</button>
              <button onClick={() => setShowViewModal(false)} className="px-4 py-2 bg-gray-100 rounded">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* --- EDIT RISK MODAL --- */}
      {showEditModal && selectedRisk && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSaveEdit} className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">Edit Risk — {selectedRisk.risk_number}</h3>
              <button type="button" onClick={() => setShowEditModal(false)} className="text-gray-500">Close</button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-700">Title</label>
                <input value={editForm.title} onChange={(e) => setEditForm(f => ({ ...f, title: e.target.value }))} className="w-full px-3 py-2 border rounded" required />
              </div>
              <div>
                <label className="text-sm text-gray-700">Category</label>
                <input value={editForm.category} onChange={(e) => setEditForm(f => ({ ...f, category: e.target.value }))} className="w-full px-3 py-2 border rounded" />
              </div>
              <div>
                <label className="text-sm text-gray-700">Owner</label>
                <input value={editForm.owner} onChange={(e) => setEditForm(f => ({ ...f, owner: e.target.value }))} className="w-full px-3 py-2 border rounded" />
              </div>
              <div>
                <label className="text-sm text-gray-700">Status</label>
                <input value={editForm.status} onChange={(e) => setEditForm(f => ({ ...f, status: e.target.value }))} className="w-full px-3 py-2 border rounded" />
              </div>
              <div>
                <label className="text-sm text-gray-700">Probability (1-5)</label>
                <input type="number" min={1} max={5} value={editForm.probability} onChange={(e) => setEditForm(f => ({ ...f, probability: Number(e.target.value) }))} className="w-full px-3 py-2 border rounded" />
              </div>
              <div>
                <label className="text-sm text-gray-700">Impact (1-5)</label>
                <input type="number" min={1} max={5} value={editForm.impact} onChange={(e) => setEditForm(f => ({ ...f, impact: Number(e.target.value) }))} className="w-full px-3 py-2 border rounded" />
              </div>
            </div>

            <div className="mt-4">
              <label className="text-sm text-gray-700">Description</label>
              <textarea value={editForm.description} onChange={(e) => setEditForm(f => ({ ...f, description: e.target.value }))} rows={4} className="w-full px-3 py-2 border rounded" />
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setShowEditModal(false)} className="px-4 py-2 bg-gray-100 rounded">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded">{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </form>
        </div>
      )}

      {/* --- ADD MITIGATION MODAL --- */}
      {showMitigationModal && selectedRisk && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleAddMitigation} className="bg-white rounded-lg max-w-lg w-full p-6">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">Add Mitigation — {selectedRisk.risk_number}</h3>
              <button type="button" onClick={() => setShowMitigationModal(false)} className="text-gray-500">Close</button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="text-sm text-gray-700">Mitigation Action *</label>
                <textarea required value={mitigationForm.mitigation_action} onChange={(e) => setMitigationForm(f => ({ ...f, mitigation_action: e.target.value }))} rows={3} className="w-full px-3 py-2 border rounded" />
              </div>
              <div>
                <label className="text-sm text-gray-700">Assigned To</label>
                <input value={mitigationForm.assigned_to} onChange={(e) => setMitigationForm(f => ({ ...f, assigned_to: e.target.value }))} className="w-full px-3 py-2 border rounded" />
              </div>
              <div>
                <label className="text-sm text-gray-700">Target Date</label>
                <input type="date" value={mitigationForm.target_date} onChange={(e) => setMitigationForm(f => ({ ...f, target_date: e.target.value }))} className="w-full px-3 py-2 border rounded" />
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setShowMitigationModal(false)} className="px-4 py-2 bg-gray-100 rounded">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded">{saving ? 'Creating...' : 'Create Mitigation'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default RiskRegister;
