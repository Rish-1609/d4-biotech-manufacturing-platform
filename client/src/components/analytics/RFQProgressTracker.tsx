import React, { useState, useEffect, useRef } from 'react';
import { Search, CheckCircle, Clock, Circle } from 'lucide-react';
import Button from '../ui/Button';
import analyticsService, { RFQProgressData } from '../../services/analyticsService';
import toast from 'react-hot-toast';

const RFQProgressTracker: React.FC = () => {
  const [rawMaterial, setRawMaterial] = useState('');
  const [supplier, setSupplier] = useState('');
  const [rfqId, setRfqId] = useState('');
  const [progressData, setProgressData] = useState<RFQProgressData | null>(null);
  const [loading, setLoading] = useState(false);
  const [optionsLoading, setOptionsLoading] = useState(true);

  const [rawMaterials, setRawMaterials] = useState<{ value: string; label: string }[]>([]);
  const [suppliers, setSuppliers] = useState<{ value: string; label: string }[]>([]);
  const [rfqs, setRfqs] = useState<{ value: string; label: string }[]>([]);

  const loadingRef = useRef<boolean>(false);

  useEffect(() => {
    if (!loadingRef.current) {
      loadOptions();
    }
  }, []);

  const loadOptions = async () => {
    if (loadingRef.current) return;
    
    loadingRef.current = true;
    setOptionsLoading(true);
    
    try {
      // Add delay to reduce rate limit issues
      await new Promise(resolve => setTimeout(resolve, 200));
      
      const [rawMaterialsRes, suppliersRes, rfqsRes] = await Promise.all([
        analyticsService.getRawMaterials(),
        analyticsService.getSuppliers(),
        analyticsService.getRFQs()
      ]);

      if (rawMaterialsRes.success) setRawMaterials(rawMaterialsRes.data);
      if (suppliersRes.success) setSuppliers(suppliersRes.data);
      if (rfqsRes.success) setRfqs(rfqsRes.data);
    } catch (error: any) {
      console.error('Failed to load options:', error);
      if (!error?.message?.includes('Rate limit exceeded')) {
        toast.error('Failed to load filter options');
      }
    } finally {
      setOptionsLoading(false);
      loadingRef.current = false;
    }
  };

  const handleTrackRFQ = async () => {
    if (!rfqId || !rawMaterial || !supplier) {
      toast.error('Please select all required fields');
      return;
    }

    setLoading(true);
    try {
      const response = await analyticsService.trackRFQ(rfqId, rawMaterial, supplier);
      if (response.success) {
        setProgressData(response.data);
      }
    } catch (error: any) {
      if (error?.message?.includes('Rate limit exceeded')) {
        toast.error('Rate limit exceeded. Please wait before making more requests.');
      } else {
        toast.error(error.response?.data?.message || 'Failed to track RFQ');
      }
    } finally {
      setLoading(false);
    }
  };

  const getStageIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-8 w-8 text-green-600" />;
      case 'current':
        return <Clock className="h-8 w-8 text-yellow-500" />;
      case 'pending':
        return <Circle className="h-8 w-8 text-gray-400" />;
      default:
        return <Circle className="h-8 w-8 text-gray-400" />;
    }
  };

  const getStageColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-600';
      case 'current':
        return 'bg-yellow-500';
      case 'pending':
        return 'bg-gray-400';
      default:
        return 'bg-gray-400';
    }
  };

  return (
    <div className="space-y-6">
      {/* RFQ Tracker Form */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">RFQ Progress Tracker</h2>
        <p className="text-sm text-gray-600 mb-6">
          Track the current status of an RFQ. Enter the raw material, supplier, and RFQ ID to view the progress.
        </p>

        {optionsLoading && (
          <div className="mb-4 text-center">
            <div className="inline-flex items-center px-3 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
              <div className="animate-spin rounded-full h-3 w-3 border-b border-blue-600 mr-2"></div>
              Loading options...
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Raw Material</label>
            <select
              value={rawMaterial}
              onChange={(e) => setRawMaterial(e.target.value)}
              disabled={optionsLoading}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            >
              <option value="">{optionsLoading ? 'Loading...' : 'Select Material'}</option>
              {rawMaterials.map(material => (
                <option key={material.value} value={material.value}>
                  {material.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Supplier</label>
            <select
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              disabled={optionsLoading}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            >
              <option value="">{optionsLoading ? 'Loading...' : 'Select Supplier'}</option>
              {suppliers.map(supplier => (
                <option key={supplier.value} value={supplier.value}>
                  {supplier.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">RFQ ID</label>
            <select
              value={rfqId}
              onChange={(e) => setRfqId(e.target.value)}
              disabled={optionsLoading}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            >
              <option value="">{optionsLoading ? 'Loading...' : 'Select RFQ'}</option>
              {rfqs.map(rfq => (
                <option key={rfq.value} value={rfq.value}>
                  {rfq.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <Button
              onClick={handleTrackRFQ}
              loading={loading}
              disabled={optionsLoading || !rfqId || !rawMaterial || !supplier}
              className="w-full flex items-center justify-center gap-2"
            >
              <Search className="h-4 w-4" />
              Track RFQ
            </Button>
          </div>
        </div>
      </div>

      {/* Progress Display */}
      {progressData && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          {/* Header Section */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <h3 className="text-sm font-medium text-blue-100">RFQ Progress</h3>
                <p className="text-lg font-semibold">{progressData.rfqNumber}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-blue-100">Raw Material</h3>
                <p className="text-lg font-semibold">{progressData.rawMaterial}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-blue-100">Supplier</h3>
                <p className="text-lg font-semibold">{progressData.supplier}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-blue-100">Progress</h3>
                <p className="text-lg font-semibold">{progressData.progress}% Complete</p>
              </div>
            </div>
          </div>

          {/* Progress Tracker */}
          <div className="p-6">
            <div className="relative">
              {/* Progress Line */}
              <div className="absolute top-4 left-0 right-0 h-1 bg-gray-200 rounded">
                <div 
                  className="h-full bg-green-600 rounded transition-all duration-500"
                  style={{ width: `${progressData.progress}%` }}
                />
              </div>

              {/* Stage Indicators */}
              <div className="relative flex justify-between">
                {progressData.stages.map((stage, index) => (
                  <div key={index} className="flex flex-col items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium ${getStageColor(stage.status)}`}>
                      {index + 1}
                    </div>
                    <div className="mt-3 text-center max-w-24">
                      <h4 className="text-sm font-medium text-gray-900">{stage.name}</h4>
                      {stage.status === 'current' && (
                        <span className="inline-block mt-1 px-2 py-1 text-xs bg-yellow-100 text-yellow-800 rounded-full">
                          Current Stage
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Current Stage Details */}
            <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h3 className="text-lg font-medium text-yellow-800 mb-2">
                Current Stage: {progressData.currentStage}
              </h3>
              <p className="text-yellow-700 mb-4">
                {progressData.stages.find(s => s.status === 'current')?.description}
              </p>
              
              <div className="bg-yellow-100 p-3 rounded border border-yellow-300">
                <div className="text-sm font-medium text-yellow-800 mb-1">
                  {progressData.progress}% Complete • Stage {progressData.stagesCompleted + 1} of {progressData.stages.length}
                </div>
                <div className="w-full bg-yellow-200 rounded-full h-2">
                  <div 
                    className="bg-yellow-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${progressData.progress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Summary Stats */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="text-2xl font-bold text-blue-600">{progressData.stagesRemaining}</div>
                <div className="text-sm text-blue-600">Stages Remaining</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                <div className="text-2xl font-bold text-green-600">{progressData.stagesCompleted}</div>
                <div className="text-sm text-green-600">Stages Completed</div>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
                <div className="text-2xl font-bold text-purple-600">
                  {progressData.estimatedDaysToNext > 0 ? `${progressData.estimatedDaysToNext} days` : '-'}
                </div>
                <div className="text-sm text-purple-600">Est. Time Remaining</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RFQProgressTracker;
