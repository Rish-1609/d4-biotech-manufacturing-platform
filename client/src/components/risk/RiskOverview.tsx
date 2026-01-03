import React, { useState, useEffect } from 'react';
import { AlertTriangle, Shield, TrendingUp, Calendar, ArrowUp, ArrowDown } from 'lucide-react';

interface RiskOverviewData {
  totalRisks: number;
  risksByLevel: {
    Critical: number;
    High: number;
    Medium: number;
    Low: number;
  };
  risksByCategory: Record<string, number>;
  risksByStatus: Record<string, number>;
  recentRisks: Array<{
    risk_id: string;
    risk_number: string;
    title: string;
    risk_level: string;
    category: string;
    created_at: string;
  }>;
  overdueControls: number;
  activeMitigations: number;
}

const RiskOverview: React.FC = () => {
  const [overview, setOverview] = useState<RiskOverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOverview();
  }, []);

  const fetchOverview = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/risk/overview');
      const data = await response.json();
      if (data.success) {
        setOverview(data.data);
      }
    } catch (error) {
      console.error('Error fetching overview:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!overview) {
    return <div className="text-center py-12 text-gray-500">Failed to load overview data</div>;
  }

  const getRiskLevelColor = (level: string) => {
    switch (level) {
      case 'Critical': return 'bg-red-50 border-red-200 text-red-800';
      case 'High': return 'bg-orange-50 border-orange-200 text-orange-800';
      case 'Medium': return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      case 'Low': return 'bg-green-50 border-green-200 text-green-800';
      default: return 'bg-gray-50 border-gray-200 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <div className="flex items-center">
            <AlertTriangle className="h-8 w-8 text-red-600" />
            <div className="ml-4">
              <div className="text-2xl font-bold text-red-700">
                {overview.risksByLevel.Critical + overview.risksByLevel.High}
              </div>
              <div className="text-sm text-red-700 font-medium">Critical & High</div>
              <div className="text-xs text-red-600">Require priority attention</div>
            </div>
          </div>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-lg p-6">
          <div className="flex items-center">
            <Shield className="h-8 w-8 text-green-600" />
            <div className="ml-4">
              <div className="text-2xl font-bold text-green-700">{overview.activeMitigations}</div>
              <div className="text-sm text-green-700 font-medium">Active Controls</div>
              <div className="text-xs text-green-600">Currently implemented</div>
            </div>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-center">
            <TrendingUp className="h-8 w-8 text-blue-600" />
            <div className="ml-4">
              <div className="text-2xl font-bold text-blue-700">
                {Math.round(((overview.risksByStatus.MITIGATED || 0) / overview.totalRisks) * 100)}%
              </div>
              <div className="text-sm text-blue-700 font-medium">Overall Effectiveness</div>
              <div className="text-xs text-blue-600">Risk mitigation rate</div>
            </div>
          </div>
        </div>

        <div className="bg-orange-50 border border-orange-200 rounded-lg p-6">
          <div className="flex items-center">
            <Calendar className="h-8 w-8 text-orange-600" />
            <div className="ml-4">
              <div className="text-2xl font-bold text-orange-700">{overview.overdueControls}</div>
              <div className="text-sm text-orange-700 font-medium">Overdue Reviews</div>
              <div className="text-xs text-orange-600">Need immediate attention</div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts and Detailed Views */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Risk Level Distribution */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Risk Level Distribution</h3>
          <div className="space-y-4">
            {Object.entries(overview.risksByLevel).map(([level, count]) => (
              <div key={level} className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className={`w-3 h-3 rounded-full mr-3 ${
                    level === 'Critical' ? 'bg-red-500' :
                    level === 'High' ? 'bg-orange-500' :
                    level === 'Medium' ? 'bg-yellow-500' : 'bg-green-500'
                  }`}></div>
                  <span className="text-sm font-medium text-gray-900">{level}</span>
                </div>
                <span className="text-sm text-gray-600">{count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Risk Categories */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Risk Categories</h3>
          <div className="space-y-4">
            {Object.entries(overview.risksByCategory).map(([category, count]) => (
              <div key={category} className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-900">{category}</span>
                <div className="flex items-center">
                  <div className="w-20 h-2 bg-gray-200 rounded-full mr-3">
                    <div 
                      className="h-2 bg-blue-500 rounded-full" 
                      style={{ width: `${(count / overview.totalRisks) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-sm text-gray-600">{count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Risk Activities */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Risk Activities</h3>
        <div className="space-y-4">
          {overview.recentRisks.map((risk) => (
            <div key={risk.risk_id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center">
                <div className={`px-2 py-1 rounded text-xs font-medium mr-3 ${getRiskLevelColor(risk.risk_level)}`}>
                  {risk.risk_level}
                </div>
                <div>
                  <div className="font-medium text-gray-900">{risk.risk_number}</div>
                  <div className="text-sm text-gray-600">{risk.title}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm text-gray-500">{risk.category}</div>
                <div className="text-xs text-gray-400">
                  {new Date(risk.created_at).toLocaleDateString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Mitigation Progress */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Mitigation Status</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(overview.risksByStatus).map(([status, count]) => (
            <div key={status} className="text-center">
              <div className="text-2xl font-bold text-gray-900">{count}</div>
              <div className="text-sm text-gray-600 capitalize">{status.toLowerCase().replace('_', ' ')}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default RiskOverview;
