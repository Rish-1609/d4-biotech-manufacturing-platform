import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, X } from 'lucide-react';
import Button from '../ui/Button';
import analyticsService, { AnalyticsFilters } from '../../services/analyticsService';

interface ProcurementFiltersProps {
  filters: AnalyticsFilters;
  onFiltersChange: (filters: AnalyticsFilters) => void;
}

const ProcurementFilters: React.FC<ProcurementFiltersProps> = ({ filters, onFiltersChange }) => {
  const [rawMaterials, setRawMaterials] = useState<{ value: string; label: string }[]>([]);
  const [suppliers, setSuppliers] = useState<{ value: string; label: string }[]>([]);
  const [showRawMaterials, setShowRawMaterials] = useState(false);
  const [showSuppliers, setShowSuppliers] = useState(false);
  const [loading, setLoading] = useState(true);

  const rawMaterialsRef = useRef<HTMLDivElement>(null);
  const suppliersRef = useRef<HTMLDivElement>(null);
  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);
  const loadingRef = useRef<boolean>(false);

  useEffect(() => {
    // Prevent multiple simultaneous loads
    if (!loadingRef.current) {
      loadFilterOptions();
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (rawMaterialsRef.current && !rawMaterialsRef.current.contains(event.target as Node)) {
        setShowRawMaterials(false);
      }
      if (suppliersRef.current && !suppliersRef.current.contains(event.target as Node)) {
        setShowSuppliers(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadFilterOptions = async () => {
    if (loadingRef.current) return; // Prevent concurrent requests
    
    loadingRef.current = true;
    setLoading(true);
    
    try {
      // Add delay to reduce rate limit issues
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const [rawMaterialsRes, suppliersRes] = await Promise.all([
        analyticsService.getRawMaterials(),
        analyticsService.getSuppliers()
      ]);

      if (rawMaterialsRes.success) setRawMaterials(rawMaterialsRes.data);
      if (suppliersRes.success) setSuppliers(suppliersRes.data);
    } catch (error: any) {
      console.error('Failed to load filter options:', error);
      // Don't show toast for 429 errors to avoid spam
      if (!error?.message?.includes('Rate limit exceeded')) {
        console.warn('Filter options loading failed:', error.message);
      }
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  };

  const debouncedOnFiltersChange = (newFilters: AnalyticsFilters) => {
    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    debounceTimeout.current = setTimeout(() => {
      onFiltersChange(newFilters);
    }, 400); // 400ms debounce
  };

  const handleRawMaterialToggle = (value: string) => {
    const currentValues = filters.rawMaterials || [];
    const newValues = currentValues.includes(value)
      ? currentValues.filter(v => v !== value)
      : [...currentValues, value];
    debouncedOnFiltersChange({ ...filters, rawMaterials: newValues });
  };

  const handleSupplierToggle = (value: string) => {
    const currentValues = filters.suppliers || [];
    const newValues = currentValues.includes(value)
      ? currentValues.filter(v => v !== value)
      : [...currentValues, value];
    debouncedOnFiltersChange({ ...filters, suppliers: newValues });
  };

  const handleDateRangeChange = (range: string) => {
    const now = new Date();
    let fromDate = '';
    
    switch (range) {
      case 'last7days':
        fromDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        break;
      case 'last30days':
        fromDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        break;
      case 'last3months':
        fromDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        break;
      case 'last6months':
        fromDate = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        break;
      case 'last12months':
        fromDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        break;
      default:
        fromDate = '';
    }

    debouncedOnFiltersChange({
      ...filters,
      dateRange: range,
      fromDate,
      toDate: now.toISOString().split('T')[0]
    });
  };

  const clearFilters = () => {
    debouncedOnFiltersChange({});
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Raw Materials Filter */}
        <div className="relative" ref={rawMaterialsRef}>
          <label className="block text-sm font-medium text-gray-700 mb-1">Raw Materials</label>
          <button
            onClick={() => setShowRawMaterials(!showRawMaterials)}
            disabled={loading}
            className="w-full flex items-center justify-between px-3 py-2 border border-gray-300 rounded-lg bg-white text-left focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          >
            <span className="text-gray-700">
              {loading ? 'Loading...' : 
               filters.rawMaterials?.length ? `${filters.rawMaterials.length} selected` : 'Select materials'}
            </span>
            <ChevronDown className="h-4 w-4 text-gray-400" />
          </button>
          
          {showRawMaterials && !loading && (
            <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
              {rawMaterials.length === 0 ? (
                <div className="px-3 py-2 text-sm text-gray-500">No materials available</div>
              ) : (
                rawMaterials.map(material => (
                  <label key={material.value} className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.rawMaterials?.includes(material.value) || false}
                      onChange={() => handleRawMaterialToggle(material.value)}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-900">{material.label}</span>
                  </label>
                ))
              )}
            </div>
          )}
        </div>

        {/* Suppliers Filter */}
        <div className="relative" ref={suppliersRef}>
          <label className="block text-sm font-medium text-gray-700 mb-1">Suppliers</label>
          <button
            onClick={() => setShowSuppliers(!showSuppliers)}
            disabled={loading}
            className="w-full flex items-center justify-between px-3 py-2 border border-gray-300 rounded-lg bg-white text-left focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          >
            <span className="text-gray-700">
              {loading ? 'Loading...' : 
               filters.suppliers?.length ? `${filters.suppliers.length} selected` : 'Select suppliers'}
            </span>
            <ChevronDown className="h-4 w-4 text-gray-400" />
          </button>
          
          {showSuppliers && !loading && (
            <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
              {suppliers.length === 0 ? (
                <div className="px-3 py-2 text-sm text-gray-500">No suppliers available</div>
              ) : (
                suppliers.map(supplier => (
                  <label key={supplier.value} className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.suppliers?.includes(supplier.value) || false}
                      onChange={() => handleSupplierToggle(supplier.value)}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-900">{supplier.label}</span>
                  </label>
                ))
              )}
            </div>
          )}
        </div>

        {/* Date Range Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date Range</label>
          <select
            value={filters.dateRange || ''}
            onChange={(e) => handleDateRangeChange(e.target.value)}
            disabled={loading}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          >
            <option value="">All time</option>
            <option value="last7days">Last 7 days</option>
            <option value="last30days">Last 30 days</option>
            <option value="last3months">Last 3 months</option>
            <option value="last6months">Last 6 months</option>
            <option value="last12months">Last 12 months</option>
          </select>
        </div>

        {/* Clear Filters */}
        <div className="flex items-end">
          <Button
            variant="outline"
            onClick={clearFilters}
            disabled={loading}
            className="w-full flex items-center justify-center gap-1 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
            Clear Filters
          </Button>
        </div>
      </div>

      {/* Show loading indicator when filter options are loading */}
      {loading && (
        <div className="mt-3 text-center">
          <div className="inline-flex items-center px-3 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
            <div className="animate-spin rounded-full h-3 w-3 border-b border-blue-600 mr-2"></div>
            Loading filter options...
          </div>
        </div>
      )}

      {/* Selected Filters Display */}
      {(filters.rawMaterials?.length || filters.suppliers?.length || filters.dateRange) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {filters.rawMaterials?.map(materialId => {
            const material = rawMaterials.find(m => m.value === materialId);
            return material ? (
              <span key={materialId} className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                {material.label}
                <button
                  onClick={() => handleRawMaterialToggle(materialId)}
                  className="ml-1 text-blue-600 hover:text-blue-800"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ) : null;
          })}
          
          {filters.suppliers?.map(supplierId => {
            const supplier = suppliers.find(s => s.value === supplierId);
            return supplier ? (
              <span key={supplierId} className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
                {supplier.label}
                <button
                  onClick={() => handleSupplierToggle(supplierId)}
                  className="ml-1 text-green-600 hover:text-green-800"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ) : null;
          })}

          {filters.dateRange && (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-purple-100 text-purple-800">
              {filters.dateRange.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
              <button
                onClick={() => onFiltersChange({ ...filters, dateRange: '', fromDate: '', toDate: '' })}
                className="ml-1 text-purple-600 hover:text-purple-800"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default ProcurementFilters;
