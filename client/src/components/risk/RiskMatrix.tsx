import React, { useState, useEffect } from 'react';

interface Risk {
  risk_id: string;
  risk_number: string;
  title: string;
  probability: number;
  impact: number;
  risk_level: string;
}

const RiskMatrix: React.FC = () => {
  const [risks, setRisks] = useState<Risk[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRisks();
  }, []);

  const fetchRisks = async () => {
    try {
      const response = await fetch('/api/risk/risks');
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

  const getRisksForCell = (probability: number, impact: number) => {
    return risks.filter(risk => risk.probability === probability && risk.impact === impact);
  };

  const getCellColor = (probability: number, impact: number) => {
    const score = probability * impact;
    if (score <= 4) return 'bg-green-100 hover:bg-green-200';
    if (score <= 8) return 'bg-yellow-100 hover:bg-yellow-200';
    if (score <= 14) return 'bg-orange-100 hover:bg-orange-200';
    return 'bg-red-100 hover:bg-red-200';
  };

  const getCellTextColor = (probability: number, impact: number) => {
    const score = probability * impact;
    if (score <= 4) return 'text-green-800';
    if (score <= 8) return 'text-yellow-800';
    if (score <= 14) return 'text-orange-800';
    return 'text-red-800';
  };

  const impactLabels = ['', 'Negligible (1)', 'Minor (2)', 'Moderate (3)', 'Major (4)', 'Catastrophic (5)'];
  const probabilityLabels = ['', 'Very Low (1)', 'Low (2)', 'Medium (3)', 'High (4)', 'Very High (5)'];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Risk Probability vs Impact Matrix</h3>
            <p className="text-sm text-gray-600">Visual representation of risk distribution based on probability and impact assessment</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-green-100 border border-green-200 rounded"></div>
              <span className="text-sm text-gray-600">Low (1-4)</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-yellow-100 border border-yellow-200 rounded"></div>
              <span className="text-sm text-gray-600">Medium (5-8)</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-orange-100 border border-orange-200 rounded"></div>
              <span className="text-sm text-gray-600">High (9-14)</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-red-100 border border-red-200 rounded"></div>
              <span className="text-sm text-gray-600">Critical (15-25)</span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="w-32"></th>
                {impactLabels.slice(1).map((label, index) => (
                  <th key={index} className="border border-gray-300 p-2 text-center text-sm font-medium text-gray-700 bg-gray-50">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[5, 4, 3, 2, 1].map(probability => (
                <tr key={probability}>
                  <td className="border border-gray-300 p-2 text-center text-sm font-medium text-gray-700 bg-gray-50 writing-mode-vertical">
                    {probabilityLabels[probability]}
                  </td>
                  {[1, 2, 3, 4, 5].map(impact => {
                    const cellRisks = getRisksForCell(probability, impact);
                    const score = probability * impact;
                    return (
                      <td
                        key={impact}
                        className={`border border-gray-300 p-2 h-20 w-32 relative transition-colors ${getCellColor(probability, impact)}`}
                      >
                        <div className="h-full flex flex-col justify-between">
                          <div className={`text-xs font-bold ${getCellTextColor(probability, impact)}`}>
                            {score}
                          </div>
                          {cellRisks.length > 0 && (
                            <div className="text-xs space-y-1">
                              {cellRisks.slice(0, 2).map(risk => (
                                <div
                                  key={risk.risk_id}
                                  className="bg-white bg-opacity-80 rounded px-1 py-0.5 text-gray-800 truncate"
                                  title={`${risk.risk_number}: ${risk.title}`}
                                >
                                  {risk.risk_number}
                                </div>
                              ))}
                              {cellRisks.length > 2 && (
                                <div className="bg-white bg-opacity-80 rounded px-1 py-0.5 text-gray-600 text-center">
                                  +{cellRisks.length - 2} more
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Y-axis label */}
        <div className="flex justify-center mt-4">
          <span className="text-sm font-medium text-gray-700">Impact →</span>
        </div>
        
        {/* X-axis label (rotated) */}
        <div className="absolute left-4 top-1/2 transform -translate-y-1/2 -rotate-90">
          <span className="text-sm font-medium text-gray-700">← Probability</span>
        </div>
      </div>

      {/* Risk Distribution Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-green-700">
            {risks.filter(r => r.risk_level === 'Low').length}
          </div>
          <div className="text-sm text-green-700 font-medium">Low Risk</div>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-yellow-700">
            {risks.filter(r => r.risk_level === 'Medium').length}
          </div>
          <div className="text-sm text-yellow-700 font-medium">Medium Risk</div>
        </div>
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-orange-700">
            {risks.filter(r => r.risk_level === 'High').length}
          </div>
          <div className="text-sm text-orange-700 font-medium">High Risk</div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-red-700">
            {risks.filter(r => r.risk_level === 'Critical').length}
          </div>
          <div className="text-sm text-red-700 font-medium">Critical Risk</div>
        </div>
      </div>
    </div>
  );
};

export default RiskMatrix;
