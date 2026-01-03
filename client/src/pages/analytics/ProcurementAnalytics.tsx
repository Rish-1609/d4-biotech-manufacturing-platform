import React, { useState, useEffect, useRef } from 'react';
import { BarChart3, Package, FileText, TrendingUp, Activity } from 'lucide-react';
import ProcurementFilters from '../../components/analytics/ProcurementFilters';
import RFQProgressTracker from '../../components/analytics/RFQProgressTracker';
import analyticsService, { 
  AnalyticsFilters, 
  POBreakdown, 
  RFQBreakdown, 
  ProcurementDetail 
} from '../../services/analyticsService';
import toast from 'react-hot-toast';

const ProcurementAnalytics: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'po-breakdown' | 'rfq-breakdown' | 'rfq-tracker'>('po-breakdown');
  const [filters, setFilters] = useState<AnalyticsFilters>({});
  const [poBreakdown, setPOBreakdown] = useState<POBreakdown | null>(null);
  const [rfqBreakdown, setRFQBreakdown] = useState<RFQBreakdown | null>(null);
  const [procurementDetails, setProcurementDetails] = useState<ProcurementDetail[]>([]);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const tabs = [
    {
      id: 'po-breakdown' as const,
      label: 'PO Breakdown',
      icon: Package,
      description: 'Purchase order analytics and delivery status'
    },
    {
      id: 'rfq-breakdown' as const,
      label: 'RFQ Breakdown',
      icon: FileText,
      description: 'RFQ response rates and conversion metrics'
    },
    {
      id: 'rfq-tracker' as const,
      label: 'RFQ Tracker',
      icon: Activity,
      description: 'Track progress of specific RFQs'
    }
  ];

  useEffect(() => {
    if (activeTab !== 'rfq-tracker') {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        loadAnalyticsData();
      }, 400); // 400ms debounce
    }
    // eslint-disable-next-line
  }, [activeTab, filters]);

  const loadAnalyticsData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'po-breakdown') {
        const [poRes, detailsRes] = await Promise.all([
          analyticsService.getPOBreakdown(filters),
          analyticsService.getProcurementDetails(filters)
        ]);
        
        if (poRes.success) setPOBreakdown(poRes.data);
        if (detailsRes.success) setProcurementDetails(detailsRes.data);
      } else if (activeTab === 'rfq-breakdown') {
        const [rfqRes, detailsRes] = await Promise.all([
          analyticsService.getRFQBreakdown(filters),
          analyticsService.getProcurementDetails(filters)
        ]);
        
        if (rfqRes.success) setRFQBreakdown(rfqRes.data);
        if (detailsRes.success) setProcurementDetails(detailsRes.data);
      }
    } catch (error: any) {
      // Show specific message for 429
      if (error?.response?.status === 429) {
        toast.error('Rate limit exceeded. Please wait before making more requests.');
      } else {
        toast.error(error.response?.data?.message || 'Failed to load analytics data');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 w-full max-w-full text-black">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 flex items-center gap-2">
            <BarChart3 className="h-7 w-7 text-blue-600" />
            Procurement Analytics
          </h1>
          <p className="text-gray-600 text-base sm:text-sm">
            Comprehensive insights into procurement performance and trends
          </p>
        </div>
      </div>

      {/* Filters - Only show for breakdown tabs */}
      {activeTab !== 'rfq-tracker' && (
        <ProcurementFilters
          filters={filters}
          onFiltersChange={setFilters}
        />
      )}

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="border-b border-gray-200">
          <nav className="flex">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 px-4 py-4 text-center border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-center gap-2 mb-1">
                  <tab.icon className="h-5 w-5" />
                  <span className="font-medium">{tab.label}</span>
                </div>
                <p className="text-xs text-gray-500 hidden sm:block">{tab.description}</p>
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {/* PO Breakdown Tab */}
          {activeTab === 'po-breakdown' && (
            <div className="space-y-6">
              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="mt-2 text-gray-600">Loading PO analytics...</p>
                </div>
              ) : (
                <>
                  {/* PO Metrics Cards */}
                  {poBreakdown && (
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                        <div className="text-2xl font-bold text-blue-600">{poBreakdown.totalPOs}</div>
                        <div className="text-sm text-blue-600">Total POs</div>
                      </div>
                      <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                        <div className="text-2xl font-bold text-red-600">{poBreakdown.notYetDelivered}</div>
                        <div className="text-sm text-red-600">Not Yet Delivered</div>
                      </div>
                      <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                        <div className="text-2xl font-bold text-yellow-600">{poBreakdown.partiallyDelivered}</div>
                        <div className="text-sm text-yellow-600">Partially Delivered</div>
                      </div>
                      <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                        <div className="text-2xl font-bold text-green-600">{poBreakdown.fullyDelivered}</div>
                        <div className="text-sm text-green-600">Fully Delivered</div>
                      </div>
                    </div>
                  )}

                  {/* Details Table */}
                  <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                    <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
                      <h3 className="text-lg font-medium text-gray-900">Procurement Details</h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-sm text-black">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left">Raw Material</th>
                            <th className="px-4 py-3 text-left">Supplier</th>
                            <th className="px-4 py-3 text-center">RFQs Generated</th>
                            <th className="px-4 py-3 text-center">Supplier Responses</th>
                            <th className="px-4 py-3 text-center">Response Rate</th>
                            <th className="px-4 py-3 text-center">PO Created</th>
                            <th className="px-4 py-3 text-center">Qty Ordered</th>
                            <th className="px-4 py-3 text-center">Qty Delivered</th>
                            <th className="px-4 py-3 text-center">Delivery Rate</th>
                            <th className="px-4 py-3 text-right">Inventory Value</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {procurementDetails.map((detail, index) => (
                            <tr key={index} className="hover:bg-gray-50">
                              <td className="px-4 py-3 font-medium">{detail.rawMaterial}</td>
                              <td className="px-4 py-3">{detail.supplier}</td>
                              <td className="px-4 py-3 text-center">{detail.rfqsGenerated}</td>
                              <td className="px-4 py-3 text-center">{detail.supplierResponses}</td>
                              <td className="px-4 py-3 text-center">
                                <span className={`px-2 py-1 rounded text-xs font-medium ${
                                  detail.responseRate >= 80 ? 'bg-green-100 text-green-800' :
                                  detail.responseRate >= 60 ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-red-100 text-red-800'
                                }`}>
                                  {detail.responseRate.toFixed(1)}%
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center">{detail.poCreated}</td>
                              <td className="px-4 py-3 text-center">{detail.quantityOrdered}</td>
                              <td className="px-4 py-3 text-center">{detail.quantityDelivered}</td>
                              <td className="px-4 py-3 text-center">
                                <span className={`px-2 py-1 rounded text-xs font-medium ${
                                  detail.deliveryRate >= 90 ? 'bg-green-100 text-green-800' :
                                  detail.deliveryRate >= 70 ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-red-100 text-red-800'
                                }`}>
                                  {detail.deliveryRate.toFixed(1)}%
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right font-medium">
                                ${detail.inventoryValue.toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* RFQ Breakdown Tab */}
          {activeTab === 'rfq-breakdown' && (
            <div className="space-y-6">
              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="mt-2 text-gray-600">Loading RFQ analytics...</p>
                </div>
              ) : (
                <>
                  {/* RFQ Metrics Cards */}
                  {rfqBreakdown && (
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                        <div className="text-2xl font-bold text-blue-600">{rfqBreakdown.totalRFQs}</div>
                        <div className="text-sm text-blue-600">Total RFQs</div>
                      </div>
                      <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                        <div className="text-2xl font-bold text-green-600">{rfqBreakdown.responseRate.toFixed(1)}%</div>
                        <div className="text-sm text-green-600">Response Rate</div>
                      </div>
                      <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                        <div className="text-2xl font-bold text-purple-600">{rfqBreakdown.poConversionRate.toFixed(1)}%</div>
                        <div className="text-sm text-purple-600">PO Conversion</div>
                      </div>
                      <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                        <div className="text-2xl font-bold text-orange-600">{rfqBreakdown.overallDeliveryRate.toFixed(1)}%</div>
                        <div className="text-sm text-orange-600">Delivery Rate</div>
                      </div>
                    </div>
                  )}

                  {/* Same Details Table as PO Breakdown */}
                  <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                    <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
                      <h3 className="text-lg font-medium text-gray-900">Procurement Details</h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-sm text-black">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left">Raw Material</th>
                            <th className="px-4 py-3 text-left">Supplier</th>
                            <th className="px-4 py-3 text-center">RFQs Generated</th>
                            <th className="px-4 py-3 text-center">Supplier Responses</th>
                            <th className="px-4 py-3 text-center">Response Rate</th>
                            <th className="px-4 py-3 text-center">PO Created</th>
                            <th className="px-4 py-3 text-center">Qty Ordered</th>
                            <th className="px-4 py-3 text-center">Qty Delivered</th>
                            <th className="px-4 py-3 text-center">Delivery Rate</th>
                            <th className="px-4 py-3 text-right">Inventory Value</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {procurementDetails.map((detail, index) => (
                            <tr key={index} className="hover:bg-gray-50">
                              <td className="px-4 py-3 font-medium">{detail.rawMaterial}</td>
                              <td className="px-4 py-3">{detail.supplier}</td>
                              <td className="px-4 py-3 text-center">{detail.rfqsGenerated}</td>
                              <td className="px-4 py-3 text-center">{detail.supplierResponses}</td>
                              <td className="px-4 py-3 text-center">
                                <span className={`px-2 py-1 rounded text-xs font-medium ${
                                  detail.responseRate >= 80 ? 'bg-green-100 text-green-800' :
                                  detail.responseRate >= 60 ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-red-100 text-red-800'
                                }`}>
                                  {detail.responseRate.toFixed(1)}%
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center">{detail.poCreated}</td>
                              <td className="px-4 py-3 text-center">{detail.quantityOrdered}</td>
                              <td className="px-4 py-3 text-center">{detail.quantityDelivered}</td>
                              <td className="px-4 py-3 text-center">
                                <span className={`px-2 py-1 rounded text-xs font-medium ${
                                  detail.deliveryRate >= 90 ? 'bg-green-100 text-green-800' :
                                  detail.deliveryRate >= 70 ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-red-100 text-red-800'
                                }`}>
                                  {detail.deliveryRate.toFixed(1)}%
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right font-medium">
                                ${detail.inventoryValue.toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* RFQ Tracker Tab */}
          {activeTab === 'rfq-tracker' && (
            <RFQProgressTracker />
          )}
        </div>
      </div>
    </div>
  );
};

export default ProcurementAnalytics;
