import React, { useState, useEffect } from 'react';
import { X, TestTube, CheckCircle, XCircle, Clock, FileText } from 'lucide-react';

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
}

interface QCMaterial {
  qc_material_id: string;
  material_name: string;
  material_code: string;
  material_type: string;
  category?: string;
  batch_number?: string;
  job_id?: string;
  quality_status: string;
  description?: string;
  qc_tests?: any[];
}

interface QCTestResult {
  test_config_id: string;
  test_name: string;
  test_method: string;
  acceptance_criteria: string;
  measured_value: string;
  result_status: 'PASS' | 'FAIL' | 'PENDING';
  tested_by: string;
  remarks?: string;
}

interface EnhancedQCTestModalProps {
  material: QCMaterial;
  onClose: () => void;
  onSubmit: (results: QCTestResult[]) => void;
}

const EnhancedQCTestModal: React.FC<EnhancedQCTestModalProps> = ({
  material,
  onClose,
  onSubmit
}) => {
  const [availableTests, setAvailableTests] = useState<TestConfiguration[]>([]);
  const [testResults, setTestResults] = useState<QCTestResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState<'selection' | 'testing' | 'review'>('selection');

  useEffect(() => {
    fetchAvailableTests();
  }, [material]);

  const fetchAvailableTests = async () => {
    try {
      const response = await fetch('/api/qc-setup/test-configurations');
      const data = await response.json();
      
      console.log('Fetched test configurations:', data);
      console.log('Material type:', material.material_type);
      
      if (data.success) {
        // Filter tests based on material type and category
        const relevantTests = data.data.filter((test: any) => {
          if (material.material_type === 'RAW_MATERIAL') {
            return ['Chemical', 'Physical', 'Microbiological'].includes(test.category);
          } else if (material.material_type === 'FINAL_PRODUCT') {
            return ['Physical', 'Chemical', 'Microbiological', 'Stability'].includes(test.category);
          } else if (material.material_type === 'PACKAGING_MATERIAL') {
            return ['Physical', 'Chemical'].includes(test.category);
          } else if (material.material_type === 'IN_PROCESS') {
            return ['Chemical', 'Physical'].includes(test.category);
          } else if (material.material_type === 'ARTWORK') {
            return ['Physical'].includes(test.category);
          }
          return true;
        });
        
        console.log('Relevant tests after filtering:', relevantTests);
        setAvailableTests(relevantTests);
        
        // Initialize test results for mandatory tests
        const mandatoryResults = relevantTests
          .filter((test: any) => test.is_mandatory)
          .map((test: any) => ({
            test_config_id: test.test_config_id,
            test_name: test.test_name,
            test_method: test.test_method,
            acceptance_criteria: test.acceptance_criteria || test.expected_range || 'As per method',
            measured_value: '',
            result_status: 'PENDING' as const,
            tested_by: '',
            remarks: ''
          }));
        
        setTestResults(mandatoryResults);
      }
    } catch (error) {
      console.error('Error fetching test configurations:', error);
    }
  };

  const addOptionalTest = (testConfig: TestConfiguration) => {
    const newResult: QCTestResult = {
      test_config_id: testConfig.test_config_id,
      test_name: testConfig.test_name,
      test_method: testConfig.test_method,
      acceptance_criteria: testConfig.acceptance_criteria || testConfig.expected_range || 'As per method',
      measured_value: '',
      result_status: 'PENDING',
      tested_by: '',
      remarks: ''
    };
    
    setTestResults([...testResults, newResult]);
  };

  const updateTestResult = (index: number, field: keyof QCTestResult, value: any) => {
    const updated = [...testResults];
    updated[index] = { ...updated[index], [field]: value };
    
    // Auto-determine pass/fail based on measured value and acceptance criteria
    if (field === 'measured_value' && value) {
      const criteria = updated[index].acceptance_criteria;
      const measured = parseFloat(value);
      
      if (!isNaN(measured) && criteria) {
        // Simple range checking (e.g., "98.0-102.0%", ">85%", "6.0-8.0")
        if (criteria.includes('-')) {
          const [min, max] = criteria.replace(/[%°C]/g, '').split('-').map(v => parseFloat(v.trim()));
          updated[index].result_status = (measured >= min && measured <= max) ? 'PASS' : 'FAIL';
        } else if (criteria.startsWith('>')) {
          const threshold = parseFloat(criteria.replace(/[>%°C]/g, ''));
          updated[index].result_status = measured > threshold ? 'PASS' : 'FAIL';
        } else if (criteria.startsWith('<')) {
          const threshold = parseFloat(criteria.replace(/[<%°C]/g, ''));
          updated[index].result_status = measured < threshold ? 'PASS' : 'FAIL';
        }
      }
    }
    
    setTestResults(updated);
  };

  const removeTest = (index: number) => {
    setTestResults(testResults.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await onSubmit(testResults);
      onClose();
    } catch (error) {
      console.error('Error submitting test results:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PASS': return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'FAIL': return <XCircle className="h-5 w-5 text-red-500" />;
      default: return <Clock className="h-5 w-5 text-yellow-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PASS': return 'bg-green-50 border-green-200';
      case 'FAIL': return 'bg-red-50 border-red-200';
      default: return 'bg-yellow-50 border-yellow-200';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-6xl p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-xl font-bold text-gray-900 flex items-center">
              <TestTube className="h-6 w-6 mr-2 text-blue-600" />
              Quality Control Testing
            </h3>
            <div className="text-sm text-gray-600 mt-1">
              <span className="font-medium">{material.material_name}</span> 
              <span className="mx-2">•</span>
              <span>{material.material_code}</span>
              {material.batch_number && (
                <>
                  <span className="mx-2">•</span>
                  <span>Batch: {material.batch_number}</span>
                </>
              )}
              {material.job_id && (
                <>
                  <span className="mx-2">•</span>
                  <span>Job ID: {material.job_id}</span>
                </>
              )}
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Step Navigation */}
        <div className="flex items-center mb-6">
          <div className="flex items-center space-x-4">
            <div className={`flex items-center ${currentStep === 'selection' ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                currentStep === 'selection' ? 'bg-blue-600 text-white' : 'bg-gray-200'
              }`}>1</div>
              <span className="ml-2">Test Selection</span>
            </div>
            <div className="w-8 h-px bg-gray-300"></div>
            <div className={`flex items-center ${currentStep === 'testing' ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                currentStep === 'testing' ? 'bg-blue-600 text-white' : 'bg-gray-200'
              }`}>2</div>
              <span className="ml-2">Record Results</span>
            </div>
            <div className="w-8 h-px bg-gray-300"></div>
            <div className={`flex items-center ${currentStep === 'review' ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                currentStep === 'review' ? 'bg-blue-600 text-white' : 'bg-gray-200'
              }`}>3</div>
              <span className="ml-2">Review & Submit</span>
            </div>
          </div>
        </div>

        {/* Content based on current step */}
        {currentStep === 'selection' && (
          <div>
            <h4 className="text-lg font-semibold mb-4">Select Tests from Method of Analysis</h4>
            <p className="text-sm text-gray-600 mb-4">
              Mandatory tests are automatically included. You can add optional tests as needed.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Mandatory Tests */}
              <div>
                <h5 className="font-medium text-green-700 mb-3">Mandatory Tests ({testResults.length})</h5>
                <div className="space-y-2">
                  {testResults.map((result, index) => (
                    <div key={index} className="p-3 bg-green-50 border border-green-200 rounded-lg">
                      <div className="font-medium text-sm">{result.test_name}</div>
                      <div className="text-xs text-gray-600">{result.test_method}</div>
                      <div className="text-xs text-gray-500">Criteria: {result.acceptance_criteria}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Optional Tests */}
              <div>
                <h5 className="font-medium text-blue-700 mb-3">Available Optional Tests</h5>
                <div className="space-y-2">
                  {availableTests
                    .filter(test => !test.is_mandatory && !testResults.some(r => r.test_config_id === test.test_config_id))
                    .map(test => (
                      <div key={test.test_config_id} className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="font-medium text-sm">{test.test_name}</div>
                            <div className="text-xs text-gray-600">{test.test_method}</div>
                            <div className="text-xs text-gray-500">
                              Priority: {test.priority} | Category: {test.category}
                            </div>
                          </div>
                          <button
                            onClick={() => addOptionalTest(test)}
                            className="ml-2 px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button
                onClick={() => setCurrentStep('testing')}
                disabled={testResults.length === 0}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                Proceed to Testing
              </button>
            </div>
          </div>
        )}

        {currentStep === 'testing' && (
          <div>
            <h4 className="text-lg font-semibold mb-4">Record Test Results</h4>
            <p className="text-sm text-gray-600 mb-4">
              Enter measured values for each test. Pass/fail status will be automatically determined based on acceptance criteria.
            </p>

            <div className="space-y-4">
              {testResults.map((result, index) => (
                <div key={index} className={`p-4 border rounded-lg ${getStatusColor(result.result_status)}`}>
                  <div className="grid grid-cols-12 gap-4 items-center">
                    <div className="col-span-3">
                      <div className="font-medium text-sm">{result.test_name}</div>
                      <div className="text-xs text-gray-600">{result.test_method}</div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-xs text-gray-500 mb-1">Acceptance Criteria</div>
                      <div className="text-sm font-mono">{result.acceptance_criteria}</div>
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs text-gray-500 mb-1">Measured Value</label>
                      <input
                        type="text"
                        value={result.measured_value}
                        onChange={(e) => updateTestResult(index, 'measured_value', e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded text-sm"
                        placeholder="Enter value"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs text-gray-500 mb-1">Tested By</label>
                      <input
                        type="text"
                        value={result.tested_by}
                        onChange={(e) => updateTestResult(index, 'tested_by', e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded text-sm"
                        placeholder="Analyst name"
                      />
                    </div>
                    <div className="col-span-2">
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(result.result_status)}
                        <span className="text-sm font-medium capitalize">{result.result_status}</span>
                      </div>
                    </div>
                    <div className="col-span-1">
                      <button
                        onClick={() => removeTest(index)}
                        className="text-red-500 hover:text-red-700 text-sm"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <div className="mt-3">
                    <label className="block text-xs text-gray-500 mb-1">Remarks (Optional)</label>
                    <textarea
                      value={result.remarks}
                      onChange={(e) => updateTestResult(index, 'remarks', e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded text-sm"
                      rows={2}
                      placeholder="Additional observations or notes..."
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between mt-6">
              <button
                onClick={() => setCurrentStep('selection')}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Back to Selection
              </button>
              <button
                onClick={() => setCurrentStep('review')}
                disabled={testResults.some(r => !r.measured_value || !r.tested_by)}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                Review Results
              </button>
            </div>
          </div>
        )}

        {currentStep === 'review' && (
          <div>
            <h4 className="text-lg font-semibold mb-4">Review Test Results</h4>
            
            <div className="bg-gray-50 p-4 rounded-lg mb-4">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-green-600">
                    {testResults.filter(r => r.result_status === 'PASS').length}
                  </div>
                  <div className="text-sm text-gray-600">Passed</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-red-600">
                    {testResults.filter(r => r.result_status === 'FAIL').length}
                  </div>
                  <div className="text-sm text-gray-600">Failed</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-yellow-600">
                    {testResults.filter(r => r.result_status === 'PENDING').length}
                  </div>
                  <div className="text-sm text-gray-600">Pending</div>
                </div>
              </div>
            </div>

            <div className="space-y-3 mb-6">
              {testResults.map((result, index) => (
                <div key={index} className={`p-3 border rounded-lg ${getStatusColor(result.result_status)}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-medium">{result.test_name}</div>
                      <div className="text-sm text-gray-600">
                        Measured: {result.measured_value} | Criteria: {result.acceptance_criteria}
                      </div>
                      <div className="text-sm text-gray-500">Tested by: {result.tested_by}</div>
                      {result.remarks && (
                        <div className="text-sm text-gray-500 mt-1">Remarks: {result.remarks}</div>
                      )}
                    </div>
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(result.result_status)}
                      <span className="font-medium capitalize">{result.result_status}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between">
              <button
                onClick={() => setCurrentStep('testing')}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Back to Testing
              </button>
              <div className="flex space-x-3">
                <button
                  onClick={onClose}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={loading || testResults.some(r => r.result_status === 'PENDING')}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <FileText className="h-4 w-4 mr-2" />
                      Submit Results
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EnhancedQCTestModal;