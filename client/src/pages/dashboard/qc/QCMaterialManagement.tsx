import React, { useState, useEffect } from 'react';
import { Plus, Search, Filter, FileText, ClipboardCheck, BarChart3 } from 'lucide-react';

interface QCMaterial {
  qc_material_id: string;
  material_name: string;
  material_code: string;
  material_type: string;
  grade?: string;
  supplier?: string;
  quality_status: string;
  stock_score?: string;
  reference_number?: string;
  qc_tests: QCTest[];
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
}

const QCMaterialManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState('RAW_MATERIAL');
  const [materials, setMaterials] = useState<QCMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [showQCTestModal, setShowQCTestModal] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState<QCMaterial | null>(null);
  const [showAddMaterialModal, setShowAddMaterialModal] = useState(false);
  const [packagingMaterials, setPackagingMaterials] = useState<QCMaterial[]>([]);
  const [finalProducts, setFinalProducts] = useState<QCMaterial[]>([]);
  const [artworks, setArtworks] = useState<QCMaterial[]>([]);
  const [instructions, setInstructions] = useState<any[]>([]);
  const [showAddFinalProductModal, setShowAddFinalProductModal] = useState(false);
  const [showAddArtworkModal, setShowAddArtworkModal] = useState(false);
  const [showAddInstructionModal, setShowAddInstructionModal] = useState(false);

  const tabs = [
    { id: 'RAW_MATERIAL', label: 'Raw Materials' },
    { id: 'PACKAGING_MATERIAL', label: 'Packaging Material' },
    { id: 'FINAL_PRODUCT', label: 'Final Products' },
    { id: 'ARTWORK', label: 'Artwork' },
    { id: 'INSTRUCTIONS', label: 'Instructions & Checklists' }
  ];

  const fetchMaterials = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/qc-materials?type=${activeTab}`);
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

  // Fetch for packaging materials
  const fetchPackagingMaterials = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/qc-materials?type=PACKAGING_MATERIAL`);
      const data = await response.json();
      if (data.success) {
        setPackagingMaterials(data.data);
      }
    } catch (error) {
      console.error('Error fetching packaging materials:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch for final products
  const fetchFinalProducts = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/qc-materials?type=FINAL_PRODUCT`);
      const data = await response.json();
      if (data.success) setFinalProducts(data.data);
    } catch (error) {
      console.error('Error fetching final products:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch for artworks
  const fetchArtworks = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/qc-materials?type=ARTWORK`);
      const data = await response.json();
      if (data.success) setArtworks(data.data);
    } catch (error) {
      console.error('Error fetching artworks:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch for instructions & checklists (QC Protocols)
  const fetchInstructions = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/qc-protocols`);
      const data = await response.json();
      if (data.success) setInstructions(data.data);
    } catch (error) {
      console.error('Error fetching instructions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'RAW_MATERIAL') {
      fetchMaterials();
    } else if (activeTab === 'PACKAGING_MATERIAL') {
      fetchPackagingMaterials();
    } else if (activeTab === 'FINAL_PRODUCT') {
      fetchFinalProducts();
    } else if (activeTab === 'ARTWORK') {
      fetchArtworks();
    } else if (activeTab === 'INSTRUCTIONS') {
      fetchInstructions();
    }
  }, [activeTab]);

  const handleQCTest = (material: QCMaterial) => {
    setSelectedMaterial(material);
    setShowQCTestModal(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APPROVED': return 'bg-success-100 text-success-800';
      case 'PENDING': return 'bg-warning-100 text-warning-800';
      case 'FAILED': return 'bg-error-100 text-error-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Table row for raw materials
  const renderMaterialRow = (material: QCMaterial) => (
    <tr key={material.qc_material_id} className="hover:bg-gray-50">
      <td className="py-3 px-4 font-semibold">{material.material_name}</td>
      <td className="py-3 px-4 text-gray-600">{material.grade || '-'}</td>
      <td className="py-3 px-4">
        <span className="inline-block bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">
          {material.material_type.replace('_', ' ')}
        </span>
        <div className="text-xs text-gray-500">{material.material_code}</div>
      </td>
      <td className="py-3 px-4">
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(material.quality_status)}`}>
          {material.quality_status}
        </span>
      </td>
      <td className="py-3 px-4">
        {material.stock_score ? (
          <span className="font-semibold text-green-700">{material.stock_score}</span>
        ) : 'N/A'}
      </td>
      <td className="py-3 px-4">{material.reference_number || '-'}</td>
      <td className="py-3 px-4 flex gap-2">
        <button
          className="px-3 py-1 bg-gray-100 text-primary-600 rounded font-medium hover:bg-primary-50"
          title="View"
        >
          <FileText className="h-4 w-4" />
        </button>
        <button
          className="px-3 py-1 bg-primary-600 text-white rounded font-medium hover:bg-primary-700"
          onClick={() => handleQCTest(material)}
        >
          QC Test
        </button>
      </td>
    </tr>
  );

  // Table row for packaging materials
  const renderPackagingMaterialRow = (material: QCMaterial) => (
    <tr key={material.qc_material_id} className="hover:bg-gray-50">
      <td className="py-3 px-4">
        <div className="font-semibold">{material.material_name}</div>
        <div className="text-xs text-gray-500">{material.grade || '-'}</div>
        <div className="text-xs text-gray-400">Supplier: {material.supplier || '-'}</div>
      </td>
      <td className="py-3 px-4">
        <span className="inline-block bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-xs font-medium">
          PACKAGING MATERIAL
        </span>
        <div className="text-xs text-gray-500">{material.material_code}</div>
        <div className="text-xs text-gray-400">{material.grade || '-'}</div>
      </td>
      <td className="py-3 px-4">
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(material.quality_status)}`}>
          {material.quality_status}
        </span>
      </td>
      <td className="py-3 px-4">
        <div className="font-semibold text-green-700">{material.stock_score || '-'}</div>
      </td>
      <td className="py-3 px-4">{material.reference_number || '-'}</td>
      <td className="py-3 px-4 flex gap-2">
        <button
          className="px-3 py-1 bg-gray-100 text-primary-600 rounded font-medium hover:bg-primary-50"
          title="View"
        >
          <FileText className="h-4 w-4" />
        </button>
        <button
          className="px-3 py-1 bg-primary-600 text-white rounded font-medium hover:bg-primary-700"
          onClick={() => handleQCTest(material)}
        >
          QC Test
        </button>
      </td>
    </tr>
  );

  // Table row for final products
  const renderFinalProductRow = (material: QCMaterial) => (
    <tr key={material.qc_material_id} className="hover:bg-gray-50">
      <td className="py-3 px-4">
        <div className="font-semibold">{material.material_name}</div>
        <div className="text-xs text-gray-500">{material.grade || '-'}</div>
        <div className="text-xs text-gray-400">Supplier: {material.supplier || '-'}</div>
      </td>
      <td className="py-3 px-4">
        <span className="inline-block bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-medium">
          FINAL PRODUCT
        </span>
        <div className="text-xs text-gray-500">{material.material_code}</div>
      </td>
      <td className="py-3 px-4">
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(material.quality_status)}`}>
          {material.quality_status}
        </span>
      </td>
      <td className="py-3 px-4">
        <div className="font-semibold text-green-700">{material.stock_score || '-'}</div>
      </td>
      <td className="py-3 px-4">{material.reference_number || '-'}</td>
      <td className="py-3 px-4 flex gap-2">
        <button className="px-3 py-1 bg-gray-100 text-primary-600 rounded font-medium hover:bg-primary-50" title="View">
          <FileText className="h-4 w-4" />
        </button>
        <button className="px-3 py-1 bg-primary-600 text-white rounded font-medium hover:bg-primary-700" onClick={() => handleQCTest(material)}>
          QC Test
        </button>
      </td>
    </tr>
  );

  // Table row for artwork
  const renderArtworkRow = (material: QCMaterial) => (
    <tr key={material.qc_material_id} className="hover:bg-gray-50">
      <td className="py-3 px-4">
        <div className="font-semibold">{material.material_name}</div>
        <div className="text-xs text-gray-500">{material.grade || '-'}</div>
      </td>
      <td className="py-3 px-4">
        <span className="inline-block bg-purple-100 text-purple-800 px-2 py-1 rounded text-xs font-medium">
          ARTWORK
        </span>
        <div className="text-xs text-gray-500">{material.material_code}</div>
      </td>
      <td className="py-3 px-4">
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(material.quality_status)}`}>
          {material.quality_status}
        </span>
      </td>
      <td className="py-3 px-4">{material.reference_number || '-'}</td>
      <td className="py-3 px-4 flex gap-2">
        <button className="px-3 py-1 bg-gray-100 text-primary-600 rounded font-medium hover:bg-primary-50" title="View">
          <FileText className="h-4 w-4" />
        </button>
        <button className="px-3 py-1 bg-primary-600 text-white rounded font-medium hover:bg-primary-700" onClick={() => handleQCTest(material)}>
          QC Test
        </button>
      </td>
      <td className="py-3 px-4">
        {/* Image preview (if available) */}
        {material.stock_score ? (
          <img src={material.stock_score} alt="Artwork" className="h-10 w-10 object-cover rounded border" />
        ) : (
          <div className="h-10 w-10 bg-gray-100 rounded flex items-center justify-center text-gray-400">🖼️</div>
        )}
      </td>
    </tr>
  );

  // Table row for instructions & checklists (QC Protocols)
  const renderInstructionRow = (instruction: any) => (
    <tr key={instruction.instruction_id} className="hover:bg-gray-50">
      <td className="py-3 px-4">
        <div className="font-semibold">{instruction.sku_name}</div>
        <div className="text-xs text-gray-500">{instruction.instruction_title}</div>
      </td>
      <td className="py-3 px-4">{instruction.qc_tests?.join(', ') || '-'}</td>
      <td className="py-3 px-4">{instruction.acceptance_criteria || '-'}</td>
      <td className="py-3 px-4">{instruction.sampling_plan || '-'}</td>
      <td className="py-3 px-4">{instruction.pharma_compliance || '-'}</td>
      <td className="py-3 px-4">
        <button className="px-3 py-1 bg-primary-600 text-white rounded font-medium hover:bg-primary-700" onClick={() => setShowAddInstructionModal(true)}>
          + QC Protocol
        </button>
      </td>
      <td className="py-3 px-4">
        {/* Image preview (if available) */}
        {instruction.image_url ? (
          <img src={instruction.image_url} alt="Protocol" className="h-10 w-10 object-cover rounded border" />
        ) : (
          <div className="h-10 w-10 bg-gray-100 rounded flex items-center justify-center text-gray-400">🖼️</div>
        )}
      </td>
    </tr>
  );

  return (
    <div className="space-y-6 text-black">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Materials and QC</h1>
          <p className="text-gray-600">Manage materials with quality control protocols</p>
        </div>
        <button className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors">
          <span className="text-sm">🔄</span>
          <span>Real-time Monitoring</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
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

      {/* Card summary and table for Raw Materials */}
      {activeTab === 'RAW_MATERIAL' && (
        <>
          {/* Card summary */}
          <div className="grid grid-cols-4 gap-4 mb-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex flex-col items-center">
              <div className="text-2xl font-bold text-green-700">{materials.filter(m => m.quality_status === 'APPROVED').length}</div>
              <div className="text-sm text-green-700 font-medium">Approved Materials</div>
            </div>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex flex-col items-center">
              <div className="text-2xl font-bold text-yellow-700">{materials.filter(m => m.quality_status === 'PENDING').length}</div>
              <div className="text-sm text-yellow-700 font-medium">Pending Review</div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex flex-col items-center">
              <div className="text-2xl font-bold text-red-700">{materials.filter(m => m.quality_status === 'FAILED').length}</div>
              <div className="text-sm text-red-700 font-medium">Failed/Requires Action</div>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex flex-col items-center">
              <div className="text-2xl font-bold text-blue-700">
                {materials.length > 0
                  ? `${(
                      materials.filter(m => m.stock_score)
                        .map(m => parseFloat(m.stock_score || '0'))
                        .reduce((a, b) => a + b, 0) / materials.length
                    ).toFixed(1)}%`
                  : '99.0%'}
              </div>
              <div className="text-sm text-blue-700 font-medium">Average Quality Score</div>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <h2 className="text-lg font-semibold text-gray-900">Raw Materials</h2>
              <button
                onClick={() => setShowAddMaterialModal(true)}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                + Add Raw Material
              </button>
            </div>
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="py-3 px-4 text-left">Material Details</th>
                  <th className="py-3 px-4 text-left">Type & Code</th>
                  <th className="py-3 px-4 text-left">Quality Status</th>
                  <th className="py-3 px-4 text-left">Stock & Score</th>
                  <th className="py-3 px-4 text-left">Reference Number</th>
                  <th className="py-3 px-4 text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {materials.length > 0 ? (
                  materials.map(renderMaterialRow)
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-500">
                      No raw materials found. Add your first raw material.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Card summary and table for Packaging Materials */}
      {activeTab === 'PACKAGING_MATERIAL' && (
        <>
          <div className="grid grid-cols-4 gap-4 mb-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex flex-col items-center">
              <div className="text-2xl font-bold text-green-700">{packagingMaterials.filter(m => m.quality_status === 'APPROVED').length}</div>
              <div className="text-sm text-green-700 font-medium">Approved Packaging</div>
            </div>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex flex-col items-center">
              <div className="text-2xl font-bold text-yellow-700">{packagingMaterials.filter(m => m.quality_status === 'PENDING').length}</div>
              <div className="text-sm text-yellow-700 font-medium">Pending Review</div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex flex-col items-center">
              <div className="text-2xl font-bold text-red-700">{packagingMaterials.filter(m => m.quality_status === 'FAILED').length}</div>
              <div className="text-sm text-red-700 font-medium">Failed/Requires Action</div>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex flex-col items-center">
              <div className="text-2xl font-bold text-blue-700">
                {packagingMaterials.length > 0
                  ? `${(
                      packagingMaterials.filter(m => m.stock_score)
                        .map(m => parseFloat(m.stock_score || '0'))
                        .reduce((a, b) => a + b, 0) / packagingMaterials.length
                    ).toFixed(1)}%`
                  : '98.0%'}
              </div>
              <div className="text-sm text-blue-700 font-medium">Average Quality Score</div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <h2 className="text-lg font-semibold text-gray-900">Packaging Material</h2>
              <button
                onClick={() => setShowAddMaterialModal(true)}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                + Add Packaging Material
              </button>
            </div>
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="py-3 px-4 text-left">Material Details</th>
                  <th className="py-3 px-4 text-left">Type & Code</th>
                  <th className="py-3 px-4 text-left">Quality Status</th>
                  <th className="py-3 px-4 text-left">Stock & Score</th>
                  <th className="py-3 px-4 text-left">Reference Number</th>
                  <th className="py-3 px-4 text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {packagingMaterials.length > 0 ? (
                  packagingMaterials.map(renderPackagingMaterialRow)
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-500">
                      No packaging materials found. Add your first packaging material.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Card summary and table for Final Products */}
      {activeTab === 'FINAL_PRODUCT' && (
        <>
          <div className="grid grid-cols-4 gap-4 mb-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex flex-col items-center">
              <div className="text-2xl font-bold text-green-700">{finalProducts.filter(m => m.quality_status === 'APPROVED').length}</div>
              <div className="text-sm text-green-700 font-medium">Approved Materials</div>
            </div>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex flex-col items-center">
              <div className="text-2xl font-bold text-yellow-700">{finalProducts.filter(m => m.quality_status === 'PENDING').length}</div>
              <div className="text-sm text-yellow-700 font-medium">Pending Review</div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex flex-col items-center">
              <div className="text-2xl font-bold text-red-700">{finalProducts.filter(m => m.quality_status === 'FAILED').length}</div>
              <div className="text-sm text-red-700 font-medium">Failed/Requires Action</div>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex flex-col items-center">
              <div className="text-2xl font-bold text-blue-700">
                {finalProducts.length > 0
                  ? `${(
                      finalProducts.filter(m => m.stock_score)
                        .map(m => parseFloat(m.stock_score || '0'))
                        .reduce((a, b) => a + b, 0) / finalProducts.length
                    ).toFixed(1)}%`
                  : '98.6%'}
              </div>
              <div className="text-sm text-blue-700 font-medium">Average Quality Score</div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <h2 className="text-lg font-semibold text-gray-900">Final Products</h2>
              <button
                onClick={() => setShowAddFinalProductModal(true)}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                + Add Final Product
              </button>
            </div>
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="py-3 px-4 text-left">Material Details</th>
                  <th className="py-3 px-4 text-left">Type & Code</th>
                  <th className="py-3 px-4 text-left">Quality Status</th>
                  <th className="py-3 px-4 text-left">Stock & Score</th>
                  <th className="py-3 px-4 text-left">Reference Number</th>
                  <th className="py-3 px-4 text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {finalProducts.length > 0 ? (
                  finalProducts.map(renderFinalProductRow)
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-500">
                      No final products found. Add your first final product.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Artwork Table */}
      {activeTab === 'ARTWORK' && (
        <>
          <div className="grid grid-cols-4 gap-4 mb-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex flex-col items-center">
              <div className="text-2xl font-bold text-green-700">{artworks.filter(m => m.quality_status === 'APPROVED').length}</div>
              <div className="text-sm text-green-700 font-medium">Approved Artworks</div>
            </div>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex flex-col items-center">
              <div className="text-2xl font-bold text-yellow-700">{artworks.filter(m => m.quality_status === 'PENDING').length}</div>
              <div className="text-sm text-yellow-700 font-medium">Under Review</div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex flex-col items-center">
              <div className="text-2xl font-bold text-red-700">{artworks.filter(m => m.quality_status === 'FAILED').length}</div>
              <div className="text-sm text-red-700 font-medium">Rejected</div>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex flex-col items-center">
              <div className="text-2xl font-bold text-blue-700">{artworks.length}</div>
              <div className="text-sm text-blue-700 font-medium">Total Artworks</div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <h2 className="text-lg font-semibold text-gray-900">Artwork</h2>
              <button
                onClick={() => setShowAddArtworkModal(true)}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                + Add Artwork
              </button>
            </div>
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="py-3 px-4 text-left">Artwork Details</th>
                  <th className="py-3 px-4 text-left">Type & Code</th>
                  <th className="py-3 px-4 text-left">Status</th>
                  <th className="py-3 px-4 text-left">Reference Number</th>
                  <th className="py-3 px-4 text-left">Actions</th>
                  <th className="py-3 px-4 text-left">Image</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {artworks.length > 0 ? (
                  artworks.map(renderArtworkRow)
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-500">
                      No artworks found. Add your first artwork.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Instructions & Checklists Table (QC Protocols) */}
      {activeTab === 'INSTRUCTIONS' && (
        <>
          <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <h2 className="text-lg font-semibold text-gray-900">Instructions & Checklists</h2>
              <button
                onClick={() => setShowAddInstructionModal(true)}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                + Add QC Protocol
              </button>
            </div>
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="py-3 px-4 text-left">Material & Protocol</th>
                  <th className="py-3 px-4 text-left">QC Tests</th>
                  <th className="py-3 px-4 text-left">Acceptance Criteria</th>
                  <th className="py-3 px-4 text-left">Sampling & Frequency</th>
                  <th className="py-3 px-4 text-left">Pharma Compliance</th>
                  <th className="py-3 px-4 text-left">Actions</th>
                  <th className="py-3 px-4 text-left">Image</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {instructions.length > 0 ? (
                  instructions.map(renderInstructionRow)
                ) : (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-gray-500">
                      No QC protocols found. Add your first protocol.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* QC Test Modal */}
      {showQCTestModal && selectedMaterial && (
        <QCTestModal
          material={selectedMaterial}
          onClose={() => {
            setShowQCTestModal(false);
            setSelectedMaterial(null);
          }}
          onSubmit={() => {
            fetchMaterials();
            setShowQCTestModal(false);
            setSelectedMaterial(null);
          }}
        />
      )}

      {/* Add Material Modal */}
      {showAddMaterialModal && (
        <AddMaterialModal
          materialType={activeTab}
          onClose={() => setShowAddMaterialModal(false)}
          onSubmit={() => {
            fetchMaterials();
            setShowAddMaterialModal(false);
          }}
        />
      )}

      {/* Add Final Product Modal */}
      {showAddFinalProductModal && (
        <AddFinalProductModal
          onClose={() => setShowAddFinalProductModal(false)}
          onSubmit={() => {
            fetchFinalProducts();
            setShowAddFinalProductModal(false);
          }}
        />
      )}

      {/* Add Artwork Modal */}
      {showAddArtworkModal && (
        <AddArtworkModal
          onClose={() => setShowAddArtworkModal(false)}
          onSubmit={() => {
            fetchArtworks();
            setShowAddArtworkModal(false);
          }}
        />
      )}

      {/* Add Instruction Modal */}
      {showAddInstructionModal && (
        <AddInstructionModal
          onClose={() => setShowAddInstructionModal(false)}
          onSubmit={() => {
            fetchInstructions();
            setShowAddInstructionModal(false);
          }}
        />
      )}
    </div>
  );
};

// QC Test Modal Component
const QCTestModal: React.FC<{
  material: QCMaterial;
  onClose: () => void;
  onSubmit: () => void;
}> = ({ material, onClose, onSubmit }) => {
  const [tests, setTests] = useState<QCTest[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    // Initialize with existing tests or default tests based on material type
    if (material.qc_tests.length > 0) {
      setTests(material.qc_tests);
    } else {
      // Default tests based on material type
      const defaultTests = material.material_type === 'RAW_MATERIAL' ? [
        {
          test_id: '',
          test_name: 'HPLC Assay',
          test_type: 'HPLC_ASSAY',
          acceptance_criteria: 'Assay: 98.0-102.0%, Related Substances: ≤0.1%, Heavy Metals: ≤10ppm, LOD: ≤0.5%',
          sample_value: '99.70',
          measured_value: 0,
          remarks: '',
          status: 'PENDING'
        },
        {
          test_id: '',
          test_name: 'Related Substances',
          test_type: 'RELATED_SUBSTANCES',
          acceptance_criteria: 'Assay: 98.0-102.0%, Related Substances: ≤0.1%, Heavy Metals: ≤10ppm, LOD: ≤0.5%',
          sample_value: '0.056',
          measured_value: 0,
          remarks: '',
          status: 'PENDING'
        },
        {
          test_id: '',
          test_name: 'Residual Solvents',
          test_type: 'RESIDUAL_SOLVENTS',
          acceptance_criteria: 'Assay: 98.0-102.0%, Related Substances: ≤0.1%, Heavy Metals: ≤10ppm, LOD: ≤0.5%',
          sample_value: '',
          measured_value: 0,
          remarks: '',
          status: 'PENDING'
        },
        {
          test_id: '',
          test_name: 'Heavy Metals',
          test_type: 'HEAVY_METALS',
          acceptance_criteria: 'Assay: 98.0-102.0%, Related Substances: ≤0.1%, Heavy Metals: ≤10ppm, LOD: ≤0.5%',
          sample_value: '',
          measured_value: 0,
          remarks: '',
          status: 'PENDING'
        }
      ] : [];
      setTests(defaultTests);
    }
  }, [material]);

  const updateTest = (index: number, field: string, value: any) => {
    const updatedTests = [...tests];
    updatedTests[index] = { ...updatedTests[index], [field]: value };
    setTests(updatedTests);
  };

  const handleSubmit = async (isDraft = false) => {
    try {
      setLoading(true);
      setMessage(null);
      const response = await fetch(`/api/qc-materials/${material.qc_material_id}/tests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`
        },
        body: JSON.stringify({ tests, draft: isDraft }),
      });

      const result = await response.json();
      if (response.ok && result.success) {
        setMessage(result.message || (isDraft ? 'QC draft saved.' : 'QC results submitted.'));
        setTimeout(() => {
          setMessage(null);
          onSubmit();
        }, 1200);
      } else {
        setMessage(result.error || 'Failed to submit.');
      }
    } catch (error) {
      setMessage('Error submitting QC tests.');
      console.error('Error submitting QC tests:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
        {/* Blue Header */}
        <div className="bg-primary-700 text-white p-6 rounded-t-lg flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">QC Test Execution</h2>
            <p className="text-primary-100">Quality Control Testing & Analysis</p>
          </div>
          <button
            onClick={onClose}
            className="text-primary-100 hover:text-white transition-colors text-2xl"
          >
            &times;
          </button>
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-5 gap-4 p-6 bg-gray-50 border-b">
          <div>
            <div className="text-xs text-gray-500 mb-1">MATERIAL NAME</div>
            <div className="font-semibold text-lg text-gray-900">{material.material_name}</div>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">MATERIAL CODE</div>
            <div className="font-semibold text-lg text-primary-600">{material.material_code}</div>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">MATERIAL TYPE</div>
            <span className="inline-block bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm font-medium">
              {material.material_type.replace('_', ' ')}
            </span>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">STAGE</div>
            <div className="font-semibold text-lg text-gray-900">Bulk</div>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">QUALITY STATUS</div>
            <span className={`inline-block px-2 py-1 rounded text-sm font-medium ${getStatusColor(material.quality_status)}`}>
              {material.quality_status}
            </span>
          </div>
        </div>

        {/* Test Information */}
        <div className="p-6 border-b bg-white">
          <div className="font-semibold text-primary-700 mb-2">Test Information</div>
          <div className="grid grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Test Date</label>
              <input
                type="date"
                defaultValue={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 bg-gray-100 text-black border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Batch Number</label>
              <input
                type="text"
                defaultValue="RM-20250814-138"
                className="w-full px-3 py-2 bg-gray-100 text-black border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">HPLC No./UV</label>
              <input
                type="text"
                defaultValue="HPLC-3"
                className="w-full px-3 py-2 bg-gray-100 text-black border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Tested by</label>
              <input
                type="text"
                defaultValue="Guest User"
                className="w-full px-3 py-2 bg-gray-100 text-black border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>
        </div>

        {/* QC Tests Checklist */}
        <div className="p-6 bg-gray-50">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-success-600" />
              <span className="font-semibold text-lg text-gray-900">QC Tests Checklist</span>
              <span className="text-sm text-gray-500">Enter measured values and observe automatic pass/fail evaluation</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">Total Tests</span>
              <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded text-sm font-medium">
                {tests.length}
              </span>
              <button className="text-primary-600 hover:text-primary-800 text-sm font-medium">
                📥 Load Sample Data
              </button>
            </div>
          </div>

          <div className="space-y-6">
            {tests.map((test, index) => (
              <div key={index} className="bg-white border border-gray-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <ClipboardCheck className="h-4 w-4 text-primary-600" />
                    <span className="font-semibold text-gray-900">{test.test_name}</span>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    test.status === 'PASS' ? 'bg-success-100 text-success-800' :
                    test.status === 'FAIL' ? 'bg-error-100 text-error-800' :
                    'bg-warning-100 text-warning-800'
                  }`}>
                    {test.status}
                  </span>
                </div>
                <div className="mb-2">
                  <span className="block bg-yellow-50 text-yellow-800 px-2 py-1 rounded text-xs font-medium">
                    Acceptance Criteria: {test.acceptance_criteria}
                  </span>
                </div>
                {test.sample_value && (
                  <div className="mb-2">
                    <span className="block bg-blue-50 text-blue-800 px-2 py-1 rounded text-xs font-medium">
                      Sample Value: {test.sample_value}
                    </span>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4 mt-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Measured Value *</label>
                    <input
                      type="text"
                      value={test.measured_value || ''}
                      onChange={(e) => updateTest(index, 'measured_value', e.target.value)}
                      placeholder="Enter measured value"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
                    <input
                      type="text"
                      value={test.remarks || ''}
                      onChange={(e) => updateTest(index, 'remarks', e.target.value)}
                      placeholder="Additional notes or observations"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="border-t border-gray-200 px-6 py-4 flex items-center justify-between bg-white">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Cancel
          </button>
          <div className="flex space-x-3">
            <button
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              disabled={loading}
              onClick={() => handleSubmit(true)}
            >
              {loading ? 'Saving...' : 'Save as Draft'}
            </button>
            <button
              onClick={() => handleSubmit(false)}
              disabled={loading}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Submitting...' : 'Submit QC Results'}
            </button>
          </div>
        </div>
        {message && (
          <div className="px-6 py-2 text-center text-sm font-medium text-primary-700 bg-primary-50 rounded-b">
            {message}
          </div>
        )}
      </div>
    </div>
  );
};

