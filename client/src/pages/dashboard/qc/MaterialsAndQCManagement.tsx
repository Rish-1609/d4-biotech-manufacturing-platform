import React, { useState, useEffect } from 'react';
import { Plus, FileText, ClipboardCheck, BarChart3, Edit, Eye, Trash2, Award } from 'lucide-react';
import EnhancedQCTestModal from '../../../components/qc/EnhancedQCTestModal';
import CertificateOfAnalysisModal from '../../../components/qc/CertificateOfAnalysisModal';

interface QCMaterial {
  qc_material_id: string;
  material_name: string;
  material_code: string;
  material_type: string;
  category?: string;
  grade?: string;
  supplier?: string;
  supplier_id?: string;
  current_stock?: number;
  quality_status: string;
  quality_score?: number;
  reference_number?: string;
  batch_number?: string;
  storage_conditions?: string;
  description?: string;
  image_url?: string;
  tested_by?: string;
  test_date?: string;
  // New fields for Job ID and sampling details
  job_id?: string;
  created_at?: string;
  sampling_date?: string;
  sampling_location?: string;
  sample_size?: string;
  sampling_method?: string;
  sampled_by?: string;
  qc_tests: QCTest[];
  supplier_ref?: {
    supplier_id: string;
    supplier_name: string;
    email: string;
    phone: string;
  };
}

interface QCTest {
  test_id: string;
  test_name: string;
  test_type: string;
  acceptance_criteria: string;
  sample_value?: string;
  measured_value?: number;
  remarks?: string;
  status: string;
  tested_by?: string;
  test_date?: string;
}

interface Supplier {
  supplier_id: string;
  supplier_name: string;
  email?: string;
  phone?: string;
}

const MaterialsAndQCManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState('RAW_MATERIAL');
  const [materials, setMaterials] = useState<QCMaterial[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showQCTestModal, setShowQCTestModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showCOAModal, setShowCOAModal] = useState(false);
  const [coaData, setCoaData] = useState<any>(null);
  const [selectedMaterial, setSelectedMaterial] = useState<QCMaterial | null>(null);

  const tabs = [
    { id: 'RAW_MATERIAL', label: 'Raw Materials', icon: '', count: 0 },
    { id: 'PACKAGING_MATERIAL', label: 'Packaging Material', icon: '', count: 0 },
    { id: 'IN_PROCESS', label: 'In Process', icon: '', count: 0 },
    { id: 'FINAL_PRODUCT', label: 'Final Products', icon: '', count: 0 },
    { id: 'ARTWORK', label: 'Artwork', icon: '', count: 0 }
  ];

  useEffect(() => {
    fetchMaterials();
    fetchSuppliers();
    // Auto-sync stock materials on component mount and tab change
    autoSyncStockMaterials();
  }, [activeTab]);

  // Add real-time sync check every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      autoSyncStockMaterials();
    }, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, []);

  const autoSyncStockMaterials = async () => {
    try {
      // Fetch materials from stock and add them if not already in QC
      const response = await fetch('/api/materialsandqc/from-stock');
      const data = await response.json();
      
      if (data.success && data.data.length > 0) {
        // Check which materials are not already in QC materials
        const existingMaterials = materials.map(m => m.material_code);
        const newMaterials = data.data.filter(m => !existingMaterials.includes(m.material_code));
        
        // Add new materials to QC management
        for (const material of newMaterials) {
          await fetch('/api/materialsandqc', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              material_name: material.material_name,
              material_code: material.material_code,
              material_type: material.material_type,
              category: material.category,
              supplier_id: material.supplier_id,
              current_stock: material.current_stock,
              batch_number: material.batch_number,
              quality_status: 'PENDING'
            })
          });
        }
        
        // Always refresh the list to show updated stock quantities
        if (newMaterials.length > 0 || materials.length > 0) {
          fetchMaterials(); // Refresh the list
        }
      }
    } catch (error) {
      console.error('Error auto-syncing stock materials:', error);
    }
  };

  const fetchMaterials = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/materialsandqc?type=${activeTab}`);
      const data = await response.json();
      if (data.success) {
        setMaterials(data.data);
      }
    } catch (error) {
      console.error('Error fetching materials:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSuppliers = async () => {
    try {
      // include auth token if available
      const token = localStorage.getItem('token');
      const headers: any = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch('/api/suppliers', { headers });
      if (response.status === 401) {
        console.warn('Unauthorized fetching suppliers (401). Token may be missing or expired.');
        setSuppliers([]);
        return;
      }
      const data = await response.json();
      if (data.success) {
        // server may return { success: true, data: suppliers } or { success: true, data: { suppliers, summary } }
        const payload = Array.isArray(data.data) ? data.data : (data.data?.suppliers ?? data.data);
        setSuppliers(payload);
      } else {
        setSuppliers([]);
      }
    } catch (error) {
      console.error('Error fetching suppliers:', error);
      setSuppliers([]);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APPROVED': return 'bg-green-100 text-green-800';
      case 'PENDING': return 'bg-yellow-100 text-yellow-800';
      case 'FAILED': return 'bg-red-100 text-red-800';
      case 'DRAFT': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredMaterials = materials;

  const getTabCounts = () => {
    const counts: { [key: string]: number } = {};
    materials.forEach(material => {
      counts[material.material_type] = (counts[material.material_type] || 0) + 1;
    });
    return counts;
  };

  const tabCounts = getTabCounts();

  const handleEdit = (material: QCMaterial) => {
    setSelectedMaterial(material);
    setShowEditModal(true);
  };

  const handleView = (material: QCMaterial) => {
    setSelectedMaterial(material);
    setShowViewModal(true);
  };

  const handleQCTest = (material: QCMaterial) => {
    setSelectedMaterial(material);
    setShowQCTestModal(true);
  };

  const handleDelete = async (materialId: string) => {
    if (window.confirm('Are you sure you want to delete this material?')) {
      try {
        const response = await fetch(`/api/materialsandqc/${materialId}`, {
          method: 'DELETE',
        });
        if (response.ok) {
          fetchMaterials();
        }
      } catch (error) {
        console.error('Error deleting material:', error);
      }
    }
  };

  const generateCOA = async (material: QCMaterial) => {
    try {
      const response = await fetch(`/api/materialsandqc/${material.qc_material_id}/certificate-of-analysis`);
      const data = await response.json();
      
      if (data.success) {
        setCoaData(data.data);
        setSelectedMaterial(material);
        setShowCOAModal(true);
      } else {
        console.error('Failed to generate COA:', data.error);
        alert(`Failed to generate Certificate of Analysis: ${data.error}`);
      }
    } catch (error) {
      console.error('Error generating COA:', error);
      alert('Error generating Certificate of Analysis');
    }
  };

  return (
    <div className="space-y-6 text-black">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quality Control Testing</h1>
          <p className="text-gray-600">Perform daily testing operations, record results, and manage test workflows for materials and products</p>
        </div>
        {/* <div className="flex items-center space-x-4">
          
          <button className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
        </div> */}
      </div>



      {/* Tabs with actual counts */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <span className="flex items-center space-x-2">
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs">
                  {tabCounts[tab.id] || 0}
                </span>
              </span>
            </button>
          ))}
        </nav>
      </div>

      {/* Summary Cards with real data */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-green-50 border border-green-200 rounded-lg p-6">
          <div className="flex items-center">
            <div className="flex-1">
              <div className="text-2xl font-bold text-green-700">
                {filteredMaterials.filter(m => m.quality_status === 'APPROVED').length}
              </div>
              <div className="text-sm text-green-700 font-medium">Approved Materials</div>
            </div>
            <div className="text-green-500">
              <ClipboardCheck className="h-8 w-8" />
            </div>
          </div>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <div className="flex items-center">
            <div className="flex-1">
              <div className="text-2xl font-bold text-yellow-700">
                {filteredMaterials.filter(m => m.quality_status === 'PENDING').length}
              </div>
              <div className="text-sm text-yellow-700 font-medium">Pending Review</div>
            </div>
            <div className="text-yellow-500">
              <BarChart3 className="h-8 w-8" />
            </div>
          </div>
        </div>

        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <div className="flex items-center">
            <div className="flex-1">
              <div className="text-2xl font-bold text-red-700">
                {filteredMaterials.filter(m => m.quality_status === 'FAILED').length}
              </div>
              <div className="text-sm text-red-700 font-medium">Failed/Requires Action</div>
            </div>
            <div className="text-red-500">
              <FileText className="h-8 w-8" />
            </div>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-center">
            <div className="flex-1">
              <div className="text-2xl font-bold text-blue-700">
                {filteredMaterials.length > 0
                  ? `${(
                      filteredMaterials.filter(m => m.quality_score)
                        .reduce((sum, m) => sum + (m.quality_score || 0), 0) / 
                      filteredMaterials.filter(m => m.quality_score).length
                    ).toFixed(1)}%`
                  : '0%'}
              </div>
              <div className="text-sm text-blue-700 font-medium">Average Quality Score</div>
            </div>
            <div className="text-blue-500">
              <BarChart3 className="h-8 w-8" />
            </div>
          </div>
        </div>
      </div>

      {/* Materials Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold text-gray-900">
            {tabs.find(t => t.id === activeTab)?.label} ({filteredMaterials.length})
          </h2>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add {tabs.find(t => t.id === activeTab)?.label}</span>
          </button>
        </div>
        
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-gray-500">Loading materials...</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Material</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type & Code</th>
                  {(activeTab === 'IN_PROCESS' || activeTab === 'FINAL_PRODUCT') && (
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Job ID</th>
                  )}
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Supplier</th>
                  {(activeTab === 'RAW_MATERIAL' || activeTab === 'PACKAGING_MATERIAL') && (
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sampling Details</th>
                  )}
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quality Score</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
                  {(activeTab === 'IN_PROCESS' || activeTab === 'FINAL_PRODUCT') && (
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date/Time</th>
                  )}
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Tested</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredMaterials.length > 0 ? (
                  filteredMaterials.map((material) => (
                    <tr key={material.qc_material_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {material.image_url && (
                            <img
                              src={material.image_url}
                              alt={material.material_name}
                              className="h-10 w-10 rounded-lg object-cover mr-3"
                            />
                          )}
                          <div>
                            <div className="text-sm font-medium text-gray-900">{material.material_name}</div>
                            <div className="text-sm text-gray-500">{material.grade || material.category}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                          {material.material_type.replace('_', ' ')}
                        </span>
                        <div className="text-sm text-gray-500 mt-1">{material.material_code}</div>
                      </td>
                      {(activeTab === 'IN_PROCESS' || activeTab === 'FINAL_PRODUCT') && (
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {material.job_id || `JOB-${material.qc_material_id.slice(-8).toUpperCase()}`}
                          </div>
                        </td>
                      )}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{material.supplier || 'N/A'}</div>
                        <div className="text-sm text-gray-500">{material.reference_number || ''}</div>
                      </td>
                      {(activeTab === 'RAW_MATERIAL' || activeTab === 'PACKAGING_MATERIAL') && (
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            <div>{material.sampling_date ? new Date(material.sampling_date).toLocaleDateString() : 'Not sampled'}</div>
                            <div className="text-xs text-gray-500">{material.sampling_location || 'N/A'}</div>
                            <div className="text-xs text-gray-500">
                              {material.sample_size && `Size: ${material.sample_size}`}
                              {material.sampled_by && ` | By: ${material.sampled_by}`}
                            </div>
                          </div>
                        </td>
                      )}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(material.quality_status)}`}>
                          {material.quality_status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {material.quality_score ? `${material.quality_score}%` : 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{material.current_stock || 0} units</div>
                      </td>
                      {(activeTab === 'IN_PROCESS' || activeTab === 'FINAL_PRODUCT') && (
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {material.created_at ? new Date(material.created_at).toLocaleDateString() : 'N/A'}
                          </div>
                          <div className="text-xs text-gray-500">
                            {material.created_at ? new Date(material.created_at).toLocaleTimeString() : ''}
                          </div>
                        </td>
                      )}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {material.test_date ? new Date(material.test_date).toLocaleDateString() : 'Never'}
                        </div>
                        <div className="text-sm text-gray-500">{material.tested_by || ''}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleView(material)}
                            className="text-blue-600 hover:text-blue-900"
                            title="View"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(material)}
                            className="text-yellow-600 hover:text-yellow-900"
                            title="Edit"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleQCTest(material)}
                            className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs hover:bg-green-200"
                          >
                            QC Test
                          </button>
                          {material.quality_status === 'APPROVED' && (
                            <button
                              onClick={() => generateCOA(material)}
                              className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs hover:bg-blue-200 flex items-center"
                              title="Generate Certificate of Analysis"
                            >
                              <Award className="h-3 w-3 mr-1" />
                              COA
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(material.qc_material_id)}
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
                    <td colSpan={
                      8 + 
                      (activeTab === 'IN_PROCESS' || activeTab === 'FINAL_PRODUCT' ? 2 : 0) + 
                      (activeTab === 'RAW_MATERIAL' || activeTab === 'PACKAGING_MATERIAL' ? 1 : 0)
                    } className="px-6 py-12 text-center">
                      <div className="text-gray-500">
                        <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No {tabs.find(t => t.id === activeTab)?.label.toLowerCase()} found.</p>
                        <p className="text-sm">Add your first material to get started.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      {showAddModal && (
        <AddMaterialModal
          materialType={activeTab}
          suppliers={suppliers}
          onClose={() => setShowAddModal(false)}
          onSubmit={() => {
            fetchMaterials();
            setShowAddModal(false);
          }}
        />
      )}

      {showEditModal && selectedMaterial && (
        <EditMaterialModal
          material={selectedMaterial}
          suppliers={suppliers}
          onClose={() => {
            setShowEditModal(false);
            setSelectedMaterial(null);
          }}
          onSubmit={() => {
            fetchMaterials();
            setShowEditModal(false);
            setSelectedMaterial(null);
          }}
        />
      )}

      {showViewModal && selectedMaterial && (
        <ViewMaterialModal
          material={selectedMaterial}
          onClose={() => {
            setShowViewModal(false);
            setSelectedMaterial(null);
          }}
        />
      )}

      {showQCTestModal && selectedMaterial && (
        <EnhancedQCTestModal
          material={selectedMaterial}
          onClose={() => {
            setShowQCTestModal(false);
            setSelectedMaterial(null);
          }}
          onSubmit={async (results) => {
            try {
              // Submit test results to backend
              const response = await fetch(`/api/materialsandqc/${selectedMaterial.qc_material_id}/test-results`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ testResults: results })
              });
              
              if (response.ok) {
                console.log('Test results submitted successfully');
                fetchMaterials();
              } else {
                console.error('Failed to submit test results');
              }
            } catch (error) {
              console.error('Error submitting test results:', error);
            }
            setShowQCTestModal(false);
            setSelectedMaterial(null);
          }}
        />
      )}

      {showCOAModal && coaData && selectedMaterial && (
        <CertificateOfAnalysisModal
          material={selectedMaterial}
          coaData={coaData}
          onClose={() => {
            setShowCOAModal(false);
            setCoaData(null);
            setSelectedMaterial(null);
          }}
        />
      )}
    </div>
  );
};

