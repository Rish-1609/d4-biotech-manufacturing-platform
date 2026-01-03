import React, { useState, useEffect } from 'react';
import { Plus, ClipboardCheck, Eye, Edit, Trash2, TestTube, ChevronDown, ChevronRight } from 'lucide-react';
import { changeRequestService } from '../../../services/changeRequestService';
import toast from 'react-hot-toast';

interface TestConfiguration {
  test_config_id: string;
  test_name: string;
  test_code: string;
  category: string;
  test_method: string;
  expected_range?: string;
  units?: string;
  acceptance_criteria?: string;
  is_mandatory: boolean;
  priority: string;
  _count?: {
    material_assignments: number;
  };
}

interface MaterialAssignment {
  material_type: string;
  material_name: string;
  material_code: string;
  job_id?: string;
  qc_status: string;
  tests: Array<{
    assignment_id: string;
    test_name: string;
    test_code: string;
    category: string;
    status: string;
    is_assigned: boolean;
  }>;
}

interface Material {
  material_name: string;
  material_code: string;
  material_type: string;
  job_id?: string;
}

// Top-level helpers (moved out so modal components can access them)
const getStatusColor = (status: string) => {
  switch (status) {
    case 'QC-PASSED': return 'bg-green-100 text-green-800';
    case 'QC-FAILED': return 'bg-red-100 text-red-800';
    case 'COMPLETED': return 'bg-blue-100 text-blue-800';
    case 'IN_PROGRESS': return 'bg-yellow-100 text-yellow-800';
    case 'PENDING': return 'bg-gray-100 text-gray-800';
    default: return 'bg-gray-100 text-gray-800';
  }
};

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'HIGH': return 'bg-red-100 text-red-800';
    case 'MEDIUM': return 'bg-yellow-100 text-yellow-800';
    case 'LOW': return 'bg-green-100 text-green-800';
    default: return 'bg-gray-100 text-gray-800';
  }
};

