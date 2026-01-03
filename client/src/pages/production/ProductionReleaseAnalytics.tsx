import React, { useState, useEffect } from 'react';
import {
  CheckCircle,
  Clock,
  TrendingUp,
  Package,
  FileText,
  Award
} from 'lucide-react';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import api from '../../services/api';

const ProductionReleaseAnalytics: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [batches, setBatches] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [selectedBatch, setSelectedBatch] = useState<any>(null);
  const [showReleaseModal, setShowReleaseModal] = useState(false);
  const [releaseAction, setReleaseAction] = useState<'qa' | 'qc' | 'final' | null>(null);
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [batchesRes, analyticsRes] = await Promise.all([
        api.get('/production-release/batches'),
        api.get('/production-release/analytics')
      ]);

      if (batchesRes.data.success) {
        setBatches(batchesRes.data.data.batches);
      }

      if (analyticsRes.data.success) {
        setAnalytics(analyticsRes.data.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApproval = async () => {
    if (!selectedBatch?.release_info || !releaseAction) return;

    try {
      let endpoint = '';
      if (releaseAction === 'qa') {
        endpoint = `/production-release/${selectedBatch.release_info.release_id}/qa-approve`;
      } else if (releaseAction === 'qc') {
        endpoint = `/production-release/${selectedBatch.release_info.release_id}/qc-approve`;
      } else if (releaseAction === 'final') {
        endpoint = `/production-release/${selectedBatch.release_info.release_id}/release`;
      }

      const response = await api.post(endpoint, { remarks });
      
      if (response.data.success) {
        setShowReleaseModal(false);
        setSelectedBatch(null);
        setReleaseAction(null);
        setRemarks('');
        fetchData();
      }
    } catch (error: any) {
      console.error('Error approving release:', error);
      alert(error.response?.data?.error || 'Failed to process approval');
    }
  };

  const initiateRelease = async (batch: any) => {
    try {
      const response = await api.post('/production-release/initiate', {
        batch_number: batch.batch_number,
        product_name: batch.product_name,
        batch_size: batch.target_quantity,
        remarks: ''
      });

      if (response.data.success) {
        fetchData();
      }
    } catch (error) {
      console.error('Error initiating release:', error);
      alert('Failed to initiate release');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'released': return 'green';
      case 'pending': return 'yellow';
      case 'rejected': return 'red';
      default: return 'gray';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Release & Analytics</h1>
          <p className="text-gray-600 mt-1">Batch release management and production analytics</p>
        </div>

        {/* Analytics Cards */}
        {analytics && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Releases</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {analytics.total_releases}
                  </p>
                </div>
                <div className="bg-blue-100 p-3 rounded-lg">
                  <Package className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Pending</p>
                  <p className="text-2xl font-bold text-yellow-600 mt-1">
                    {analytics.pending_releases}
                  </p>
                </div>
                <div className="bg-yellow-100 p-3 rounded-lg">
                  <Clock className="w-6 h-6 text-yellow-600" />
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Released</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    {analytics.released_batches}
                  </p>
                </div>
                <div className="bg-green-100 p-3 rounded-lg">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Avg. Release Time</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {analytics.average_release_time_days} days
                  </p>
                </div>
                <div className="bg-purple-100 p-3 rounded-lg">
                  <TrendingUp className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Batches Pending Release */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Batches Pending Release</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Batch Number
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Product
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Quantity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    QA Approval
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    QC Approval
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {batches.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                      No batches pending release
                    </td>
                  </tr>
                ) : (
                  batches.map((batch) => {
                    const release = batch.release_info;
                    return (
                      <tr key={batch.batch_id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="font-medium text-gray-900">{batch.batch_number}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{batch.product_name}</div>
                          <div className="text-xs text-gray-500">{batch.product_code}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {batch.target_quantity.toLocaleString()} {batch.uom}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {release?.qa_approved_at ? (
                            <div className="flex items-center gap-1 text-green-600">
                              <CheckCircle className="w-4 h-4" />
                              <span className="text-xs">Approved</span>
                            </div>
                          ) : (
                            <Badge variant="yellow" className="text-xs">Pending</Badge>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {release?.qc_approved_at ? (
                            <div className="flex items-center gap-1 text-green-600">
                              <CheckCircle className="w-4 h-4" />
                              <span className="text-xs">Approved</span>
                            </div>
                          ) : (
                            <Badge variant="yellow" className="text-xs">Pending</Badge>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge variant={getStatusColor(release?.release_status || 'pending')}>
                            {release?.release_status || 'Not Initiated'}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          {!release ? (
                            <Button
                              size="sm"
                              onClick={() => initiateRelease(batch)}
                            >
                              Initiate Release
                            </Button>
                          ) : release.release_status === 'pending' ? (
                            <div className="flex gap-2">
                              {!release.qa_approved_at && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setSelectedBatch(batch);
                                    setReleaseAction('qa');
                                    setShowReleaseModal(true);
                                  }}
                                >
                                  QA Approve
                                </Button>
                              )}
                              {!release.qc_approved_at && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setSelectedBatch(batch);
                                    setReleaseAction('qc');
                                    setShowReleaseModal(true);
                                  }}
                                >
                                  QC Approve
                                </Button>
                              )}
                              {release.qa_approved_at && release.qc_approved_at && (
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    setSelectedBatch(batch);
                                    setReleaseAction('final');
                                    setShowReleaseModal(true);
                                  }}
                                >
                                  Release
                                </Button>
                              )}
                            </div>
                          ) : (
                            <Badge variant="green" className="flex items-center gap-1">
                              <Award className="w-3 h-3" />
                              {release.certificate_number}
                            </Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Releases */}
        {analytics?.recent_releases && analytics.recent_releases.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Recent Releases</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Batch Number
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Product
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Certificate
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Released At
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Released By
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {analytics.recent_releases.slice(0, 10).map((release: any) => (
                    <tr key={release.release_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-medium text-gray-900">{release.batch_number}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{release.product_name}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {release.certificate_number ? (
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-blue-600" />
                            <span className="text-sm font-medium text-blue-600">
                              {release.certificate_number}
                            </span>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-500">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {release.released_at
                          ? new Date(release.released_at).toLocaleString()
                          : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {release.released_by || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge variant={getStatusColor(release.release_status)}>
                          {release.release_status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Approval Modal */}
      <Modal
        isOpen={showReleaseModal}
        onClose={() => {
          setShowReleaseModal(false);
          setSelectedBatch(null);
          setReleaseAction(null);
          setRemarks('');
        }}
        title={
          releaseAction === 'qa'
            ? 'QA Approval'
            : releaseAction === 'qc'
            ? 'QC Approval'
            : 'Final Release'
        }
      >
        <div className="space-y-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-sm text-gray-700">
              <span className="font-medium">Batch:</span> {selectedBatch?.batch_number}
            </p>
            <p className="text-sm text-gray-700">
              <span className="font-medium">Product:</span> {selectedBatch?.product_name}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Remarks (Optional)
            </label>
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              rows={4}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Add any remarks or comments..."
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button onClick={handleApproval} className="flex-1">
              {releaseAction === 'final' ? 'Release Batch' : 'Approve'}
            </Button>
            <Button
              onClick={() => {
                setShowReleaseModal(false);
                setSelectedBatch(null);
                setReleaseAction(null);
                setRemarks('');
              }}
              variant="outline"
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ProductionReleaseAnalytics;
