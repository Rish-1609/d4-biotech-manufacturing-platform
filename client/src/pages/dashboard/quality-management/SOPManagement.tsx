import React, { useState, useEffect } from 'react';
import { Plus, Search, Filter, Eye, Edit, FileText, Clock, CheckCircle, AlertCircle, Users, X } from 'lucide-react';

interface SOP {
  sop_id: string;
  sop_number: string;
  title: string;
  category: string;
  criticality: string;
  version: string;
  status: string;
  training_required: boolean;
  estimated_time: number;
  created_by: string;
  created_at: string;
  updated_at: string;
  _count: {
    comments: number;
  };
}

interface SOPSummary {
  total: number;
  approved: number;
  underReview: number;
  draft: number;
}

// Move these helper functions to top-level (outside SOPManagement)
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

const getCriticalityColor = (criticality: string) => {
  switch (criticality) {
    case 'CRITICAL':
      return 'bg-red-100 text-red-800';
    case 'HIGH':
      return 'bg-orange-100 text-orange-800';
    case 'MEDIUM':
      return 'bg-yellow-100 text-yellow-800';
    case 'LOW':
      return 'bg-green-100 text-green-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const SOPManagement: React.FC = () => {
  const [sops, setSOPs] = useState<SOP[]>([]);
  const [summary, setSummary] = useState<SOPSummary>({ total: 5, approved: 5, underReview: 0, draft: 0 });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All Categories');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [viewSOP, setViewSOP] = useState<SOP | null>(null);
  const [editSOP, setEditSOP] = useState<SOP | null>(null);

  const categories = [
    'All Categories',
    'RAW MATERIAL',
    'PACKAGING MATERIAL', 
    'FINISHED GOOD',
    'EQUIPMENT',
    'ARTWORK'
  ];

  const statuses = [
    'All Status',
    'DRAFT',
    'UNDER_REVIEW', 
    'APPROVED',
    'ARCHIVED'
  ];

  const fetchSOPs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        search: searchTerm,
        category: categoryFilter,
        status: statusFilter
      });
      
      const response = await fetch(`/api/sop?${params}`);
      const data = await response.json();
      
      if (data.success) {
        setSOPs(data.data);
        setSummary(data.summary);
      }
    } catch (error) {
      console.error('Error fetching SOPs:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSOPs();
  }, [searchTerm, categoryFilter, statusFilter]);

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
            <p className="text-primary-100">Create, edit, and manage Standard Operating Procedures with MS Word-like editing and version control</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-white text-primary-700 rounded-lg hover:bg-primary-50 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Create New SOP</span>
          </button>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-4 gap-4 mt-6">
          <div className="bg-primary-600 p-4 rounded-lg">
            <div className="text-2xl font-bold">{summary.total}</div>
            <div className="text-primary-100 text-sm">Total SOPs</div>
          </div>
          <div className="bg-green-600 p-4 rounded-lg">
            <div className="text-2xl font-bold">{summary.approved}</div>
            <div className="text-green-100 text-sm">Approved</div>
          </div>
          <div className="bg-yellow-600 p-4 rounded-lg">
            <div className="text-2xl font-bold">{summary.underReview}</div>
            <div className="text-yellow-100 text-sm">Under Review</div>
          </div>
          <div className="bg-gray-600 p-4 rounded-lg">
            <div className="text-2xl font-bold">{summary.draft}</div>
            <div className="text-gray-100 text-sm">Draft</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <input
            type="text"
            placeholder="Search SOPs by title, number, or keywords..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>
        <div className="flex gap-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          >
            {categories.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          >
            {statuses.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {/* SOPs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          Array(6).fill(0).map((_, i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-lg p-6 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
              <div className="h-6 bg-gray-200 rounded w-3/4 mb-4"></div>
              <div className="space-y-2">
                <div className="h-3 bg-gray-200 rounded"></div>
                <div className="h-3 bg-gray-200 rounded w-2/3"></div>
              </div>
            </div>
          ))
        ) : sops.length > 0 ? (
          sops.map((sop) => (
            <div key={sop.sop_id} className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getCriticalityColor(sop.criticality)}`}>
                    {sop.criticality}
                  </span>
                  <span className="text-xs text-gray-500">{sop.sop_number}</span>
                </div>
                <div className="flex items-center space-x-1">
                  {getStatusIcon(sop.status)}
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(sop.status)}`}>
                    {sop.status}
                  </span>
                </div>
              </div>

              <h3 className="font-semibold text-lg text-gray-900 mb-2">{sop.title}</h3>
              <p className="text-sm text-gray-600 mb-4">Version {sop.version}</p>

              <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                <span className="flex items-center">
                  <Clock className="h-4 w-4 mr-1" />
                  {sop.estimated_time || 545} min
                </span>
                {sop.training_required && (
                  <span className="flex items-center text-orange-600">
                    <Users className="h-4 w-4 mr-1" />
                    Training Required
                  </span>
                )}
              </div>

              <div className="text-xs text-gray-500 mb-4">
                <div>Created: {new Date(sop.created_at).toLocaleDateString()}</div>
                <div>Updated: {new Date(sop.updated_at).toLocaleDateString()}</div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex space-x-2">
                  <button
                    className="flex items-center px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                    onClick={() => setViewSOP(sop)}
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    View
                  </button>
                  <button
                    className="flex items-center px-3 py-1 text-sm bg-primary-100 text-primary-700 rounded hover:bg-primary-200 transition-colors"
                    onClick={() => setEditSOP(sop)}
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Edit
                  </button>
                </div>
                {sop._count.comments > 0 && (
                  <span className="text-xs text-gray-500">{sop._count.comments} comments</span>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full text-center py-12">
            <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No SOPs found</h3>
            <p className="text-gray-500 mb-4">Get started by creating your first Standard Operating Procedure.</p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create New SOP
            </button>
          </div>
        )}
      </div>

      {/* Create SOP Modal */}
      {showCreateModal && (
        <CreateSOPModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={() => {
            setShowCreateModal(false);
            fetchSOPs();
          }}
        />
      )}

      {/* View SOP Modal (MS Word-like) */}
      {viewSOP && (
        <ViewSOPModal
          sop={viewSOP}
          onClose={() => setViewSOP(null)}
          onEdit={() => {
            setEditSOP(viewSOP);
            setViewSOP(null);
          }}
        />
      )}

      {/* Edit SOP Modal (MS Word-like) */}
      {editSOP && (
        <EditSOPModal
          sop={editSOP}
          onClose={() => setEditSOP(null)}
          onSubmit={() => {
            setEditSOP(null);
            fetchSOPs();
          }}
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
    criticality: '',
    training_required: false,
    estimated_time: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const response = await fetch('/api/sop', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          content: '<p>Start writing your SOP content here...</p>',
          created_by: 'Guest User'
        }),
      });

      if (response.ok) {
        onSubmit();
      }
    } catch (error) {
      console.error('Error creating SOP:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Create New SOP</h2>
          <p className="text-sm text-gray-600">Set up the basic information for your Standard Operating Procedure</p>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              placeholder="e.g., Incoming Inspection of Active Pharmaceutical Ingredients (APIs)"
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
              <option value="RAW MATERIAL">Raw Material</option>
              <option value="PACKAGING MATERIAL">Packaging Material</option>
              <option value="FINISHED GOOD">Finished Good</option>
              <option value="EQUIPMENT">Equipment</option>
              <option value="ARTWORK">Artwork</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Criticality Level *</label>
            <select
              required
              value={formData.criticality}
              onChange={(e) => setFormData({...formData, criticality: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Select Criticality</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Estimated Time (minutes)</label>
            <input
              type="number"
              value={formData.estimated_time}
              onChange={(e) => setFormData({...formData, estimated_time: e.target.value})}
              placeholder="e.g., 30"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>
          
          <div className="flex items-center">
            <input
              type="checkbox"
              id="training_required"
              checked={formData.training_required}
              onChange={(e) => setFormData({...formData, training_required: e.target.checked})}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
            <label htmlFor="training_required" className="ml-2 block text-sm text-gray-700">
              Training Required
            </label>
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

// MS Word-like View SOP Modal
const ViewSOPModal: React.FC<{
  sop: SOP;
  onClose: () => void;
  onEdit: () => void;
}> = ({ sop, onClose, onEdit }) => {
  const [details, setDetails] = useState<any>(null);

  useEffect(() => {
    fetch(`/api/sop/${sop.sop_id}`)
      .then(res => res.json())
      .then(data => {
        if (data.success) setDetails(data.data);
      });
  }, [sop.sop_id]);

  if (!details) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg max-w-4xl w-full p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-2 text-black">Loading SOP...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-auto">
      <div className="bg-white rounded-lg max-w-5xl w-full shadow-xl relative">
        {/* Document Header */}
        <div className="bg-gray-800 px-8 py-6 rounded-t-lg flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-white">{details.title}</div>
            <div className="text-sm text-gray-300">{details.sop_number} &nbsp;|&nbsp; Version {details.version}</div>
          </div>
          <div className="flex gap-2 items-center">
            <span className={`px-3 py-1 rounded-full font-semibold text-xs ${getStatusColor(details.status)} bg-opacity-90`}>
              {details.status}
            </span>
            <button
              className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-800"
              onClick={onEdit}
            >
              Edit SOP
            </button>
            <button
              className="text-white text-2xl px-2"
              onClick={onClose}
              title="Close"
            >
              <X />
            </button>
          </div>
        </div>
        {/* Metadata Bar */}
        <div className="flex gap-8 px-8 py-4 bg-gray-100 border-b items-center">
          <div>
            <span className="text-xs text-gray-500 block mb-1">Category</span>
            <span className="inline-block bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">{details.category}</span>
          </div>
          <div>
            <span className="text-xs text-gray-500 block mb-1">Criticality</span>
            <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${getCriticalityColor(details.criticality)}`}>{details.criticality}</span>
          </div>
          <div>
            <span className="text-xs text-gray-500 block mb-1">Training Required</span>
            <span className="inline-block bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-xs font-medium">{details.training_required ? 'Yes' : 'No'}</span>
          </div>
          <div>
            <span className="text-xs text-gray-500 block mb-1">Status</span>
            <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${getStatusColor(details.status)}`}>{details.status}</span>
          </div>
        </div>
        {/* Document Body */}
        <div className="px-8 py-8 bg-white">
          {/* Purpose */}
          <div className="mb-4">
            <h2 className="font-bold text-lg mb-1">Purpose</h2>
            <div className="text-gray-800">{details.purpose || '-'}</div>
          </div>
          {/* Scope */}
          <div className="mb-4">
            <h2 className="font-bold text-lg mb-1">Scope</h2>
            <div className="text-gray-800">{details.scope || '-'}</div>
          </div>
          {/* Content */}
          <div className="mb-4">
            <h2 className="font-bold text-lg mb-2">Content</h2>
            {/* Static toolbar */}
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-t px-3 py-2 text-xs text-gray-500 font-medium">
              <span>Normal</span>
              <span>|</span>
              <span>Sans Serif</span>
              <span>|</span>
              <span>Normal</span>
              <span>|</span>
              <span className="font-bold">B</span>
              <span className="italic">I</span>
              <span className="underline">U</span>
              <span className="line-through">S</span>
              <span className="text-gray-400">A</span>
              <span className="text-gray-400">X<sup>2</sup></span>
              <span className="text-gray-400">X<sub>2</sub></span>
              <span className="text-gray-400">•</span>
              <span className="text-gray-400">1.</span>
              <span className="text-gray-400">"</span>
              <span className="text-gray-400">‘’</span>
              <span className="text-gray-400">↔</span>
              <span className="text-gray-400">⎌</span>
              <span className="text-gray-400">𝑓𝑥</span>
            </div>
            <div className="border border-t-0 rounded-b bg-white p-4 min-h-[180px]">
              <div dangerouslySetInnerHTML={{ __html: details.content }} />
            </div>
          </div>
          {/* Bottom Bar: Responsibilities, Safety Notes, Metadata, Keywords */}
          <div className="flex flex-wrap gap-8 mt-8 border-t pt-6 text-sm">
            <div className="flex-1 min-w-[220px]">
              <h3 className="font-semibold mb-1">Responsibilities</h3>
              <div className="text-gray-800">{details.responsibilities || '-'}</div>
            </div>
            <div className="flex-1 min-w-[220px]">
              <h3 className="font-semibold mb-1">Safety Notes</h3>
              <div className="text-gray-800">{details.safety_notes || '-'}</div>
            </div>
            <div className="flex-1 min-w-[180px]">
              <h3 className="font-semibold mb-1">Metadata</h3>
              <div className="text-xs text-gray-500">
                <div>Created: {details.created_at ? new Date(details.created_at).toLocaleDateString() : '-'}</div>
                <div>Updated: {details.updated_at ? new Date(details.updated_at).toLocaleDateString() : '-'}</div>
              </div>
            </div>
            <div className="flex-1 min-w-[180px]">
              <h3 className="font-semibold mb-1">Keywords</h3>
              <div className="flex gap-2 flex-wrap">
                {(details.keywords || '').split(',').map((kw: string, i: number) => (
                  <span key={i} className="bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs">{kw.trim()}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// MS Word-like Edit SOP Modal
const EditSOPModal: React.FC<{
  sop: SOP;
  onClose: () => void;
  onSubmit: () => void;
}> = ({ sop, onClose, onSubmit }) => {
  const [details, setDetails] = useState<any>(null);
  const [form, setForm] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    fetch(`/api/sop/${sop.sop_id}`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setDetails(data.data);
          setForm({
            sop_number: data.data.sop_number,
            title: data.data.title,
            category: data.data.category,
            criticality: data.data.criticality,
            content: data.data.content,
            purpose: data.data.purpose,
            scope: data.data.scope,
            responsibilities: data.data.responsibilities,
            safety_notes: data.data.safety_notes,
            keywords: data.data.keywords,
            training_required: data.data.training_required,
            estimated_time: data.data.estimated_time,
          });
        }
      });
  }, [sop.sop_id]);

  const handleContentChange = (e: React.FormEvent<HTMLDivElement>) => {
    setForm({ ...form, content: e.currentTarget.innerHTML });
  };

  const handleSave = async () => {
    setSaving(true);
    await fetch(`/api/sop/${sop.sop_id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    setSaving(false);
    onSubmit();
  };

  // Helper for formatting commands
  const formatContent = (command: string, value?: string) => {
    document.execCommand(command, false, value);
  };

  if (!form) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg max-w-4xl w-full p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-2 text-black">Loading SOP...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-auto">
      <div className="bg-white rounded-lg max-w-5xl w-full shadow-xl relative">
        {/* Document Header */}
        <div className="bg-gray-800 px-8 py-6 rounded-t-lg flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-white">Edit SOP</div>
            <div className="text-sm text-gray-300">{form.sop_number} &nbsp;|&nbsp; {form.title}</div>
          </div>
          <div className="flex gap-2 items-center">
            <button
              className="text-white text-2xl px-2"
              onClick={onClose}
              title="Close"
            >
              <X />
            </button>
          </div>
        </div>
        {/* Metadata Bar */}
        <div className="flex gap-8 px-8 py-4 bg-gray-100 border-b items-center">
          <div>
            <span className="text-xs text-gray-500 block mb-1">Category</span>
            <span className="inline-block bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">{form.category}</span>
          </div>
          <div>
            <span className="text-xs text-gray-500 block mb-1">Criticality</span>
            <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${getCriticalityColor(form.criticality)}`}>{form.criticality}</span>
          </div>
          <div>
            <span className="text-xs text-gray-500 block mb-1">Training Required</span>
            <span className="inline-block bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-xs font-medium">{form.training_required ? 'Yes' : 'No'}</span>
          </div>
        </div>
        {/* Document Body */}
        <div className="px-8 py-8 bg-white">
          {/* Editable fields */}
          <div className="grid grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">SOP Number *</label>
              <input
                type="text"
                value={form.sop_number}
                onChange={e => setForm({ ...form, sop_number: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Category *</label>
              <select
                value={form.category}
                onChange={e => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                required
              >
                <option value="">Select Category</option>
                <option value="RAW MATERIAL">Raw Material</option>
                <option value="PACKAGING MATERIAL">Packaging Material</option>
                <option value="FINISHED GOOD">Finished Good</option>
                <option value="EQUIPMENT">Equipment</option>
                <option value="ARTWORK">Artwork</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Criticality Level *</label>
              <select
                value={form.criticality}
                onChange={e => setForm({ ...form, criticality: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                required
              >
                <option value="">Select Criticality</option>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
          </div>
          {/* Editable Purpose */}
          <div className="mb-4">
            <h2 className="font-bold text-lg mb-1">Purpose</h2>
            <textarea
              value={form.purpose || ''}
              onChange={e => setForm({ ...form, purpose: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              rows={2}
            />
          </div>
          {/* Editable Scope */}
          <div className="mb-4">
            <h2 className="font-bold text-lg mb-1">Scope</h2>
            <textarea
              value={form.scope || ''}
              onChange={e => setForm({ ...form, scope: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              rows={2}
            />
          </div>
          {/* Editable Content */}
          <div className="mb-4">
            <h2 className="font-bold text-lg mb-2">Content</h2>
            {/* Toolbar with working buttons */}
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-t px-3 py-2 text-xs text-gray-500 font-medium">
              <span>Normal</span>
              <span>|</span>
              <span>Sans Serif</span>
              <span>|</span>
              <span>Normal</span>
              <span>|</span>
              <button type="button" className="font-bold" title="Bold" onClick={() => formatContent('bold')}>B</button>
              <button type="button" className="italic" title="Italic" onClick={() => formatContent('italic')}>I</button>
              <button type="button" className="underline" title="Underline" onClick={() => formatContent('underline')}>U</button>
              <button type="button" className="line-through" title="Strikethrough" onClick={() => formatContent('strikeThrough')}>S</button>
              {/* The rest are static */}
              <span className="text-gray-400">A</span>
              <span className="text-gray-400">X<sup>2</sup></span>
              <span className="text-gray-400">X<sub>2</sub></span>
              <span className="text-gray-400">•</span>
              <span className="text-gray-400">1.</span>
              <span className="text-gray-400">"</span>
              <span className="text-gray-400">‘’</span>
              <span className="text-gray-400">↔</span>
              <span className="text-gray-400">⎌</span>
              <span className="text-gray-400">𝑓𝑥</span>
            </div>
            <div
              className="border border-t-0 rounded-b bg-white p-4 min-h-[180px] outline-none"
              contentEditable
              suppressContentEditableWarning
              onInput={handleContentChange}
              dangerouslySetInnerHTML={{ __html: form.content }}
              style={{ fontFamily: 'inherit', fontSize: '15px' }}
            />
          </div>
          {/* Bottom Bar: Responsibilities, Safety Notes, Metadata, Keywords */}
          <div className="flex flex-wrap gap-8 mt-8 border-t pt-6 text-sm">
            <div className="flex-1 min-w-[220px]">
              <h3 className="font-semibold mb-1">Responsibilities</h3>
              <textarea
                value={form.responsibilities || ''}
                onChange={e => setForm({ ...form, responsibilities: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                rows={2}
              />
            </div>
            <div className="flex-1 min-w-[220px]">
              <h3 className="font-semibold mb-1">Safety Notes</h3>
              <textarea
                value={form.safety_notes || ''}
                onChange={e => setForm({ ...form, safety_notes: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                rows={2}
              />
            </div>
            <div className="flex-1 min-w-[180px]">
              <h3 className="font-semibold mb-1">Metadata</h3>
              <div className="text-xs text-gray-500">
                <div>Created: {details?.created_at ? new Date(details.created_at).toLocaleDateString() : '-'}</div>
                <div>Updated: {details?.updated_at ? new Date(details.updated_at).toLocaleDateString() : '-'}</div>
              </div>
            </div>
            <div className="flex-1 min-w-[180px]">
              <h3 className="font-semibold mb-1">Keywords</h3>
              <input
                type="text"
                value={form.keywords || ''}
                onChange={e => setForm({ ...form, keywords: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="Comma separated"
              />
              <div className="flex gap-2 flex-wrap mt-2">
                {(form.keywords || '').split(',').map((kw: string, i: number) => (
                  <span key={i} className="bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs">{kw.trim()}</span>
                ))}
              </div>
            </div>
          </div>
          {/* Save Button */}
          <div className="flex justify-end gap-3 mt-8">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Update SOP'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SOPManagement;
