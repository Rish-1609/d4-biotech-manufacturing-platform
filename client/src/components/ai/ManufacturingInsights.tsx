import React, { useState, useEffect } from 'react';
import Button from '../ui/Button';
import { TrendingUp, Package, Users, DollarSign, RefreshCw, Lightbulb } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface InsightCard {
  id: string;
  title: string;
  icon: React.ComponentType<any>;
  description: string;
  type: string;
  color: string;
}

interface AnalysisResult {
  type: string;
  insights: string;
  metrics: Record<string, any>;
}

const ManufacturingInsights: React.FC = () => {
  const [selectedInsight, setSelectedInsight] = useState<string>('');
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);

  const insightCards: InsightCard[] = [
    {
      id: 'inventory_optimization',
      title: 'Inventory Optimization',
      icon: Package,
      description: 'Analyze stock levels and optimize inventory management',
      type: 'inventory_optimization',
      color: 'blue'
    },
    {
      id: 'supplier_performance',
      title: 'Supplier Performance',
      icon: Users,
      description: 'Evaluate supplier ratings, delivery times, and quality scores',
      type: 'supplier_performance',
      color: 'green'
    },
    {
      id: 'cost_optimization',
      title: 'Cost Optimization',
      icon: DollarSign,
      description: 'Identify cost-saving opportunities in procurement',
      type: 'cost_optimization',
      color: 'yellow'
    },
    {
      id: 'production_efficiency',
      title: 'Production Efficiency',
      icon: TrendingUp,
      description: 'Analyze production metrics and identify bottlenecks',
      type: 'production_efficiency',
      color: 'purple'
    }
  ];

  const runAnalysis = async (type: string) => {
    setLoading(true);
    setSelectedInsight(type);
    
    try {
      const res = await api.post('/ai-insights/analyze', { type });
      if (res.data.success) {
        setAnalysis(res.data.data);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to run analysis');
      setAnalysis(null);
    } finally {
      setLoading(false);
    }
  };

  const getColorClasses = (color: string, active: boolean = false) => {
    const baseClasses = active ? 'border-2' : 'border';
    
    switch (color) {
      case 'blue':
        return `${baseClasses} ${active ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-300'} text-blue-600`;
      case 'green':
        return `${baseClasses} ${active ? 'border-green-500 bg-green-50' : 'border-gray-200 hover:border-green-300'} text-green-600`;
      case 'yellow':
        return `${baseClasses} ${active ? 'border-yellow-500 bg-yellow-50' : 'border-gray-200 hover:border-yellow-300'} text-yellow-600`;
      case 'purple':
        return `${baseClasses} ${active ? 'border-purple-500 bg-purple-50' : 'border-gray-200 hover:border-purple-300'} text-purple-600`;
      default:
        return `${baseClasses} border-gray-200 text-gray-600`;
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-sm text-gray-600 mb-4 flex items-center gap-2">
        <Lightbulb className="h-4 w-4" />
        Get AI-powered insights and recommendations for your manufacturing operations
      </div>

      {/* Insight Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {insightCards.map((card) => (
          <button
            key={card.id}
            onClick={() => runAnalysis(card.type)}
            disabled={loading}
            className={`p-6 rounded-lg text-left transition-all hover:shadow-md ${
              getColorClasses(card.color, selectedInsight === card.type)
            } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <div className="flex items-start gap-4">
              <div className={`p-2 rounded-lg bg-${card.color}-100`}>
                <card.icon className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-gray-900 mb-1">{card.title}</h3>
                <p className="text-sm text-gray-600">{card.description}</p>
                {loading && selectedInsight === card.type && (
                  <div className="flex items-center gap-2 mt-2">
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span className="text-xs">Analyzing...</span>
                  </div>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Analysis Results */}
      {analysis && (
        <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-blue-600" />
              AI Insights: {insightCards.find(c => c.type === analysis.type)?.title}
            </h3>
            <Button
              variant="outline"
              size="sm"
              onClick={() => runAnalysis(analysis.type)}
              className="flex items-center gap-1"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>

          {/* Metrics */}
          {analysis.metrics && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
              {Object.entries(analysis.metrics).map(([key, value]) => (
                <div key={key} className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {typeof value === 'number' ? value.toLocaleString() : value}
                  </div>
                  <div className="text-xs text-gray-600 capitalize">
                    {key.replace(/_/g, ' ')}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* AI Insights */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-medium text-blue-800 mb-2">AI Recommendations:</h4>
            <div className="text-sm text-blue-900 whitespace-pre-wrap">
              {analysis.insights}
            </div>
          </div>
        </div>
      )}

      {/* Help Text */}
      <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded-lg">
        💡 <strong>Tip:</strong> These insights are generated using AI analysis of your current data. 
        Run analyses regularly to stay updated with changing conditions and optimize your operations.
      </div>
    </div>
  );
};

export default ManufacturingInsights;
