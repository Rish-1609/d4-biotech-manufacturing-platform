import React, { useState } from 'react';
import { X, Download, FileText, CheckCircle, Calendar, User, Building } from 'lucide-react';

interface COAData {
  coa_number: string;
  material_information: {
    material_name: string;
    material_code: string;
    batch_number: string;
    material_type: string;
    category: string;
    supplier: string;
    description: string;
  };
  test_results: Array<{
    test_name: string;
    test_method: string;
    acceptance_criteria: string;
    result: string;
    measured_value: number;
    status: string;
    tested_by: string;
    test_date: string;
  }>;
  quality_assessment: {
    overall_status: string;
    quality_score: number;
    approved_by: string;
    approval_date: string;
    remarks: string;
  };
  generated_on: string;
  generated_by: string;
  total_tests_performed: number;
  tests_passed: number;
  compliance_statement: string;
}

interface COAModalProps {
  material: any;
  coaData: COAData;
  onClose: () => void;
}

const CertificateOfAnalysisModal: React.FC<COAModalProps> = ({
  material,
  coaData,
  onClose
}) => {
  const [loading, setLoading] = useState(false);

  const downloadPDF = async () => {
    setLoading(true);
    try {
      // Create HTML content for PDF generation
      const htmlContent = generateCOAHTML(coaData);
      
      // Use browser's print to PDF functionality
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
      }
    } catch (error) {
      console.error('Error generating PDF:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateCOAHTML = (coa: COAData) => {
    const currentDate = new Date(coa.generated_on).toLocaleDateString();
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Certificate of Analysis - ${coa.coa_number}</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            margin: 20px; 
            color: #333; 
            background: white;
          }
          .header { 
            text-align: center; 
            border-bottom: 3px solid #2563eb; 
            padding-bottom: 20px; 
            margin-bottom: 30px; 
          }
          .company-info { 
            text-align: center; 
            margin-bottom: 20px; 
          }
          .coa-title { 
            font-size: 24px; 
            font-weight: bold; 
            color: #2563eb; 
            margin: 10px 0; 
          }
          .coa-number { 
            font-size: 16px; 
            color: #666; 
            margin-bottom: 10px; 
          }
          .section { 
            margin: 20px 0; 
            border: 1px solid #ddd; 
            border-radius: 5px; 
          }
          .section-header { 
            background: #f8fafc; 
            padding: 10px 15px; 
            font-weight: bold; 
            border-bottom: 1px solid #ddd; 
          }
          .section-content { 
            padding: 15px; 
          }
          .info-grid { 
            display: grid; 
            grid-template-columns: 200px 1fr; 
            gap: 10px; 
            margin: 10px 0; 
          }
          .info-label { 
            font-weight: bold; 
            color: #666; 
          }
          .info-value { 
            color: #333; 
          }
          .test-table { 
            width: 100%; 
            border-collapse: collapse; 
            margin: 10px 0; 
          }
          .test-table th, .test-table td { 
            border: 1px solid #ddd; 
            padding: 8px; 
            text-align: left; 
          }
          .test-table th { 
            background: #f8fafc; 
            font-weight: bold; 
          }
          .status-pass { 
            color: #16a34a; 
            font-weight: bold; 
          }
          .approval-section { 
            background: #f0f9ff; 
            border: 1px solid #0ea5e9; 
            border-radius: 5px; 
            padding: 15px; 
            margin: 20px 0; 
          }
          .signature-line { 
            margin-top: 40px; 
            padding-top: 10px; 
            border-top: 1px solid #333; 
            width: 300px; 
            text-align: center; 
          }
          .footer { 
            margin-top: 40px; 
            text-align: center; 
            font-size: 12px; 
            color: #666; 
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="company-info">
            <h1>D4 Manufacturing</h1>
            <p>Quality Control Department</p>
          </div>
          <div class="coa-title">CERTIFICATE OF ANALYSIS</div>
          <div class="coa-number">COA Number: ${coa.coa_number}</div>
          <div>Generated on: ${currentDate}</div>
        </div>

        <div class="section">
          <div class="section-header">Material Information</div>
          <div class="section-content">
            <div class="info-grid">
              <div class="info-label">Material Name:</div>
              <div class="info-value">${coa.material_information.material_name}</div>
              <div class="info-label">Material Code:</div>
              <div class="info-value">${coa.material_information.material_code}</div>
              <div class="info-label">Batch Number:</div>
              <div class="info-value">${coa.material_information.batch_number}</div>
              <div class="info-label">Material Type:</div>
              <div class="info-value">${coa.material_information.material_type}</div>
              <div class="info-label">Category:</div>
              <div class="info-value">${coa.material_information.category}</div>
              <div class="info-label">Supplier:</div>
              <div class="info-value">${coa.material_information.supplier}</div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-header">Test Results</div>
          <div class="section-content">
            <table class="test-table">
              <thead>
                <tr>
                  <th>Test Name</th>
                  <th>Method</th>
                  <th>Acceptance Criteria</th>
                  <th>Result</th>
                  <th>Status</th>
                  <th>Tested By</th>
                </tr>
              </thead>
              <tbody>
                ${coa.test_results.map(test => `
                  <tr>
                    <td>${test.test_name}</td>
                    <td>${test.test_method}</td>
                    <td>${test.acceptance_criteria}</td>
                    <td>${test.result}</td>
                    <td class="status-pass">${test.status}</td>
                    <td>${test.tested_by}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="approval-section">
          <h3>Quality Assessment</h3>
          <div class="info-grid">
            <div class="info-label">Overall Status:</div>
            <div class="info-value status-pass">${coa.quality_assessment.overall_status}</div>
            <div class="info-label">Tests Passed:</div>
            <div class="info-value">${coa.tests_passed} / ${coa.total_tests_performed}</div>
            <div class="info-label">Approved By:</div>
            <div class="info-value">${coa.quality_assessment.approved_by}</div>
            <div class="info-label">Approval Date:</div>
            <div class="info-value">${new Date(coa.quality_assessment.approval_date).toLocaleDateString()}</div>
          </div>
          <p><strong>Compliance Statement:</strong> ${coa.compliance_statement}</p>
        </div>

        <div class="signature-line">
          <div>Quality Control Manager</div>
        </div>

        <div class="footer">
          <p>This certificate is generated electronically and is valid without signature.</p>
          <p>D4 Manufacturing - Quality Control Department</p>
        </div>
      </body>
      </html>
    `;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b">
          <div className="flex items-center">
            <FileText className="h-6 w-6 text-blue-600 mr-2" />
            <div>
              <h3 className="text-xl font-bold text-gray-900">Certificate of Analysis</h3>
              <p className="text-sm text-gray-600">COA Number: {coaData.coa_number}</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Material Information */}
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
              <Building className="h-5 w-5 mr-2" />
              Material Information
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="font-medium text-gray-600">Material Name:</span>
                <p className="text-gray-900">{coaData.material_information.material_name}</p>
              </div>
              <div>
                <span className="font-medium text-gray-600">Material Code:</span>
                <p className="text-gray-900">{coaData.material_information.material_code}</p>
              </div>
              <div>
                <span className="font-medium text-gray-600">Batch Number:</span>
                <p className="text-gray-900">{coaData.material_information.batch_number}</p>
              </div>
              <div>
                <span className="font-medium text-gray-600">Supplier:</span>
                <p className="text-gray-900">{coaData.material_information.supplier}</p>
              </div>
            </div>
          </div>

          {/* Test Results */}
          <div className="mb-6">
            <h4 className="font-semibold text-gray-900 mb-3">Test Results</h4>
            <div className="overflow-x-auto">
              <table className="min-w-full border border-gray-300">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="border border-gray-300 px-4 py-2 text-left">Test Name</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">Method</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">Criteria</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">Result</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {coaData.test_results.map((test, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="border border-gray-300 px-4 py-2">{test.test_name}</td>
                      <td className="border border-gray-300 px-4 py-2">{test.test_method}</td>
                      <td className="border border-gray-300 px-4 py-2">{test.acceptance_criteria}</td>
                      <td className="border border-gray-300 px-4 py-2">{test.result}</td>
                      <td className="border border-gray-300 px-4 py-2">
                        <span className="flex items-center text-green-600 font-medium">
                          <CheckCircle className="h-4 w-4 mr-1" />
                          {test.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quality Assessment */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
            <h4 className="font-semibold text-green-900 mb-3 flex items-center">
              <CheckCircle className="h-5 w-5 mr-2" />
              Quality Assessment
            </h4>
            <div className="grid grid-cols-2 gap-4 mb-3">
              <div>
                <span className="font-medium text-green-700">Overall Status:</span>
                <p className="text-green-900 font-bold">{coaData.quality_assessment.overall_status}</p>
              </div>
              <div>
                <span className="font-medium text-green-700">Tests Passed:</span>
                <p className="text-green-900">{coaData.tests_passed} / {coaData.total_tests_performed}</p>
              </div>
              <div className="flex items-center">
                <User className="h-4 w-4 mr-1 text-green-600" />
                <span className="font-medium text-green-700">Approved By:</span>
                <p className="text-green-900 ml-2">{coaData.quality_assessment.approved_by}</p>
              </div>
              <div className="flex items-center">
                <Calendar className="h-4 w-4 mr-1 text-green-600" />
                <span className="font-medium text-green-700">Date:</span>
                <p className="text-green-900 ml-2">
                  {new Date(coaData.quality_assessment.approval_date).toLocaleDateString()}
                </p>
              </div>
            </div>
            <div className="border-t border-green-200 pt-3">
              <p className="text-green-900 font-medium">Compliance Statement:</p>
              <p className="text-green-800">{coaData.compliance_statement}</p>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center text-sm text-gray-600 mb-4">
            <p>Generated on: {new Date(coaData.generated_on).toLocaleString()}</p>
            <p>Generated by: {coaData.generated_by}</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-3 p-6 border-t bg-gray-50">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Close
          </button>
          <button
            onClick={downloadPDF}
            disabled={loading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center disabled:opacity-50"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
            ) : (
              <Download className="h-4 w-4 mr-2" />
            )}
            {loading ? 'Generating...' : 'Download PDF'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CertificateOfAnalysisModal;