// Add Material Modal Component
const AddMaterialModal: React.FC<{
  materialType: string;
  onClose: () => void;
  onSubmit: () => void;
}> = ({ materialType, onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    material_name: '',
    material_code: '',
    material_type: materialType,
    grade: '',
    supplier: '',
    reference_number: ''
  });
  const [suppliers, setSuppliers] = useState<{ supplier_id: string; supplier_name: string }[]>([]);
  const [poNumbers, setPONumbers] = useState<{ po_id: string; po_number: string }[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Fetch suppliers for dropdown (from analytics API)
    fetch('/api/analytics/suppliers', {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token') || ''}`
      }
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          // data.data is array of { value, label }
          setSuppliers(data.data.map((s: any) => ({
            supplier_id: s.value,
            supplier_name: s.label
          })));
        }
      });

    // Fetch PO numbers for dropdown (from payables API)
    fetch('/api/payables', {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token') || ''}`
      }
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          // data.data is array of PO rows
          setPONumbers(data.data.map((po: any) => ({
            po_id: po.po_id,
            po_number: po.po_number
          })));
        }
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const response = await fetch('/api/qc-materials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        onSubmit();
      }
    } catch (error) {
      console.error('Error creating material:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <span className="text-lg font-semibold text-gray-900">
            Add {materialType === 'RAW_MATERIAL' ? 'Raw Material' : 'Packaging Material'}
          </span>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
              <input
                type="text"
                required
                value={formData.material_name}
                onChange={(e) => setFormData({...formData, material_name: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Code *</label>
              <input
                type="text"
                required
                value={formData.material_code}
                onChange={(e) => setFormData({...formData, material_code: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <input
              type="text"
              value={formData.grade}
              onChange={(e) => setFormData({...formData, grade: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Supplier</label>
            <select
              required
              value={formData.supplier}
              onChange={(e) => setFormData({...formData, supplier: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Select Supplier</option>
              {suppliers.map(s => (
                <option key={s.supplier_id} value={s.supplier_name}>{s.supplier_name}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">PO Number</label>
            <select
              value={formData.reference_number}
              onChange={(e) => setFormData({...formData, reference_number: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Purchase Order Number</option>
              {poNumbers.map(po => (
                <option key={po.po_id} value={po.po_number}>{po.po_number}</option>
              ))}
            </select>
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
              {loading ? 'Creating...' : `Create ${materialType === 'RAW_MATERIAL' ? 'Raw Materials' : 'Packaging Material'}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Add Final Product Modal Component
const AddFinalProductModal: React.FC<{
  onClose: () => void;
  onSubmit: () => void;
}> = ({ onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    material_name: '',
    material_code: '',
    material_type: 'FINAL_PRODUCT',
    grade: '',
    supplier: '',
    reference_number: ''
  });
  const [suppliers, setSuppliers] = useState<{ supplier_id: string; supplier_name: string }[]>([]);
  const [poNumbers, setPONumbers] = useState<{ po_id: string; po_number: string }[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Fetch suppliers for dropdown (from analytics API)
    fetch('/api/analytics/suppliers', {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token') || ''}`
      }
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          // data.data is array of { value, label }
          setSuppliers(data.data.map((s: any) => ({
            supplier_id: s.value,
            supplier_name: s.label
          })));
        }
      });

    // Fetch PO numbers for dropdown (from payables API)
    fetch('/api/payables', {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token') || ''}`
      }
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          // data.data is array of PO rows
          setPONumbers(data.data.map((po: any) => ({
            po_id: po.po_id,
            po_number: po.po_number
          })));
        }
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const response = await fetch('/api/qc-materials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        onSubmit();
      }
    } catch (error) {
      console.error('Error creating final product:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <span className="text-lg font-semibold text-gray-900">
            Add Final Product
          </span>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
              <input
                type="text"
                required
                value={formData.material_name}
                onChange={(e) => setFormData({...formData, material_name: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Code *</label>
              <input
                type="text"
                required
                value={formData.material_code}
                onChange={(e) => setFormData({...formData, material_code: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <input
              type="text"
              value={formData.grade}
              onChange={(e) => setFormData({...formData, grade: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Supplier</label>
            <select
              required
              value={formData.supplier}
              onChange={(e) => setFormData({...formData, supplier: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Select Supplier</option>
              {suppliers.map(s => (
                <option key={s.supplier_id} value={s.supplier_name}>{s.supplier_name}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">PO Number</label>
            <select
              value={formData.reference_number}
              onChange={(e) => setFormData({...formData, reference_number: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Purchase Order Number</option>
              {poNumbers.map(po => (
                <option key={po.po_id} value={po.po_number}>{po.po_number}</option>
              ))}
            </select>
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
              {loading ? 'Creating...' : 'Create Final Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Add Artwork Modal Component
const AddArtworkModal: React.FC<{
  onClose: () => void;
  onSubmit: () => void;
}> = ({ onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    material_name: '',
    material_code: '',
    material_type: 'ARTWORK',
    grade: '',
    supplier: '',
    reference_number: ''
  });
  const [suppliers, setSuppliers] = useState<{ supplier_id: string; supplier_name: string }[]>([]);
  const [poNumbers, setPONumbers] = useState<{ po_id: string; po_number: string }[]>([]);
  const [image, setImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Fetch suppliers for dropdown (from analytics API)
    fetch('/api/analytics/suppliers', {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token') || ''}`
      }
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          // data.data is array of { value, label }
          setSuppliers(data.data.map((s: any) => ({
            supplier_id: s.value,
            supplier_name: s.label
          })));
        }
      });

    // Fetch PO numbers for dropdown (from payables API)
    fetch('/api/payables', {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token') || ''}`
      }
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          // data.data is array of PO rows
          setPONumbers(data.data.map((po: any) => ({
            po_id: po.po_id,
            po_number: po.po_number
          })));
        }
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const formDataToSend = new FormData();
      formDataToSend.append('material_name', formData.material_name);
      formDataToSend.append('material_code', formData.material_code);
      formDataToSend.append('material_type', formData.material_type);
      formDataToSend.append('grade', formData.grade);
      formDataToSend.append('supplier', formData.supplier);
      formDataToSend.append('reference_number', formData.reference_number);
      if (image) {
        formDataToSend.append('image', image);
      }

      const response = await fetch('/api/qc-materials', {
        method: 'POST',
        body: formDataToSend,
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`
        },
      });

      if (response.ok) {
        onSubmit();
      }
    } catch (error) {
      console.error('Error creating artwork:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <span className="text-lg font-semibold text-gray-900">
            Add Artwork
          </span>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
              <input
                type="text"
                required
                value={formData.material_name}
                onChange={(e) => setFormData({...formData, material_name: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Code *</label>
              <input
                type="text"
                required
                value={formData.material_code}
                onChange={(e) => setFormData({...formData, material_code: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <input
              type="text"
              value={formData.grade}
              onChange={(e) => setFormData({...formData, grade: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Supplier</label>
            <select
              required
              value={formData.supplier}
              onChange={(e) => setFormData({...formData, supplier: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Select Supplier</option>
              {suppliers.map(s => (
                <option key={s.supplier_id} value={s.supplier_name}>{s.supplier_name}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">PO Number</label>
            <select
              value={formData.reference_number}
              onChange={(e) => setFormData({...formData, reference_number: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Purchase Order Number</option>
              {poNumbers.map(po => (
                <option key={po.po_id} value={po.po_number}>{po.po_number}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Artwork Image</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => e.target.files && setImage(e.target.files[0])}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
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
              {loading ? 'Creating...' : 'Create Artwork'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Add Instruction Modal Component
const AddInstructionModal: React.FC<{
  onClose: () => void;
  onSubmit: () => void;
}> = ({ onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    material_type: '',
    priority: '',
    material_id: '',
    material_code: '',
    protocol_name: '',
    qc_tests: '',
    acceptance_criteria: '',
    sampling_plan: '',
    test_frequency: '',
    pharma_compliance: '',
    ip_reference: '',
    bp_reference: '',
    gmp_guideline: '',
    fda_guideline: '',
    attachments: [] as File[]
  });
  const [materials, setMaterials] = useState<{ value: string; label: string; code: string }[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Fetch materials for dropdown based on selected material_type
    if (formData.material_type) {
      fetch(`/api/qc-materials?type=${formData.material_type}`)
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setMaterials(data.data.map((m: any) => ({
              value: m.qc_material_id,
              label: m.material_name,
              code: m.material_code
            })));
          }
        });
    }
  }, [formData.material_type]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFormData({ ...formData, attachments: Array.from(e.target.files) });
    }
  };

  const handleMaterialChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;
    const selected = materials.find(m => m.value === selectedId);
    setFormData({
      ...formData,
      material_id: selectedId,
      material_code: selected ? selected.code : ''
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const dataToSend = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        if (key === 'attachments' && Array.isArray(value)) {
          value.forEach((file: File) => dataToSend.append('attachments', file));
        } else {
          dataToSend.append(key, value as string);
        }
      });
      const response = await fetch('/api/qc-protocols', {
        method: 'POST',
        body: dataToSend,
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`
        }
      });
      if (response.ok) {
        onSubmit();
      }
    } catch (error) {
      console.error('Error creating QC protocol:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <span className="text-lg font-semibold text-gray-900">
            Add QC Protocol
          </span>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Material Type *</label>
              <select
                required
                value={formData.material_type}
                onChange={e => setFormData({ ...formData, material_type: e.target.value, material_id: '', material_code: '' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Select type</option>
                <option value="RAW_MATERIAL">Raw Material</option>
                <option value="PACKAGING_MATERIAL">Packaging Material</option>
                <option value="FINAL_PRODUCT">Final Product</option>
                <option value="ARTWORK">Artwork</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority *</label>
              <select
                required
                value={formData.priority}
                onChange={e => setFormData({ ...formData, priority: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Select priority</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Select Material *</label>
              <select
                required
                value={formData.material_id}

                onChange={handleMaterialChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Choose material from list</option>
                {materials.map(m => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Material Code</label>
              <input
                type="text"
                value={formData.material_code}
                readOnly
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100"
                placeholder="Auto-filled from selection"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Protocol Name *</label>
            <input
              type="text"
              required
              value={formData.protocol_name}
              onChange={e => setFormData({ ...formData, protocol_name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              placeholder="e.g., API Identity and Purity Testing"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">QC Tests *</label>
            <textarea
              required
              value={formData.qc_tests}
              onChange={e => setFormData({ ...formData, qc_tests: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              placeholder="Enter tests separated by commas"
              rows={2}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Acceptance Criteria *</label>
            <textarea
              required
              value={formData.acceptance_criteria}
              onChange={e => setFormData({ ...formData, acceptance_criteria: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              placeholder="e.g., Assay: 98.0-102.0%, Water: <0.5%, Heavy Metals: <10ppm"
              rows={2}
            />
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Sampling Plan *</label>
              <input
                type="text"
                required
                value={formData.sampling_plan}
                onChange={e => setFormData({ ...formData, sampling_plan: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="e.g., 1 sample per 25kg"
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Test Frequency *</label>
              <input
                type="text"
                required
                value={formData.test_frequency}
                onChange={e => setFormData({ ...formData, test_frequency: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="e.g., Every batch"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pharma Compliance Standards *</label>
            <input
              type="text"
              required
              value={formData.pharma_compliance}
              onChange={e => setFormData({ ...formData, pharma_compliance: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              placeholder="e.g., USP <621>, ICH Q3D"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Regulatory References</label>
            <div className="grid grid-cols-2 gap-4">
              <input
                type="text"
                value={formData.ip_reference}
                onChange={e => setFormData({ ...formData, ip_reference: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="IP (Indian Pharmacopoeia) Reference"
              />
              <input
                type="text"
                value={formData.bp_reference}
                onChange={e => setFormData({ ...formData, bp_reference: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="BP (British Pharmacopoeia) Reference"
              />
            </div>
            <div className="grid grid-cols-2 gap-4 mt-2">
              <input
                type="text"
                value={formData.gmp_guideline}
                onChange={e => setFormData({ ...formData, gmp_guideline: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="GMP Guidelines Reference"
              />
              <input
                type="text"
                value={formData.fda_guideline}
                onChange={e => setFormData({ ...formData, fda_guideline: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="FDA Guidance Reference"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Attachments</label>
            <input
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.png"
              onChange={handleFileChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
            <div className="text-xs text-gray-500 mt-1">
              Supported formats: PDF, DOC, DOCX, XLS, XLSX, JPG, PNG (Max 10MB)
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
              {loading ? 'Creating...' : 'Create QC Protocol'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'APPROVED': return 'bg-success-100 text-success-800';
    case 'PENDING': return 'bg-warning-100 text-warning-800';
    case 'FAILED': return 'bg-error-100 text-error-800';
    default: return 'bg-gray-100 text-gray-800';
  }
};

export default QCMaterialManagement;