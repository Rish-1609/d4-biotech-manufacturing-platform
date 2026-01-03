import React, { useEffect, useState } from 'react';
import analyticsService, { AnalyticsFilters } from '../../services/analyticsService';
import ProcurementFilters from '../../components/analytics/ProcurementFilters';
import { AlertTriangle } from 'lucide-react';

const badge = (value: number) => {
  if (value >= 90) return 'bg-green-100 text-green-800';
  if (value >= 75) return 'bg-yellow-100 text-yellow-800';
  return 'bg-red-100 text-red-800';
};

const SupplierAnalytics: React.FC = () => {
  const [filters, setFilters] = useState<AnalyticsFilters>({});
  const [loading, setLoading] = useState(false);
  const [overview, setOverview] = useState<any[]>([]);
  const [issues, setIssues] = useState<any[]>([]);
  const [chart, setChart] = useState<{ rawMaterialId: string | null; points: any[] }>({ rawMaterialId: null, points: []});
  const [showIssues, setShowIssues] = useState(false);

  const certificationOptions = ['ISO 9001', 'ISO 14001', 'ISO 45001'];

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await analyticsService.getSupplierOverview(filters);
      if (res.success) {
        setOverview(res.data.overview || []);
        setIssues(res.data.issues || []);
        setChart(res.data.chart || { rawMaterialId: null, points: []});
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line
  }, [JSON.stringify(filters)]);

  // Scatter plot using simple SVG to avoid adding heavy chart libs
  const ScatterPlot: React.FC<{ width?: number; height?: number }> = ({ width = 900, height = 360 }) => {
    const padding = { left: 60, right: 20, top: 20, bottom: 40 };
    const points = chart.points || [];
    const xVals = points.map(p => p.qdIndex);
    const yVals = points.map(p => p.pricingIndex);
    const xMin = Math.min(60, ...xVals);
    const xMax = Math.max(100, ...xVals);
    const yMin = Math.min(75, ...yVals);
    const yMax = Math.max(125, ...yVals);

    const xScale = (v: number) => padding.left + (v - xMin) * (width - padding.left - padding.right) / (xMax - xMin || 1);
    const yScale = (v: number) => height - padding.bottom - (v - yMin) * (height - padding.top - padding.bottom) / (yMax - yMin || 1);

    return (
      <svg width={width} height={height} className="w-full">
        {/* Axes */}
        <line x1={padding.left} y1={height - padding.bottom} x2={width - padding.right} y2={height - padding.bottom} stroke="#ddd" />
        <line x1={padding.left} y1={padding.top} x2={padding.left} y2={height - padding.bottom} stroke="#ddd" />
        {/* Dotted guides at 100% */}
        <line x1={padding.left} y1={yScale(100)} x2={width - padding.right} y2={yScale(100)} stroke="#bbb" strokeDasharray="4 4" />
        <line x1={xScale(90)} y1={padding.top} x2={xScale(90)} y2={height - padding.bottom} stroke="#bbb" strokeDasharray="4 4" />

        {/* Labels */}
        <text x={width/2} y={height - 6} textAnchor="middle" className="fill-gray-700 text-sm">Performance Score (Quality + Delivery)</text>
        <text transform={`translate(14 ${height/2}) rotate(-90)`} textAnchor="middle" className="fill-gray-700 text-sm">Price Index (% of Median)</text>

        {/* Points */}
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={xScale(p.qdIndex)} cy={yScale(p.pricingIndex)} r={6} fill="#3b82f6" opacity={0.85} />
            <text x={xScale(p.qdIndex) + 8} y={yScale(p.pricingIndex) - 8} className="fill-gray-800 text-xs">{p.supplier}</text>
          </g>
        ))}
      </svg>
    );
  };

  return (
    <div className="space-y-6 w-full max-w-full text-black">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Supplier Analytics</h1>
          <p className="text-gray-600">Analyze quality, delivery and pricing by supplier and raw material</p>
        </div>
        {/* Issues toggle in top-right */}
        <button
          onClick={() => setShowIssues(v => !v)}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border ${showIssues ? 'border-gray-300 text-gray-800 bg-white' : 'border-red-200 text-red-700 bg-red-50'}`}
        >
          <AlertTriangle className="h-4 w-4" />
          {showIssues ? 'Hide Issues' : 'View Quality & Delivery Issues'}
        </button>
      </div>

      {/* Filters with certification selector */}
      <div className="space-y-3">
        <ProcurementFilters filters={filters} onFiltersChange={setFilters} />
        <div className="bg-white p-4 rounded-lg border">
          <label className="block text-sm font-medium text-gray-700 mb-1">Certification</label>
          <div className="flex flex-wrap gap-2">
            {certificationOptions.map(c => (
              <label key={c} className="inline-flex items-center gap-2 px-3 py-1 border rounded-lg">
                <input
                  type="checkbox"
                  checked={filters.certifications?.includes(c) || false}
                  onChange={() => {
                    const arr = new Set(filters.certifications || []);
                    if (arr.has(c)) arr.delete(c); else arr.add(c);
                    setFilters({ ...filters, certifications: Array.from(arr) });
                  }}
                />
                <span>{c}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Overview table */}
      <div className="bg-white border rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-gray-50 border-b">
          <h3 className="text-lg font-medium text-gray-900">Supplier Overview</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left">Raw Material</th>
                <th className="px-4 py-3 text-left">Supplier</th>
                <th className="px-4 py-3 text-center">Rating</th>
                <th className="px-4 py-3 text-center">Quality Delivery %</th>
                <th className="px-4 py-3 text-center">On-time Delivery</th>
                <th className="px-4 py-3 text-center">Price Variance</th>
                <th className="px-4 py-3 text-left">Certifications</th>
                <th className="px-4 py-3 text-right">Procurement Value</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr><td colSpan={8} className="p-6 text-center">Loading...</td></tr>
              ) : overview.length === 0 ? (
                <tr><td colSpan={8} className="p-6 text-center text-gray-500">No data for the selected filters</td></tr>
              ) : overview.map((row, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{row.rawMaterial}</td>
                  <td className="px-4 py-3">{row.supplier}</td>
                  <td className="px-4 py-3 text-center">{row.rating?.toFixed?.(1) ?? row.rating}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${badge(row.qualityDeliveryPct)}`}>{row.qualityDeliveryPct?.toFixed?.(1) ?? row.qualityDeliveryPct}%</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${badge(row.onTimeDeliveryPct)}`}>{row.onTimeDeliveryPct?.toFixed?.(1) ?? row.onTimeDeliveryPct}%</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${row.priceVariance > 0 ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                      {row.priceVariance > 0 ? '+' : ''}{row.priceVariance.toLocaleString()}
                    </span>
                  </td>
                  <td className="px-4 py-3">{(row.certifications || []).join(', ')}</td>
                  <td className="px-4 py-3 text-right font-medium">${Number(row.procurementValue || 0).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Issues table toggle */}
      {showIssues && (
        <div className="bg-white border rounded-lg overflow-hidden">
          <div className="px-4 py-3 bg-gray-50 border-b flex items-center justify-between">
            <h3 className="text-lg font-medium text-gray-900">Quality & Delivery Issues</h3>
            <button onClick={() => setShowIssues(false)} className="text-sm text-gray-700">Hide Issues</button>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left">PO ID</th>
                  <th className="px-4 py-3 text-left">Supplier</th>
                  <th className="px-4 py-3 text-left">Raw Material</th>
                  <th className="px-4 py-3 text-left">Expected Date</th>
                  <th className="px-4 py-3 text-left">Actual Date</th>
                  <th className="px-4 py-3 text-left">Issue Type</th>
                  <th className="px-4 py-3 text-left">Quality Issue</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {issues.length === 0 ? (
                  <tr><td colSpan={7} className="p-6 text-center text-gray-500">No issues found</td></tr>
                ) : issues.map((it, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-4 py-3">{it.poNumber}</td>
                    <td className="px-4 py-3">{it.supplier}</td>
                    <td className="px-4 py-3">{it.rawMaterial}</td>
                    <td className="px-4 py-3">{it.expectedDate ? new Date(it.expectedDate).toLocaleDateString() : '-'}</td>
                    <td className="px-4 py-3">{it.actualDate ? new Date(it.actualDate).toLocaleDateString() : '-'}</td>
                    <td className="px-4 py-3">{it.issueType}</td>
                    <td className="px-4 py-3">{it.qualityIssue || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Scatter plot */}
      <div className="bg-white border rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-medium text-gray-900">Supplier Performance vs Pricing</h3>
          <div className="text-sm text-gray-600">
            {chart.rawMaterialId ? 'Raw Material selected' : 'Select a single raw material in filters to populate'}
          </div>
        </div>
        <ScatterPlot />
      </div>
    </div>
  );
};

export default SupplierAnalytics;