// --- Added modal components to fix "AddMaterialModal is not defined" runtime error ---
// Minimal implementations — keep concise. They use the same endpoints your page expects.

const AddMaterialModal: React.FC<{
  materialType: string;
  suppliers: Supplier[];
  onClose: () => void;
  onSubmit: () => void;
}> = ({ materialType, suppliers = [], onClose, onSubmit }) => {
  const [form, setForm] = useState({
    material_name: '',
    material_code: '',
    material_type: materialType,
    category: '',
    grade: '',
    supplier_id: '',
    initial_stock: '',
    quality_score: '',
    reference_number: '',
    batch_number: '',
    storage_conditions: '',
    description: ''
  });
  const [image, setImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  // local suppliers list and optional free-text supplier input
  const [suppliersList, setSuppliersList] = useState<Supplier[]>(suppliers || []);
  const [newSupplierInput, setNewSupplierInput] = useState('');
  const [rawMaterialSuggestions, setRawMaterialSuggestions] = useState<{ value: string; label: string }[]>([]);

  const categories = [
    'Chemical',
    'Excipient',
    'Active Pharmaceutical Ingredient',
    'Packaging',
    'Raw Materials',
    'Consumables',
    'Other'
  ];

  useEffect(() => {
    // refresh suppliers and suggestions when modal mounts or materialType changes
    let mounted = true;
    const token = localStorage.getItem('token');

    const fetchSuppliers = async () => {
      try {
        const headers: any = { 'Content-Type': 'application/json' };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        const res = await fetch('/api/suppliers', { headers });
        if (res.status === 401) {
          setSuppliersList(suppliers || []);
          return;
        }
        const data = await res.json();
        if (data.success) {
          const payload = Array.isArray(data.data) ? data.data : (data.data?.suppliers ?? data.data);
          if (mounted) setSuppliersList(payload);
        } else {
          setSuppliersList(suppliers || []);
        }
      } catch (err) {
        console.error('Failed to fetch suppliers:', err);
        setSuppliersList(suppliers || []);
      }
    };

    const fetchSuggestions = async () => {
      try {
        // use the existing qc-materials endpoint to suggest names for the chosen materialType
        const res = await fetch(`/api/qc-materials?type=${materialType}`);
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          setRawMaterialSuggestions(data.data.map((m: any) => ({
            value: m.qc_material_id || m.raw_material_id || m.material_code,
            label: m.material_name || m.name
          })));
        } else {
          setRawMaterialSuggestions([]);
        }
      } catch (err) {
        setRawMaterialSuggestions([]);
      }
    };

    fetchSuppliers();
    fetchSuggestions();

    return () => { mounted = false; };
  }, [materialType, suppliers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const fd = new FormData();
      // include all form fields
      Object.entries(form).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') fd.append(k, v as string);
      });
      // include either supplier_id or free-text supplier name
      if (form.supplier_id) {
        fd.append('supplier_id', form.supplier_id);
      } else if (newSupplierInput && newSupplierInput.trim()) {
        // send supplier name as 'supplier' (backend will accept it as optional)
        fd.append('supplier', newSupplierInput.trim());
      }
      if (image) fd.append('image', image);
      const res = await fetch('/api/materialsandqc', { method: 'POST', body: fd });
      if (res.ok) onSubmit();
      else console.error(await res.text());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <form onSubmit={handleCreate} className="bg-white rounded-lg w-full max-w-2xl p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Add {materialType.replace('_', ' ')}</h3>
          <button type="button" onClick={onClose} className="text-gray-500">Close</button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <input required placeholder="Material name" value={form.material_name} onChange={e => setForm({...form, material_name: e.target.value})} className="p-2 border" />
          <input required placeholder="Material code" value={form.material_code} onChange={e => setForm({...form, material_code: e.target.value})} className="p-2 border" />

          <select value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="p-2 border">
            <option value="">Select category</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          <input type="number" placeholder="Initial stock" value={form.initial_stock} onChange={e => setForm({...form, initial_stock: e.target.value})} className="p-2 border" />

          <input type="number" placeholder="Quality score (%)" value={form.quality_score} onChange={e => setForm({...form, quality_score: e.target.value})} className="p-2 border" />
          <input type="text" placeholder="Batch number" value={form.batch_number} onChange={e => setForm({...form, batch_number: e.target.value})} className="p-2 border" />

          {/* Supplier select remains unchanged; when user picks "Add new..." show optional free-text input */}
          <div className="col-span-2">
            <label className="text-sm text-gray-600">Supplier</label>
            <div className="flex gap-2 mt-1">
              <select value={form.supplier_id || ''} onChange={e => setForm(prev => ({ ...prev, supplier_id: e.target.value }))} className="flex-1 p-2 border">
                <option value="">{suppliersList.length === 0 ? 'No suppliers' : 'Select supplier'}</option>
                {suppliersList.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>)}
                <option value="__input_new__">Add new supplier (enter name)</option>
              </select>

              {/* optional free-text input shown when "Add new supplier" chosen */}
              {(form.supplier_id === '__input_new__' || (!form.supplier_id && newSupplierInput)) && (
                <input
                  value={newSupplierInput}
                  onChange={(e) => setNewSupplierInput(e.target.value)}
                  placeholder="Enter supplier name (optional)"
                  className="w-64 p-2 border"
                />
              )}
            </div>
            
          </div>

          {/* suggestions for packaging/raw */}
          {rawMaterialSuggestions.length > 0 && (
            <div className="col-span-2">
              <label className="text-sm text-gray-600">Suggestions</label>
              <div className="flex gap-2 mt-1 overflow-x-auto">
                {rawMaterialSuggestions.map(s => (
                  <button type="button" key={s.value} onClick={() => setForm(prev => ({ ...prev, material_name: s.label }))} className="px-2 py-1 border rounded text-sm">
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-3">
          <textarea placeholder="Description" value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="w-full p-2 border" rows={3} />
        </div>

        <div className="mt-3 flex items-center gap-3">
          <input type="file" accept="image/*" onChange={e => e.target.files && setImage(e.target.files[0])} />
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={onClose} className="px-3 py-1 border rounded">Cancel</button>
            <button type="submit" disabled={loading} className="px-3 py-1 bg-blue-600 text-white rounded">{loading ? 'Creating...' : 'Create'}</button>
          </div>
        </div>
      </form>
    </div>
  );
};

const EditMaterialModal: React.FC<{
  material: QCMaterial;
  suppliers: Supplier[];
  onClose: () => void;
  onSubmit: () => void;
}> = ({ material, suppliers, onClose, onSubmit }) => {
  const [form, setForm] = useState({
    material_name: material.material_name || '',
    material_code: material.material_code || '',
    material_type: material.material_type || '',
    category: material.category || '',
    grade: material.grade || '',
    supplier_id: material.supplier_id || '',
    initial_stock: (material.current_stock ?? 0).toString(),
    quality_score: (material.quality_score ?? 0).toString(),
    reference_number: material.reference_number || '',
    batch_number: material.batch_number || '',
    storage_conditions: material.storage_conditions || '',
    description: material.description || ''
  });
  const [image, setImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v as string));
      if (image) fd.append('image', image);
      const res = await fetch(`/api/materialsandqc/${material.qc_material_id}`, { method: 'PUT', body: fd });
      if (res.ok) onSubmit();
      else console.error(await res.text());
    } catch (err) {
      console.error(err);
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <form onSubmit={handleUpdate} className="bg-white rounded-lg w-full max-w-2xl p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Edit Material</h3>
          <button type="button" onClick={onClose} className="text-gray-500">Close</button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <input required placeholder="Material name" value={form.material_name} onChange={e => setForm({...form, material_name: e.target.value})} className="p-2 border" />
          <input required placeholder="Material code" value={form.material_code} onChange={e => setForm({...form, material_code: e.target.value})} className="p-2 border" />
          <select value={form.supplier_id} onChange={e => setForm({...form, supplier_id: e.target.value})} className="p-2 border">
            <option value="">Select supplier</option>
            {suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>)}
          </select>
          <input type="number" placeholder="Current stock" value={form.initial_stock} onChange={e => setForm({...form, initial_stock: e.target.value})} className="p-2 border" />
        </div>

        <div className="mt-3">
          <textarea placeholder="Description" value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="w-full p-2 border" rows={3} />
        </div>

        <div className="mt-3 flex items-center gap-3">
          <input type="file" accept="image/*" onChange={e => e.target.files && setImage(e.target.files[0])} />
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={onClose} className="px-3 py-1 border rounded">Cancel</button>
            <button type="submit" disabled={loading} className="px-3 py-1 bg-blue-600 text-white rounded">{loading ? 'Updating...' : 'Update'}</button>
          </div>
        </div>
      </form>
    </div>
  );
};

const ViewMaterialModal: React.FC<{
  material: QCMaterial;
  onClose: () => void;
}> = ({ material, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-2xl p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Material Details</h3>
          <button onClick={onClose} className="text-gray-500">Close</button>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="font-medium">Name</div>
            <div className="text-gray-700">{material.material_name}</div>
            <div className="font-medium mt-2">Code</div>
            <div className="text-gray-700">{material.material_code}</div>
            <div className="font-medium mt-2">Supplier</div>
            <div className="text-gray-700">{material.supplier || material.supplier_ref?.supplier_name || 'N/A'}</div>
          </div>
          <div>
            <div className="font-medium">Quality Status</div>
            <div className="text-gray-700">{material.quality_status}</div>
            <div className="font-medium mt-2">Quality Score</div>
            <div className="text-gray-700">{material.quality_score ? `${material.quality_score}%` : 'N/A'}</div>
            <div className="font-medium mt-2">Stock</div>
            <div className="text-gray-700">{material.current_stock || 0} units</div>
          </div>
        </div>

        {material.description && (
          <div className="mt-4">
            <div className="font-medium">Description</div>
            <div className="text-gray-700">{material.description}</div>
          </div>
        )}
      </div>
    </div>
  );
};



export default MaterialsAndQCManagement;
