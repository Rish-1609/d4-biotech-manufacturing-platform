import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  FileText, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Edit, 
  Trash2, 
  History, 
  GitBranch,
  Eye,
  Upload,
  X
} from 'lucide-react';
import api from '../../../services/api';

interface SOP {
  sop_id: string;
  sop_number: string;
  title: string;
  category: string;
  version: string;
  status: string;
  description?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  document_url?: string;
  document_name?: string;
  versions: SOPVersion[];
  change_requests: ChangeRequest[];
}

interface SOPVersion {
  version_id: string;
  version_number: string;
  title: string;
  description?: string;
  change_log?: string;
  created_by: string;
  created_date: string;
}

interface ChangeRequest {
  change_request_id: string;
  title: string;
  description?: string;
  business_justification?: string;
  priority: string;
  request_type: string;
  status: string;
  requested_by: string;
  requested_date: string;
  reviewed_by?: string;
  reviewed_date?: string;
  review_comments?: string;
}

const SOPManagementNew: React.FC = () => {
  const [activeTab, setActiveTab] = useState('All SOPs');
  const [sops, setSOPs] = useState<SOP[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showVersionHistoryModal, setShowVersionHistoryModal] = useState(false);
  const [showChangeRequestModal, setShowChangeRequestModal] = useState(false);
  const [showChangeRequestsModal, setShowChangeRequestsModal] = useState(false);
  const [selectedSOP, setSelectedSOP] = useState<SOP | null>(null);
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);

  const tabs = [
    { id: 'All SOPs', label: 'All SOPs', count: 0 },
    { id: 'Manufacturing', label: 'Manufacturing', count: 0 },
    { id: 'Quality Control', label: 'Quality Control', count: 0 },
    { id: 'Cleaning & Sanitization', label: 'Cleaning & Sanitization', count: 0 },
    { id: 'Equipment Operation', label: 'Equipment Operation', count: 0 },
    { id: 'Safety & Environmental', label: 'Safety & Environmental', count: 0 },
    { id: 'Training', label: 'Training', count: 0 }
  ];

  useEffect(() => {
    fetchSOPs();
  }, [activeTab]);

  const fetchSOPs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (activeTab !== 'All SOPs') {
        params.append('category', activeTab);
      }
      
      const response = await api.get(`/sop-management?${params}`);
      if (response.data.success) {
        setSOPs(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching SOPs:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchChangeRequests = async (sopId: string) => {
    try {
      const response = await api.get(`/sop-management/${sopId}/change-requests`);
      if (response.data.success) {
        setChangeRequests(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching change requests:', error);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'UNDER_REVIEW':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case 'DRAFT':
        return <FileText className="h-4 w-4 text-gray-600" />;
      default:
        return <AlertCircle className="h-4 w-4 text-red-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return 'bg-green-100 text-green-800';
      case 'UNDER_REVIEW':
        return 'bg-yellow-100 text-yellow-800';
      case 'DRAFT':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-red-100 text-red-800';
    }
  };

  const handleEdit = (sop: SOP) => {
    setSelectedSOP(sop);
    setShowEditModal(true);
  };

  const handleDelete = async (sopId: string) => {
    if (window.confirm('Are you sure you want to delete this SOP?')) {
      try {
        await api.delete(`/sop-management/${sopId}`);
        fetchSOPs();
      } catch (error) {
        console.error('Error deleting SOP:', error);
      }
    }
  };

  const handleVersionHistory = (sop: SOP) => {
    setSelectedSOP(sop);
    setShowVersionHistoryModal(true);
  };

  const handleCreateChangeRequest = (sop: SOP) => {
    setSelectedSOP(sop);
    setShowChangeRequestModal(true);
  };

  const handleViewChangeRequests = async (sop: SOP) => {
    setSelectedSOP(sop);
    await fetchChangeRequests(sop.sop_id);
    setShowChangeRequestsModal(true);
  };

  const filteredSOPs = sops.filter(sop => 
    activeTab === 'All SOPs' || sop.category === activeTab
  );

  const tabCounts = tabs.map(tab => ({
    ...tab,
    count: tab.id === 'All SOPs' ? sops.length : sops.filter(sop => sop.category === tab.id).length
  }));

  return (
    <div className="space-y-6 text-black">
      {/* Header */}
      <div className="bg-primary-700 text-white p-6 rounded-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center">
              <FileText className="h-8 w-8 mr-3" />
              SOP Management
            </h1>
            <p className="text-primary-100">Manage Standard Operating Procedures with document upload and version control</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-white text-primary-700 rounded-lg hover:bg-primary-50 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Create New SOP</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8 overflow-x-auto">
          {tabCounts.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <span className="flex items-center space-x-2">
                <span>{tab.label}</span>
                <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs">
                  {tab.count}
                </span>
              </span>
            </button>
          ))}
        </nav>
      </div>

      {/* SOPs Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">SOP Number</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Version</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Updated</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="text-gray-500">Loading SOPs...</div>
                  </td>
                </tr>
              ) : filteredSOPs.length > 0 ? (
                filteredSOPs.map((sop) => (
                  <tr key={sop.sop_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {getStatusIcon(sop.status)}
                        <span className="ml-2 text-sm font-medium text-gray-900">{sop.sop_number}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">{sop.title}</div>
                      {sop.description && (
                        <div className="text-sm text-gray-500">{sop.description.substring(0, 100)}...</div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                        {sop.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {sop.version}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(sop.status)}`}>
                        {sop.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(sop.updated_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center space-x-2">
                        {sop.document_url && (
                          <a
                            href={`/api/${sop.document_url}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-900"
                            title="View Document"
                          >
                            <Eye className="h-4 w-4" />
                          </a>
                        )}
                        <button
                          onClick={() => handleEdit(sop)}
                          className="text-yellow-600 hover:text-yellow-900"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleVersionHistory(sop)}
                          className="text-green-600 hover:text-green-900"
                          title="Version History"
                        >
                          <History className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleCreateChangeRequest(sop)}
                          className="text-purple-600 hover:text-purple-900"
                          title="Create Change Request"
                        >
                          <GitBranch className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleViewChangeRequests(sop)}
                          className="bg-orange-100 text-orange-800 px-2 py-1 rounded text-xs hover:bg-orange-200"
                        >
                          Change Requests
                        </button>
                        <button
                          onClick={() => handleDelete(sop.sop_id)}
                          className="text-red-600 hover:text-red-900"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="text-gray-500">
                      <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No SOPs found in the {activeTab} category.</p>
                      <p className="text-sm">Create your first SOP to get started.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals - Implementation continues with CreateSOPModal, EditSOPModal, etc. */}
      {showCreateModal && (
        <CreateSOPModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={() => {
            setShowCreateModal(false);
            fetchSOPs();
          }}
        />
      )}
      {showEditModal && selectedSOP && (
        <EditSOPModal
          sop={selectedSOP}
          onClose={() => setShowEditModal(false)}
          onSubmit={() => {
            setShowEditModal(false);
            fetchSOPs();
          }}
        />
      )}
      {showVersionHistoryModal && selectedSOP && (
        <VersionHistoryModal
          sop={selectedSOP}
          onClose={() => setShowVersionHistoryModal(false)}
        />
      )}
      {showChangeRequestModal && selectedSOP && (
        <CreateChangeRequestModal
          sop={selectedSOP}
          onClose={() => setShowChangeRequestModal(false)}
          onSubmit={() => {
            setShowChangeRequestModal(false);
            fetchSOPs();
          }}
        />
      )}
      {showChangeRequestsModal && selectedSOP && changeRequests.length > 0 && (
        <ChangeRequestsModal
          sop={selectedSOP}
          changeRequests={changeRequests}
          onClose={() => setShowChangeRequestsModal(false)}
          onUpdate={fetchSOPs}
        />
      )}
    </div>
  );
};

// Create SOP Modal Component
const CreateSOPModal: React.FC<{
  onClose: () => void;
  onSubmit: () => void;
}> = ({ onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    title: '',
    category: '',
    description: '',
    created_by: 'Admin User'
  });
  const [document, setDocument] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const categories = [
    'Manufacturing',
    'Quality Control',
    'Cleaning & Sanitization',
    'Equipment Operation',
    'Safety & Environmental',
    'Training'
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.category) {
      alert('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const form = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        form.append(key, value);
      });
      if (document) {
        form.append('document', document);
      }

      const response = await api.post('/sop-management', form, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (response.data.success) {
        onSubmit();
      }
    } catch (error) {
      console.error('Error creating SOP:', error);
      alert('Failed to create SOP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Create New SOP</h2>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              placeholder="e.g., Equipment Cleaning and Sanitization"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
            <select
              required
              value={formData.category}
              onChange={(e) => setFormData({...formData, category: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Select Category</option>
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              placeholder="Procedures for cleaning and sanitizing manufacturing equipment between batches"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              rows={3}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Upload SOP Document</label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={(e) => setDocument(e.target.files?.[0] || null)}
                className="hidden"
                id="document-upload"
              />
              <label
                htmlFor="document-upload"
                className="flex flex-col items-center justify-center cursor-pointer"
              >
                <Upload className="h-8 w-8 text-gray-400 mb-2" />
                <span className="text-sm text-gray-600">
                  {document ? document.name : 'Click to upload or drag and drop'}
                </span>
                <span className="text-xs text-gray-500">PDF, DOC, DOCX up to 50MB</span>
              </label>
            </div>
          </div>
          
          <div className="flex space-x-3 pt-4 justify-end">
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
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create SOP'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Edit SOP Modal Component
const EditSOPModal: React.FC<{
  sop: SOP;
  onClose: () => void;
  onSubmit: () => void;
}> = ({ sop, onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    title: sop.title,
    category: sop.category,
    description: sop.description || '',
    status: sop.status
  });
  const [document, setDocument] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const categories = [
    'Manufacturing',
    'Quality Control',
    'Cleaning & Sanitization',
    'Equipment Operation',
    'Safety & Environmental',
    'Training'
  ];
  const statuses = ['DRAFT', 'UNDER_REVIEW', 'APPROVED', 'ARCHIVED'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const form = new FormData();
      Object.entries(formData).forEach(([k, v]) => { if (v !== undefined && v !== null) form.append(k, String(v)); });
      if (document) form.append('document', document);

      const res = await api.put(`/sop-management/${sop.sop_id}`, form, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data?.success) {
        onSubmit();
      } else {
        alert('Failed to update SOP');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to update SOP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Edit SOP - {sop.sop_number}</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700"><X className="h-5 w-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
            <input type="text" required value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
              <select value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg">
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg">
                {statuses.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})}
              rows={3} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Upload New Version (optional)</label>
            <div className="border-2 border-dashed rounded-lg p-4 text-center">
              <input type="file" accept=".pdf,.doc,.docx" id="edit-document-upload" className="hidden"
                onChange={(e) => setDocument(e.target.files?.[0] || null)} />
              <label htmlFor="edit-document-upload" className="cursor-pointer">
                <Upload className="h-6 w-6 mx-auto text-gray-400" />
                <div className="text-sm text-gray-600 mt-2">{document ? document.name : 'Click to upload new version'}</div>
              </label>
            </div>
          </div>
          <div className="flex justify-end space-x-3 pt-4">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-100 rounded">Cancel</button>
            <button type="submit" disabled={loading} className="px-4 py-2 bg-primary-600 text-white rounded">
              {loading ? 'Updating...' : 'Update SOP'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Version History Modal Component
const VersionHistoryModal: React.FC<{
  sop: SOP;
  onClose: () => void;
}> = ({ sop, onClose }) => {
  const [versions, setVersions] = useState<SOPVersion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await api.get(`/sop-management/${sop.sop_id}/versions`);
        if (res.data?.success) setVersions(res.data.data || []);
      } catch (e) {
        console.error(e);
        alert('Failed to load version history');
      } finally { setLoading(false); }
    })();
  }, [sop.sop_id]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[80vh] overflow-y-auto">
        <div className="p-6 border-b flex items-center justify-between">
          <h3 className="text-lg font-semibold">Version History - {sop.title}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700"><X className="h-5 w-5" /></button>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="text-center text-gray-500">Loading versions...</div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50"><tr>
                <th className="px-4 py-2 text-left text-xs text-gray-500">Version</th>
                <th className="px-4 py-2 text-left text-xs text-gray-500">Created Date</th>
                <th className="px-4 py-2 text-left text-xs text-gray-500">Created By</th>
                <th className="px-4 py-2 text-left text-xs text-gray-500">Change Log</th>
                <th className="px-4 py-2 text-left text-xs text-gray-500">Actions</th>
              </tr></thead>
              <tbody className="bg-white divide-y divide-gray-200">
                <tr className="bg-blue-50">
                  <td className="px-4 py-3">{sop.version} (Current)</td>
                  <td className="px-4 py-3">{new Date(sop.updated_at).toLocaleString()}</td>
                  <td className="px-4 py-3">{sop.created_by}</td>
                  <td className="px-4 py-3">Active version</td>
                  <td className="px-4 py-3">
                    {sop.document_url && <a href={`/api/${sop.document_url}`} target="_blank" rel="noopener noreferrer" className="text-blue-600">View</a>}
                  </td>
                </tr>
                {versions.map(v => (
                  <tr key={v.version_id}>
                    <td className="px-4 py-3">{v.version_number}</td>
                    <td className="px-4 py-3">{new Date(v.created_date).toLocaleString()}</td>
                    <td className="px-4 py-3">{v.created_by}</td>
                    <td className="px-4 py-3">{v.change_log || '—'}</td>
                    <td className="px-4 py-3">{v.document_url ? <a href={`/api/${v.document_url}`} target="_blank" rel="noopener noreferrer" className="text-blue-600">View</a> : '—'}</td>
                  </tr>
                ))}
                {versions.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">No previous versions</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

// Create Change Request Modal Component
const CreateChangeRequestModal: React.FC<{
  sop: SOP;
  onClose: () => void;
  onSubmit: () => void;
}> = ({ sop, onClose, onSubmit }) => {
  const [form, setForm] = useState({
    title: '',
    description: '',
    business_justification: '',
    priority: 'Medium',
    request_type: 'Update',
    requested_by: 'Admin User'
  });
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.description || !form.business_justification) {
      alert('Please fill required fields');
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (file) fd.append('new_document', file);
      const res = await api.post(`/sop-management/${sop.sop_id}/change-requests`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data?.success) {
        onSubmit();
      } else alert('Failed to create change request');
    } catch (err) {
      console.error(err);
      alert('Failed to create change request');
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full">
        <div className="p-6 border-b flex items-center justify-between">
          <h3 className="text-lg font-semibold">Create Change Request - {sop.title}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700"><X className="h-5 w-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium">Change Title *</label>
            <input type="text" required value={form.title} onChange={(e) => setForm({...form, title: e.target.value})}
              className="w-full px-3 py-2 border rounded"/>
          </div>
          <div>
            <label className="block text-sm font-medium">Description *</label>
            <textarea required value={form.description} onChange={(e) => setForm({...form, description: e.target.value})}
              className="w-full px-3 py-2 border rounded" rows={3}/>
          </div>
          <div>
            <label className="block text-sm font-medium">Business Justification *</label>
            <textarea required value={form.business_justification} onChange={(e) => setForm({...form, business_justification: e.target.value})}
              className="w-full px-3 py-2 border rounded" rows={3}/>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium">Priority</label>
              <select value={form.priority} onChange={(e) => setForm({...form, priority: e.target.value})} className="w-full px-3 py-2 border rounded">
                <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium">Request Type</label>
              <select value={form.request_type} onChange={(e) => setForm({...form, request_type: e.target.value})} className="w-full px-3 py-2 border rounded">
                <option>Update</option><option>New</option><option>Retire</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium">Upload New Document (optional)</label>
            <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </div>
          <div className="flex justify-end space-x-3">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-100 rounded">Cancel</button>
            <button type="submit" disabled={loading} className="px-4 py-2 bg-primary-600 text-white rounded">{loading ? 'Submitting...' : 'Submit Change Request'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Change Requests Modal Component
const ChangeRequestsModal: React.FC<{
  sop: SOP;
  changeRequests: ChangeRequest[];
  onClose: () => void;
  onUpdate: () => void;
}> = ({ sop, changeRequests, onClose, onUpdate }) => {
  const [loading, setLoading] = useState(false);
  const handleAction = async (id: string, action: 'APPROVED'|'REJECTED') => {
    if (action === 'REJECTED' && !window.confirm('Reject this change request?')) return;
    if (action === 'APPROVED' && !window.confirm('Approve this change request?')) return;
    setLoading(true);
    try {
      const res = await api.put(`/sop-management/change-requests/${id}`, {
        status: action,
        reviewed_by: 'Admin User',
        review_comments: action === 'APPROVED' ? 'Approved via UI' : 'Rejected via UI'
      });
      if (res.data?.success) {
        onUpdate();
      } else alert('Failed to update change request');
    } catch (err) {
      console.error(err);
      alert('Failed to update change request');
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[80vh] overflow-y-auto">
        <div className="p-6 border-b flex items-center justify-between">
          <h3 className="text-lg font-semibold">Change Requests - {sop.title}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700"><X className="h-5 w-5" /></button>
        </div>
        <div className="p-6">
          {changeRequests.length === 0 ? (
            <div className="text-center text-gray-500">No change requests</div>
          ) : (
            <div className="space-y-3">
              {changeRequests.map(cr => (
                <div key={cr.change_request_id} className="p-4 border rounded flex items-start justify-between">
                  <div>
                    <div className="font-medium">{cr.title}</div>
                    <div className="text-xs text-gray-500">{cr.request_type} • {cr.priority} • {cr.status}</div>
                    <div className="mt-2 text-sm">{cr.description}</div>
                  </div>
                  <div className="flex flex-col gap-2">
                    {cr.status === 'PENDING' && (
                      <>
                        <button onClick={() => handleAction(cr.change_request_id, 'APPROVED')} disabled={loading}
                          className="px-3 py-1 bg-green-600 text-white rounded">Approve</button>
                        <button onClick={() => handleAction(cr.change_request_id, 'REJECTED')} disabled={loading}
                          className="px-3 py-1 bg-red-600 text-white rounded">Reject</button>
                      </>
                    )}
                    <div className="text-xs text-gray-500">{new Date(cr.requested_date).toLocaleString()}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SOPManagementNew;