const QCSetupInstructions: React.FC = () => {
  const [activeMainTab, setActiveMainTab] = useState('MATERIALS_TEST_ASSIGNMENT');
  const [activeSubTab, setActiveSubTab] = useState('RAW_MATERIAL');
  const [testConfigurations, setTestConfigurations] = useState<TestConfiguration[]>([]);
  const [materialAssignments, setMaterialAssignments] = useState<MaterialAssignment[]>([]);
  const [availableMaterials, setAvailableMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddTestModal, setShowAddTestModal] = useState(false);
  const [showAddMaterialModal, setShowAddMaterialModal] = useState(false);
  const [expandedMaterials, setExpandedMaterials] = useState<string[]>([]);
  const [selectedMaterial, setSelectedMaterial] = useState<MaterialAssignment | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  const [resultModalOpen, setResultModalOpen] = useState(false);
  const [resultModalMode, setResultModalMode] = useState<'add' | 'edit' | 'view'>('add');
  const [activeTestAssignment, setActiveTestAssignment] = useState<any | null>(null); // contains assignment + test info
  const [activeResult, setActiveResult] = useState<any | null>(null);
  const [showChangeRequestModal, setShowChangeRequestModal] = useState(false);
  const [selectedTestConfig, setSelectedTestConfig] = useState<TestConfiguration | null>(null);

  // pagination state for assignments list (server-side)
  const [page, setPage] = useState<number>(1);
  const pageSize = 10;
  const [totalAssignments, setTotalAssignments] = useState<number>(0);

  // NEW: per-tab counts (use server pagination.total for each material_type)
  const [tabCounts, setTabCounts] = useState<Record<string, number>>({});

  const mainTabs = [
    { id: 'MATERIALS_TEST_ASSIGNMENT', label: 'Materials & Test Assignment', icon: ClipboardCheck },
    { id: 'TEST_CONFIGURATIONS', label: 'Test Configurations', icon: TestTube }
  ];

  const subTabs = [
    { id: 'RAW_MATERIAL', label: 'Raw Materials' },
    { id: 'PACKAGING_MATERIAL', label: 'Packaging Material' },
    { id: 'IN_PROCESS', label: 'In Process' },
    { id: 'FINAL_PRODUCT', label: 'Final Products' },
    { id: 'ARTWORK', label: 'Artwork' }
  ];

  useEffect(() => {
    // Always fetch test configurations first for mandatory assignment logic
    fetchTestConfigurations();
    
    if (activeMainTab === 'TEST_CONFIGURATIONS') {
      // Test configs already loaded above
    } else {
      fetchMaterialAssignments();
      fetchAvailableMaterials();
    }
  }, [activeMainTab, activeSubTab]);

  const fetchTabCounts = async () => {
    try {
      const results = await Promise.all(subTabs.map(async (tab) => {
        try {
          const res = await fetch(`/api/qc-setup/material-assignments?material_type=${tab.id}&page=1&limit=1`);
          const d = await res.json();
          return { id: tab.id, count: d?.pagination?.total ?? 0 };
        } catch (err) {
          return { id: tab.id, count: 0 };
        }
      }));
      const map: Record<string, number> = {};
      results.forEach(r => { map[r.id] = r.count; });
      setTabCounts(map);
    } catch (err) {
      // ignore errors - keep previous counts
    }
  };

  // reset page when sub tab changes
  useEffect(() => {
    setPage(1);
  }, [activeSubTab]);

  // refetch when page changes
  useEffect(() => {
    if (activeMainTab !== 'TEST_CONFIGURATIONS') {
      fetchMaterialAssignments();
    }
  }, [page, activeSubTab, activeMainTab]);

  const fetchTestConfigurations = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/qc-setup/test-configurations');
      const data = await response.json();
      if (data.success) {
        setTestConfigurations(data.data);
      }
    } catch (error) {
      console.error('Error fetching test configurations:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMaterialAssignments = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/qc-setup/material-assignments?material_type=${activeSubTab}&page=${page}&limit=${pageSize}`);
      const data = await response.json();
      if (data.success) {
        setMaterialAssignments(data.data || []);
        if (data.pagination) {
          setTotalAssignments(data.pagination.total || 0);
        } else {
          setTotalAssignments((data.data || []).length);
        }
        // update per-tab counts after a successful fetch (keeps badges accurate)
        fetchTabCounts();
      }
    } catch (error) {
      console.error('Error fetching material assignments:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableMaterials = async () => {
    try {
      const response = await fetch('/api/qc-setup/available-materials');
      const data = await response.json();
      if (data.success) {
        // Filter materials by the active sub tab
        const filteredMaterials = data.data.filter(m => m.material_type === activeSubTab);
        setAvailableMaterials(filteredMaterials);
      }
    } catch (error) {
      console.error('Error fetching available materials:', error);
    }
  };

  const toggleMaterialExpansion = (materialCode: string) => {
    setExpandedMaterials(prev =>
      prev.includes(materialCode)
        ? prev.filter(code => code !== materialCode)
        : [...prev, materialCode]
    );
  };

  const handleTestToggle = async (materialCode: string, testConfigId: string, isCurrentlyAssigned: boolean) => {
    try {
      if (isCurrentlyAssigned) {
        // Remove assignment
        const assignment = materialAssignments
          .find(m => m.material_code === materialCode)
          ?.tests.find(t => t.test_config_id === testConfigId);
        
        if (assignment?.assignment_id) {
          await fetch(`/api/qc-setup/material-assignments/${assignment.assignment_id}`, {
            method: 'DELETE'
          });
        }
      } else {
        // Add assignment
        const material = availableMaterials.find(m => m.material_code === materialCode) || 
                         materialAssignments.find(m => m.material_code === materialCode);
        if (material) {
          await fetch('/api/qc-setup/material-assignments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              material_type: material.material_type,
              material_name: material.material_name,
              material_code: material.material_code,
              job_id: material.job_id,
              test_config_ids: [testConfigId]
            })
          });
        }
      }
      // Refresh data (server-side)
      refreshAssignments();
    } catch (error) {
      console.error('Error toggling test assignment:', error);
    }
  };

  const handleViewMaterial = (material: MaterialAssignment) => {
    setSelectedMaterial(material);
    setShowViewModal(true);
  };

  const handleEditMaterial = (material: MaterialAssignment) => {
    setSelectedMaterial(material);
    setShowEditModal(true);
  };

  const handleDeleteMaterial = async (material: MaterialAssignment) => {
    if (window.confirm(`Delete all test assignments for ${material.material_name}?`)) {
      try {
        // Delete all assignments for this material
        await Promise.all(
          material.tests.map(test =>
            fetch(`/api/qc-setup/material-assignments/${test.assignment_id}`, {
              method: 'DELETE'
            })
          )
        );
        refreshAssignments();
      } catch (error) {
        console.error('Error deleting material assignments:', error);
      }
    }
  };

  // Helper to find the test assignment entry for a given test_config_id
  function findTestEntry(assignment: any, test_config_id: string) {
    if (!assignment || !assignment.tests) return null;
    return assignment.tests.find((t: any) => t.test_config_id === test_config_id);
  }

  const openAddResult = (testAssignment: any) => {
    // Ensure we have a proper assignment object with assignment_id
    let assignmentToUse = testAssignment;
    if (!testAssignment?.assignment_id) {
      const materialAssignment = materialAssignments.find(m => m.material_code === testAssignment.material_code);
      const testEntry = materialAssignment?.tests.find(t => t.test_config_id === testAssignment.test_config_id);
      if (testEntry?.assignment_id) {
        assignmentToUse = {
          ...testAssignment,
          assignment_id: testEntry.assignment_id,
          material_name: materialAssignment.material_name,
          test_name: testConfigurations.find(tc => tc.test_config_id === testAssignment.test_config_id)?.test_name
        };
      }
    }

    setActiveTestAssignment(assignmentToUse);
    setActiveResult(null);
    setResultModalMode('add');
    setResultModalOpen(true);
  };

  const openEditResult = (testAssignment: any, result: any) => {
    setActiveTestAssignment(testAssignment);
    setActiveResult(result);
    setResultModalMode('edit');
    setResultModalOpen(true);
  };

  const openViewResult = (testAssignment: any, result: any) => {
    setActiveTestAssignment(testAssignment);
    setActiveResult(result);
    setResultModalMode('view');
    setResultModalOpen(true);
  };



  // derived pagination values (server-driven)
  const totalPages = Math.max(1, Math.ceil(totalAssignments / pageSize));
  const paginatedAssignments = materialAssignments; // already paged by server

  // ensure actions refresh the current page after changes
  const refreshAssignments = () => {
    // keep current page (ensure it's within totalPages)
    if (page > totalPages) setPage(totalPages);
    else fetchMaterialAssignments();
    // refresh tab counts too
    fetchTabCounts();
  };

  const handleChangeRequest = (config: TestConfiguration) => {
    setSelectedTestConfig(config);
    setShowChangeRequestModal(true);
  };

  const handleDeleteChangeRequest = async (config: TestConfiguration) => {
    if (window.confirm(`Are you sure you want to request deletion of "${config.test_name}"?`)) {
      try {
        await changeRequestService.requestTestConfigurationDelete(config.test_config_id, {
          justification: `Delete test configuration: ${config.test_name}`,
          priority: 'MEDIUM'
        });
        toast.success('Test configuration deletion request submitted successfully!');
      } catch (error: any) {
        console.error('Error submitting delete request:', error);
        toast.error(error.response?.data?.message || 'Failed to submit delete request');
      }
    }
  };







  return (
    <div className="space-y-6 text-black">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Method of Analysis</h1>
          <p className="text-gray-600">Manage test configurations and assign tests to materials</p>
        </div>

      </div>

      {/* Main Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {mainTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveMainTab(tab.id)}
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors flex items-center space-x-2 ${
                activeMainTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="h-5 w-5" />
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Materials & Test Assignment Tab */}
      {activeMainTab === 'MATERIALS_TEST_ASSIGNMENT' && (
        <>
          {/* Sub Tabs - Remove the huge count */}
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 overflow-x-auto">
              {subTabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveSubTab(tab.id)}
                  className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors whitespace-nowrap ${
                    activeSubTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <span className="flex items-center space-x-2">
                    <span>{tab.label}</span>
                    <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs">
                      {tabCounts[tab.id] ?? 0}
                    </span>
                  </span>
                </button>
              ))}
            </nav>
          </div>

          {/* Material Assignment Content */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h2 className="text-lg font-semibold text-gray-900">
                {subTabs.find(t => t.id === activeSubTab)?.label}
              </h2>
              <div className="flex space-x-3">
                <div className="text-sm text-gray-600">
                  Available: <span className="font-medium">{availableMaterials.length}</span> | 
                  Assigned: <span className="font-medium">{totalAssignments}</span>
                </div>
                <button
                  onClick={() => setShowAddMaterialModal(true)}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  <span>Assign Tests</span>
                </button>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="text-gray-500">Loading assignments...</div>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {/* Show available materials that aren't assigned yet */}
                {availableMaterials.length > 0 && (
                  <div className="px-6 py-3 bg-blue-50 border-b">
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-blue-800">
                        <strong>{availableMaterials.length}</strong> materials available for test assignment in {subTabs.find(t => t.id === activeSubTab)?.label}
                      </div>
                      <button
                        onClick={() => setShowAddMaterialModal(true)}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                      >
                        Assign Tests to Materials
                      </button>
                    </div>
                  </div>
                )}

                {paginatedAssignments.length > 0 ? (
                  paginatedAssignments.map((assignment, index) => {
                    const isExpanded = expandedMaterials.includes(assignment.material_code);
                    const completedTests = assignment.tests.filter(t => t.status === 'COMPLETED').length;
                    const totalTests = assignment.tests.length;

                    return (
                      <div key={index}>
                        {/* Material Row */}
                        <div className="px-6 py-4 hover:bg-gray-50">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-4">
                              <button
                                onClick={() => toggleMaterialExpansion(assignment.material_code)}
                                className="text-gray-400 hover:text-gray-600"
                              >
                                {isExpanded ? (
                                  <ChevronDown className="h-5 w-5" />
                                ) : (
                                  <ChevronRight className="h-5 w-5" />
                                )}
                              </button>
                              
                              <div>
                                <div className="text-sm font-medium text-gray-900">
                                  {assignment.material_name}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {assignment.material_code} • {assignment.job_id || 'From Stock/Materials'}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center space-x-6">
                              <div className="text-center">
                                <div className="text-sm font-medium text-gray-900">
                                  {assignment.qc_status === 'QC-FAILED' ? 'QC Failed' : 
                                   assignment.qc_status === 'QC-PASSED' ? 'QC Passed' : 
                                   'In Progress'}
                                </div>
                                <div className="text-xs text-gray-500">
                                  {totalTests} test{totalTests !== 1 ? 's' : ''}
                                </div>
                              </div>

                              <div className="flex items-center space-x-2">
                                <button
                                  onClick={() => handleViewMaterial(assignment)}
                                  className="text-blue-600 hover:text-blue-900"
                                  title="View"
                                >
                                  <Eye className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => handleEditMaterial(assignment)}
                                  className="text-yellow-600 hover:text-yellow-900"
                                  title="Edit"
                                >
                                  <Edit className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteMaterial(assignment)}
                                  className="text-red-600 hover:text-red-900"
                                  title="Delete"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Expandable Test Assignment Section */}
                        {isExpanded && (
                          <div className="px-16 py-4 bg-gray-50 border-t">
                            <h4 className="text-sm font-medium text-gray-900 mb-3">Assign Tests</h4>
                            <div className="grid grid-cols-2 gap-3">
                              {testConfigurations.map(test => {
                                const isAssigned = assignment.tests.some(t => t.test_config_id === test.test_config_id);
                                const testEntry = findTestEntry(assignment, test.test_config_id);
                                
                                return (
                                  <label
                                    key={test.test_config_id}
                                    className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-white cursor-pointer"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isAssigned}
                                      onChange={() => handleTestToggle(assignment.material_code, test.test_config_id, isAssigned)}
                                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                      disabled={test.is_mandatory}
                                    />
                                    <div className="flex-1">
                                      <div className="flex items-center space-x-2">
                                        <span className="text-sm font-medium text-gray-900">
                                          {test.test_name}
                                        </span>
                                        <span className="text-xs text-gray-500">
                                          {test.test_code}
                                        </span>
                                        {test.is_mandatory && (
                                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                                            Mandatory
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-xs text-gray-500 mt-1">
                                        {test.category} • {test.test_method}
                                      </div>
                                    </div>

                                    {/* Render Add/Edit/View buttons for results */}
                                    <div className="flex items-center gap-2">
                                      {/* find assignment entry for this test to read result */}
                                      {testEntry && (
                                        <>
                                          <button
                                            onClick={() => {
                                              const latestResult = testEntry.results && testEntry.results.length > 0 
                                                ? testEntry.results[0] 
                                                : testEntry.latest_result;
                                              openViewResult(testEntry, latestResult);
                                            }}
                                            className="text-green-600 hover:text-green-800"
                                            title="View Result"
                                            type="button"
                                          >
                                            <Eye className="h-4 w-4" />
                                          </button>
                                          <button
                                            onClick={() => {
                                              const latestResult = testEntry.results && testEntry.results.length > 0 
                                                ? testEntry.results[0] 
                                                : testEntry.latest_result;
                                              openEditResult(testEntry, latestResult);
                                            }}
                                            className="text-yellow-600 hover:text-yellow-800"
                                            title="Edit Result"
                                            type="button"
                                          >
                                            <Edit className="h-4 w-4" />
                                          </button>
                                        </>
                                      )}
                                      <button
                                        onClick={() => {
                                          const assignmentObj = testEntry || {
                                            assignment_id: testEntry?.assignment_id,
                                            material_code: assignment.material_code,
                                            material_name: assignment.material_name,
                                            test_config_id: test.test_config_id,
                                            test_name: test.test_name,
                                            test_code: test.test_code
                                          };
                                          openAddResult(assignmentObj);
                                        }}
                                        className="text-blue-600 hover:text-blue-800"
                                        title="Add Result"
                                        type="button"
                                      >
                                        <Plus className="h-4 w-4" />
                                      </button>
                                    </div>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="px-6 py-12 text-center">
                    <div className="text-gray-500">
                      <ClipboardCheck className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No materials found for {subTabs.find(t => t.id === activeSubTab)?.label}.</p>
                      <p className="text-sm">
                        {availableMaterials.length > 0 
                          ? 'Click "Assign Tests" to assign tests to available materials.'
                          : 'Add materials to begin test assignments for method of analysis.'
                        }
                      </p>
                    </div>
                  </div>
                )}

                {/* Pagination controls (server-side) */}
                {totalAssignments > 0 && (
                  <div className="px-6 py-4 flex items-center justify-between bg-white">
                    <div className="text-sm text-gray-600">
                      Showing {(totalAssignments === 0) ? 0 : ((page - 1) * pageSize + 1)} - {Math.min(page * pageSize, totalAssignments)} of {totalAssignments} assignments
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page <= 1}
                        className="px-3 py-1 border rounded bg-white hover:bg-gray-50 disabled:opacity-50"
                      >
                        Previous
                      </button>

                      <div className="text-sm text-gray-700 flex items-center gap-2">
                        Page
                        <input
                          type="number"
                          min={1}
                          max={totalPages}
                          value={page}
                          onChange={(e) => {
                            let v = parseInt(e.target.value || '1', 10);
                            if (isNaN(v) || v < 1) v = 1;
                            if (v > totalPages) v = totalPages;
                            setPage(v);
                          }}
                          className="w-14 px-2 py-1 border rounded text-center"
                        />
                        of {totalPages}
                      </div>

                      <button
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page >= totalPages}
                        className="px-3 py-1 border rounded bg-white hover:bg-gray-50 disabled:opacity-50"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* Test Configurations Tab */}
      {activeMainTab === 'TEST_CONFIGURATIONS' && (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b">
            <h2 className="text-lg font-semibold text-gray-900">Test Configurations</h2>
            <button
              onClick={() => setShowAddTestModal(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Add Test Configuration</span>
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-gray-500">Loading test configurations...</div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Test Details</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Method</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Expected Range</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mandatory</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assignments</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {testConfigurations.length > 0 ? (
                    testConfigurations.map((config) => (
                      <tr key={config.test_config_id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{config.test_name}</div>
                            <div className="text-sm text-gray-500">{config.test_code}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                            {config.category}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {config.test_method}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{config.expected_range || 'N/A'}</div>
                          <div className="text-sm text-gray-500">{config.units || ''}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getPriorityColor(config.priority)}`}>
                            {config.priority}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            config.is_mandatory ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'
                          }`}>
                            {config.is_mandatory ? 'Mandatory' : 'Optional'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {config._count?.material_assignments || 0} assignments
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center space-x-2">
                            <button className="text-blue-600 hover:text-blue-900" title="View">
                              <Eye className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => handleChangeRequest(config)}
                              className="px-3 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700 transition-colors"
                              title="Change Request"
                            >
                              Change Request
                            </button>
                            <button 
                              onClick={() => handleDeleteChangeRequest(config)}
                              className="text-red-600 hover:text-red-900" 
                              title="Delete Request"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="px-6 py-12 text-center">
                        <div className="text-gray-500">
                          <TestTube className="h-12 w-12 mx-auto mb-4 opacity-50" />
                          <p>No test configurations found.</p>
                          <p className="text-sm">Add your first test configuration.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Add Test Configuration Modal */}
      {showAddTestModal && (
        <AddTestConfigurationModal
          onClose={() => setShowAddTestModal(false)}
          onSubmit={() => {
            fetchTestConfigurations();
            setShowAddTestModal(false);
          }}
        />
      )}

      {/* Add Material Assignment Modal */}
      {showAddMaterialModal && (
        <AddMaterialAssignmentModal
          materialType={activeSubTab}
          availableMaterials={availableMaterials}
          testConfigurations={testConfigurations}
          onClose={() => setShowAddMaterialModal(false)}
          onSubmit={() => {
            fetchMaterialAssignments();
            setShowAddMaterialModal(false);
          }}
        />
      )}

      {/* View Material Modal */}
      {showViewModal && selectedMaterial && (
        <ViewMaterialModal
          material={selectedMaterial}
          onClose={() => {
            setShowViewModal(false);
            setSelectedMaterial(null);
          }}
        />
      )}

      {/* Edit Material Modal */}
      {showEditModal && selectedMaterial && (
        <EditMaterialModal
          material={selectedMaterial}
          testConfigurations={testConfigurations}
          onClose={() => {
            setShowEditModal(false);
            setSelectedMaterial(null);
          }}
          onSubmit={() => {
            fetchMaterialAssignments();
            setShowEditModal(false);
            setSelectedMaterial(null);
          }}
        />
      )}

      {/* Result Modal (Add / Edit / View) */}
      {resultModalOpen && activeTestAssignment && (
        <ResultModal
          mode={resultModalMode}
          assignment={activeTestAssignment}
          result={activeResult}
          onClose={() => { setResultModalOpen(false); setActiveResult(null); setActiveTestAssignment(null); }}
          onSaved={() => {
            // refresh assignments and close modal
            refreshAssignments();
            setResultModalOpen(false);
            setActiveResult(null);
            setActiveTestAssignment(null);
          }}
        />
      )}

      {/* Test Configuration Change Request Modal */}
      {showChangeRequestModal && selectedTestConfig && (
        <TestConfigChangeRequestModal
          testConfig={selectedTestConfig}
          onClose={() => {
            setShowChangeRequestModal(false);
            setSelectedTestConfig(null);
          }}
          onSubmit={() => {
            setShowChangeRequestModal(false);
            setSelectedTestConfig(null);
            fetchTestConfigurations(); // Refresh test configurations
          }}
        />
      )}
    </div>
  );
};

// Add Test Configuration Modal Component
const AddTestConfigurationModal: React.FC<{
  onClose: () => void;
  onSubmit: () => void;
}> = ({ onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    test_name: '',
    test_code: '',
    category: '',
    test_method: '',
    expected_range: '',
    units: '',
    acceptance_criteria: '',
    is_mandatory: false,
    priority: 'MEDIUM'
  });
  const [loading, setLoading] = useState(false);

  const categories = ['Chemical', 'Physical', 'Microbiological'];
  const testMethods = ['HPLC', 'USP <621>', 'pH meter', 'UV Spectroscopy', 'GC', 'FTIR'];
  const priorities = ['HIGH', 'MEDIUM', 'LOW'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch('/api/qc-setup/test-configurations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        onSubmit();
      }
    } catch (error) {
      console.error('Error creating test configuration:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <span className="text-lg font-semibold text-gray-900">Add New Test Configuration</span>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Test Name *</label>
              <input
                type="text"
                required
                value={formData.test_name}
                onChange={(e) => setFormData({...formData, test_name: e.target.value})}
                placeholder="e.g., Assay by HPLC"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Test Code *</label>
              <input
                type="text"
                required
                value={formData.test_code}
                onChange={(e) => setFormData({...formData, test_code: e.target.value})}
                placeholder="e.g., TC-HPLC-001"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
              <select
                required
                value={formData.category}
                onChange={(e) => setFormData({...formData, category: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select category</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Test Method *</label>
              <select
                required
                value={formData.test_method}
                onChange={(e) => setFormData({...formData, test_method: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select test method</option>
                {testMethods.map(method => (
                  <option key={method} value={method}>{method}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Expected Range</label>
              <input
                type="text"
                value={formData.expected_range}
                onChange={(e) => setFormData({...formData, expected_range: e.target.value})}
                placeholder="e.g., 95.0 - 105.0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Units</label>
              <input
                type="text"
                value={formData.units}
                onChange={(e) => setFormData({...formData, units: e.target.value})}
                placeholder="e.g., %, mg/mL, CFU/g"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Acceptance Criteria</label>
            <textarea
              value={formData.acceptance_criteria}
              onChange={(e) => setFormData({...formData, acceptance_criteria: e.target.value})}
              placeholder="Define the criteria for test acceptance"
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({...formData, priority: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                {priorities.map(priority => (
                  <option key={priority} value={priority}>{priority}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center pt-6">
              <input
                type="checkbox"
                id="mandatory"
                checked={formData.is_mandatory}
                onChange={(e) => setFormData({...formData, is_mandatory: e.target.checked})}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="mandatory" className="ml-2 block text-sm text-gray-900">
                Mandatory Test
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
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Add Test Configuration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Add Material Assignment Modal Component
const AddMaterialAssignmentModal: React.FC<{
  materialType: string;
  availableMaterials: Material[];
  testConfigurations: TestConfiguration[];
  onClose: () => void;
  onSubmit: () => void;
}> = ({ materialType, availableMaterials, testConfigurations, onClose, onSubmit }) => {
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [selectedTests, setSelectedTests] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Auto-select mandatory tests
    const mandatoryTests = testConfigurations
      .filter(test => test.is_mandatory)
      .map(test => test.test_config_id);
    setSelectedTests(mandatoryTests);
  }, [testConfigurations]);

  const handleTestToggle = (testId: string, isMandatory: boolean) => {
    if (isMandatory) return; // Can't deselect mandatory tests
    
    setSelectedTests(prev =>
      prev.includes(testId)
        ? prev.filter(id => id !== testId)
        : [...prev, testId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMaterial || selectedTests.length === 0) return;

    setLoading(true);
    try {
      const response = await fetch('/api/qc-setup/material-assignments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          material_type: materialType,
          material_name: selectedMaterial.material_name,
          material_code: selectedMaterial.material_code,
          job_id: selectedMaterial.job_id,
          test_config_ids: selectedTests
        }),
      });

      if (response.ok) {
        onSubmit();
      }
    } catch (error) {
      console.error('Error creating material assignment:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <span className="text-lg font-semibold text-gray-900">Assign Tests to Material</span>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Material Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Material *</label>
            <select
              required
              value={selectedMaterial ? `${selectedMaterial.material_code}` : ''}
              onChange={(e) => {
                const material = availableMaterials.find(m => m.material_code === e.target.value);
                setSelectedMaterial(material || null);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Choose material from list</option>
              {availableMaterials.map(material => (
                <option key={material.material_code} value={material.material_code}>
                  {material.material_name} ({material.material_code}) {material.job_id ? `- ${material.job_id}` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Test Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Tests *</label>
            <div className="border border-gray-300 rounded-lg p-4 max-h-60 overflow-y-auto">
              {testConfigurations.length > 0 ? (
                testConfigurations.map(test => (
                  <div key={test.test_config_id} className="flex items-center space-x-3 py-2">
                    <input
                      type="checkbox"
                      id={test.test_config_id}
                      checked={selectedTests.includes(test.test_config_id)}
                      onChange={() => handleTestToggle(test.test_config_id, test.is_mandatory)}
                      disabled={test.is_mandatory}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor={test.test_config_id} className="flex-1 text-sm">
                      <div className="flex items-center justify-between">
                        <span className={test.is_mandatory ? 'font-medium' : ''}>
                          {test.test_name} ({test.test_code})
                        </span>
                        <div className="flex items-center space-x-2">
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                            {test.category}
                          </span>
                          {test.is_mandatory && (
                            <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                              Mandatory
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Method: {test.test_method} | Range: {test.expected_range || 'N/A'}
                      </div>
                    </label>
                  </div>
                ))
              ) : (
                <div className="text-center py-4 text-gray-500">
                  No test configurations available. Please add test configurations first.
                </div>
              )}
            </div>
            <div className="mt-2 text-sm text-gray-500">
              Selected: {selectedTests.length} tests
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
              disabled={loading || !selectedMaterial || selectedTests.length === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Assigning...' : 'Assign Tests'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// View Material Modal
const ViewMaterialModal: React.FC<{
  material: MaterialAssignment;
  onClose: () => void;
}> = ({ material, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Material Test Details</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>
        
        <div className="p-6">
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">Material Name</label>
              <div className="text-sm text-gray-900">{material.material_name}</div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Material Code</label>
              <div className="text-sm text-gray-900">{material.material_code}</div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Job ID</label>
              <div className="text-sm text-gray-900">{material.job_id || 'N/A'}</div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">QC Status</label>
              <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(material.qc_status)}`}>
                {material.qc_status}
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-medium text-gray-900 mb-3">Assigned Tests</h4>
            <div className="space-y-2">
              {material.tests.map((test, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <div className="text-sm font-medium text-gray-900">{test.test_name}</div>
                    <div className="text-xs text-gray-500">{test.test_code} • {test.category}</div>
                  </div>
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(test.status)}`}>
                    {test.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Edit Material Modal
const EditMaterialModal: React.FC<{
  material: MaterialAssignment;
  testConfigurations: TestConfiguration[];
  onClose: () => void;
  onSubmit: () => void;
}> = ({ material, testConfigurations, onClose, onSubmit }) => {
  const [selectedTests, setSelectedTests] = useState<string[]>(
    material.tests.map(t => t.test_config_id || '').filter(Boolean)
  );
  const [loading, setLoading] = useState(false);

  const handleTestToggle = (testId: string, isMandatory: boolean) => {
    if (isMandatory) return;
    
    setSelectedTests(prev =>
      prev.includes(testId)
        ? prev.filter(id => id !== testId)
        : [...prev, testId]
    );
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      // Get current test IDs
      const currentTestIds = material.tests.map(t => t.test_config_id).filter(Boolean);
      
      // Find tests to add and remove
      const testsToAdd = selectedTests.filter(id => !currentTestIds.includes(id));
      const testsToRemove = material.tests
        .filter(t => t.test_config_id && !selectedTests.includes(t.test_config_id))
        .map(t => t.assignment_id);

      // Add new tests
      if (testsToAdd.length > 0) {
        await fetch('/api/qc-setup/material-assignments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            material_type: material.material_type,
            material_name: material.material_name,
            material_code: material.material_code,
            job_id: material.job_id,
            test_config_ids: testsToAdd
          })
        });
      }

      // Remove deselected tests
      await Promise.all(
        testsToRemove.map(assignmentId =>
          fetch(`/api/qc-setup/material-assignments/${assignmentId}`, { method: 'DELETE' })
        )
      );

      onSubmit();
    } catch (error) {
      console.error('Error updating material assignments:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Edit Test Assignments</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>
        
        <div className="p-6">
          <div className="mb-6">
            <h4 className="text-sm font-medium text-gray-900 mb-2">Material: {material.material_name}</h4>
            <p className="text-sm text-gray-500">{material.material_code}</p>
          </div>

          <div>
            <h4 className="text-sm font-medium text-gray-900 mb-3">Select Tests</h4>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {testConfigurations.map(test => (
                <label
                  key={test.test_config_id}
                  className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedTests.includes(test.test_config_id)}
                    onChange={() => handleTestToggle(test.test_config_id, test.is_mandatory)}
                    disabled={test.is_mandatory}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-medium text-gray-900">{test.test_name}</span>
                      <span className="text-xs text-gray-500">({test.test_code})</span>
                      {test.is_mandatory && (
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                          Mandatory
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-500">{test.category} • {test.test_method}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="flex space-x-3 pt-6 justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Result Modal Component (Add / Edit / View) ---
const ResultModal: React.FC<{
  mode: 'add' | 'edit' | 'view';
  assignment: any;
  result: any | null;
  onClose: () => void;
  onSaved: () => void;
}> = ({ mode, assignment, result, onClose, onSaved }) => {
  const [measuredValue, setMeasuredValue] = useState<string>(result?.measured_value?.toString() ?? '');
  const [sampleValue, setSampleValue] = useState<string>(result?.sample_value ?? '');
  const [remarks, setRemarks] = useState<string>(result?.remarks ?? '');
  const [status, setStatus] = useState<string>(result?.status ?? 'PASS');
  const [testedBy, setTestedBy] = useState<string>(result?.tested_by ?? (localStorage.getItem('userName') || 'Guest User'));
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (mode === 'view') { onClose(); return; }
    
    if (!assignment?.assignment_id) {
      console.error('No assignment_id found in assignment:', assignment);
      alert('Error: Missing assignment ID. Please try again.');
      return;
    }
    
    setLoading(true);
    try {
      const payload: any = {
        measured_value: measuredValue !== '' ? parseFloat(measuredValue) || null : null,
        sample_value: sampleValue || null,
        remarks: remarks || null,
        status,
        tested_by: testedBy || null,
        test_date: new Date().toISOString(),
        test_config_id: assignment.test_config_id || null
      };
      
      let res;
      // Always use POST if result is missing (even in edit mode)
      if (mode === 'add' || !result || !result.result_id) {
        res = await fetch(`/api/qc-setup/material-assignments/${assignment.assignment_id}/results`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch(`/api/qc-setup/material-assignments/${assignment.assignment_id}/results/${result.result_id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      const responseData = await res.text();

      if (res.ok) {
        onSaved();
      } else {
        alert(`Failed to save result: ${responseData}`);
      }
    } catch (err) {
      console.error('Error in handleSave:', err);
      alert('Error saving result: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">{mode === 'add' ? 'Add Test Result' : mode === 'edit' ? 'Edit Test Result' : 'View Test Result'}</h3>
          <button onClick={onClose} className="text-gray-500" disabled={loading}>&times;</button>
        </div>

        <div className="space-y-3">
          <div className="text-sm text-gray-600">Material: <strong>{assignment.material_name}</strong></div>
          <div className="text-sm text-gray-600">Test: <strong>{assignment.test_name || assignment.test_code}</strong></div>
          
          {/* Show result ID and creation date for existing results */}
          {result && (
            <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded">
              Result ID: {result.result_id}<br/>
              Created: {new Date(result.created_at).toLocaleString()}
            </div>
          )}

          <label className="block text-sm">Measured Value</label>
          <input
            value={measuredValue}
            onChange={(e) => setMeasuredValue(e.target.value)}
            disabled={mode === 'view' || loading}
            className="w-full p-2 border rounded"
            placeholder="Enter measured value"
          />

          <label className="block text-sm">Sample Value</label>
          <input
            value={sampleValue}
            onChange={(e) => setSampleValue(e.target.value)}
            disabled={mode === 'view' || loading}
            className="w-full p-2 border rounded"
            placeholder="Enter sample value"
          />

          <label className="block text-sm">Remarks</label>
          <textarea
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            disabled={mode === 'view' || loading}
            className="w-full p-2 border rounded"
            rows={3}
            placeholder="Enter remarks"
          />

          <label className="block text-sm">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            disabled={mode === 'view' || loading}
            className="w-full p-2 border rounded"
          >
            <option value="PASS">PASS</option>
            <option value="FAIL">FAIL</option>
            <option value="DRAFT">DRAFT</option>
          </select>

          <label className="block text-sm">Tested By</label>
          <input
            value={testedBy}
            onChange={(e) => setTestedBy(e.target.value)}
            disabled={mode === 'view' || loading}
            className="w-full p-2 border rounded"
            placeholder="Enter tester name"
          />
        </div>

        <div className="mt-4 flex justify-end gap-3">
          <button onClick={onClose} className="px-3 py-1 border rounded" disabled={loading}>Close</button>
          {mode !== 'view' && (
            <button
              onClick={handleSave}
              disabled={loading}
              className="px-3 py-1 bg-blue-600 text-white rounded flex items-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/></svg>
                  <span>Saving...</span>
                </>
              ) : (
                <span>{mode === 'add' ? 'Save Result' : 'Update Result'}</span>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// Test Configuration Change Request Modal Component
const TestConfigChangeRequestModal: React.FC<{
  testConfig: TestConfiguration;
  onClose: () => void;
  onSubmit: () => void;
}> = ({ testConfig, onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    test_name: testConfig.test_name,
    test_code: testConfig.test_code,
    category: testConfig.category,
    test_method: testConfig.test_method,
    expected_range: testConfig.expected_range || '',
    units: testConfig.units || '',
    acceptance_criteria: testConfig.acceptance_criteria || '',
    is_mandatory: testConfig.is_mandatory,
    priority: testConfig.priority
  });
  const [justification, setJustification] = useState('');
  const [requestPriority, setRequestPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');
  const [loading, setLoading] = useState(false);

  const categories = ['Chemical', 'Physical', 'Microbiological', 'Stability'];
  const testMethods = ['HPLC', 'USP <621>', 'pH meter', 'UV Spectroscopy', 'GC', 'FTIR', 'USP <711>', 'Karl Fischer Titration', 'USP <61>', 'USP <905>', 'USP <1216>', 'ICH Guidelines', 'ASTM D3985', 'USP <661>', 'USP <1174>', 'USP <71>', 'USP <85>'];
  const priorities = ['HIGH', 'MEDIUM', 'LOW'];
  const requestPriorities: ('LOW' | 'MEDIUM' | 'HIGH' | 'URGENT')[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

  // Track which fields have been modified
  const [modifiedFields, setModifiedFields] = useState<Set<string>>(new Set());

  const handleFieldChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    const newModifiedFields = new Set(modifiedFields);
    
    // Check if value is different from original
    if (value !== testConfig[field as keyof TestConfiguration]) {
      newModifiedFields.add(field);
    } else {
      newModifiedFields.delete(field);
    }
    
    setModifiedFields(newModifiedFields);
  };

  const getChangedFields = () => {
    const changes: any = {};
    modifiedFields.forEach(field => {
      changes[field] = formData[field as keyof typeof formData];
    });
    return changes;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (modifiedFields.size === 0) {
      toast.error('No changes detected. Please modify at least one field.');
      return;
    }

    if (!justification.trim()) {
      toast.error('Justification is required for change requests.');
      return;
    }

    setLoading(true);
    try {
      const changedFields = getChangedFields();
      
      await changeRequestService.requestTestConfigurationUpdate(testConfig.test_config_id, {
        requested_changes: changedFields,
        justification: justification.trim(),
        priority: requestPriority
      });

      toast.success('Test configuration change request submitted successfully!');
      onSubmit();
    } catch (error: any) {
      console.error('Error submitting change request:', error);
      toast.error(error.response?.data?.message || 'Failed to submit change request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Request Test Configuration Changes</h3>
            <p className="text-sm text-gray-600">Current: {testConfig.test_name} ({testConfig.test_code})</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl" disabled={loading}>&times;</button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <h4 className="font-medium text-blue-900 mb-2">Change Request Information</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Justification *</label>
                <textarea
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                  rows={3}
                  placeholder="Explain why these changes are needed..."
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Request Priority</label>
                <select
                  value={requestPriority}
                  onChange={(e) => setRequestPriority(e.target.value as any)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                >
                  {requestPriorities.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-medium text-gray-900">Test Configuration Details</h4>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Test Name *
                  {modifiedFields.has('test_name') && <span className="text-blue-600 ml-1">(Modified)</span>}
                </label>
                <input
                  type="text"
                  value={formData.test_name}
                  onChange={(e) => handleFieldChange('test_name', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Assay by HPLC"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Test Code *
                  {modifiedFields.has('test_code') && <span className="text-blue-600 ml-1">(Modified)</span>}
                </label>
                <input
                  type="text"
                  value={formData.test_code}
                  onChange={(e) => handleFieldChange('test_code', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., MoA-HPLC-001"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category *
                  {modifiedFields.has('category') && <span className="text-blue-600 ml-1">(Modified)</span>}
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => handleFieldChange('category', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Test Method *
                  {modifiedFields.has('test_method') && <span className="text-blue-600 ml-1">(Modified)</span>}
                </label>
                <select
                  value={formData.test_method}
                  onChange={(e) => handleFieldChange('test_method', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {testMethods.map(method => (
                    <option key={method} value={method}>{method}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Expected Range
                  {modifiedFields.has('expected_range') && <span className="text-blue-600 ml-1">(Modified)</span>}
                </label>
                <input
                  type="text"
                  value={formData.expected_range}
                  onChange={(e) => handleFieldChange('expected_range', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., 95.0 - 105.0"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Units
                  {modifiedFields.has('units') && <span className="text-blue-600 ml-1">(Modified)</span>}
                </label>
                <input
                  type="text"
                  value={formData.units}
                  onChange={(e) => handleFieldChange('units', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., %, mg/mL, CFU/g"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Acceptance Criteria
                {modifiedFields.has('acceptance_criteria') && <span className="text-blue-600 ml-1">(Modified)</span>}
              </label>
              <textarea
                value={formData.acceptance_criteria}
                onChange={(e) => handleFieldChange('acceptance_criteria', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Define the criteria for test acceptance"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Priority
                  {modifiedFields.has('priority') && <span className="text-blue-600 ml-1">(Modified)</span>}
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => handleFieldChange('priority', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {priorities.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center pt-6">
                <input
                  type="checkbox"
                  id="mandatory-change"
                  checked={formData.is_mandatory}
                  onChange={(e) => handleFieldChange('is_mandatory', e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="mandatory-change" className="ml-2 block text-sm text-gray-900">
                  Mandatory Test {modifiedFields.has('is_mandatory') && <span className="text-blue-600">(Modified)</span>}
                </label>
              </div>
            </div>
          </div>

          {modifiedFields.size > 0 && (
            <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
              <h5 className="font-medium text-amber-900 mb-2">Summary of Changes ({modifiedFields.size})</h5>
              <div className="text-sm text-amber-800 space-y-1">
                {Array.from(modifiedFields).map(field => (
                  <div key={field} className="flex justify-between">
                    <span className="capitalize">{field.replace('_', ' ')}:</span>
                    <span className="font-medium">
                      {String(testConfig[field as keyof TestConfiguration])} → {String(formData[field as keyof typeof formData])}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          <div className="flex space-x-3 pt-4 justify-end border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || modifiedFields.size === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center space-x-2"
            >
              {loading && (
                <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
              )}
              <span>{loading ? 'Submitting...' : `Submit Change Request (${modifiedFields.size} changes)`}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default QCSetupInstructions;
       