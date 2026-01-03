import React, { useState, useEffect } from 'react';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import { Clock, Check, X, Eye, AlertTriangle, FileText } from 'lucide-react';
import { changeRequestService, ChangeRequest } from '../../services/changeRequestService';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

interface ChangeRequestListProps {
  onRefresh?: () => void;
}

const ChangeRequestList: React.FC<ChangeRequestListProps> = ({ onRefresh }) => {
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<ChangeRequest | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const { user } = useAuth();

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    fetchChangeRequests();
  }, [filterStatus]);

  const fetchChangeRequests = async () => {
    try {
      setLoading(true);
      const filters = filterStatus !== 'ALL' ? { status: filterStatus } : {};
      const response = await changeRequestService.getChangeRequests(filters);
      setChangeRequests(response.data);
    } catch (error) {
      console.error('Error fetching change requests:', error);
      toast.error('Failed to fetch change requests');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (changeRequest: ChangeRequest) => {
    if (!isAdmin) {
      toast.error('Only admins can approve change requests');
      return;
    }

    if (!window.confirm(`Are you sure you want to approve this ${changeRequest.request_type.toLowerCase()} request?`)) {
      return;
    }

    setProcessingId(changeRequest.change_id);
    try {
      await changeRequestService.approveChangeRequest(changeRequest.change_id);
      toast.success('Change request approved and applied successfully');
      fetchChangeRequests();
      if (onRefresh) onRefresh();
    } catch (error: any) {
      console.error('Error approving change request:', error);
      toast.error(error.response?.data?.message || 'Failed to approve change request');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (changeRequest: ChangeRequest) => {
    if (!isAdmin) {
      toast.error('Only admins can reject change requests');
      return;
    }

    const comments = prompt('Please provide a reason for rejection (optional):');
    if (comments === null) return; // User cancelled

    setProcessingId(changeRequest.change_id);
    try {
      await changeRequestService.rejectChangeRequest(changeRequest.change_id, comments || undefined);
      toast.success('Change request rejected');
      fetchChangeRequests();
    } catch (error: any) {
      console.error('Error rejecting change request:', error);
      toast.error(error.response?.data?.message || 'Failed to reject change request');
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <Badge variant="warning" className="flex items-center gap-1"><Clock className="h-3 w-3" />Pending</Badge>;
      case 'APPROVED':
        return <Badge variant="success" className="flex items-center gap-1"><Check className="h-3 w-3" />Approved</Badge>;
      case 'REJECTED':
        return <Badge variant="error" className="flex items-center gap-1"><X className="h-3 w-3" />Rejected</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const getRequestTypeBadge = (type: string) => {
    const variants = {
      'CREATE': 'success',
      'UPDATE': 'warning', 
      'DELETE': 'error'
    } as const;
    
    return <Badge variant={variants[type as keyof typeof variants] || 'neutral'}>{type}</Badge>;
  };

  const getPriorityBadge = (priority: string) => {
    const variants = {
      'LOW': 'neutral',
      'MEDIUM': 'warning',
      'HIGH': 'error', 
      'URGENT': 'error'
    } as const;
    
    return <Badge variant={variants[priority as keyof typeof variants] || 'neutral'}>{priority}</Badge>;
  };

  const ViewDetailsModal: React.FC<{ request: ChangeRequest; onClose: () => void }> = ({ request, onClose }) => {
    const formatted = changeRequestService.formatChangeRequestForDisplay(request);
    
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Change Request Details</h2>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <X className="h-6 w-6" />
            </button>
          </div>
          
          <div className="p-6 space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Request Type</label>
                <div>{getRequestTypeBadge(request.request_type)}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <div>{getStatusBadge(request.status)}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                <div>{getPriorityBadge(request.priority)}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Entity ID</label>
                <p className="text-gray-900">{request.entity_id || 'N/A'}</p>
              </div>
            </div>

            {/* Requestor Info */}
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Requested By</label>
                <p className="text-gray-900">{request.requested_by}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Requested At</label>
                <p className="text-gray-900">{formatted.formattedRequestedAt}</p>
              </div>
              {request.reviewed_by && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Reviewed By</label>
                    <p className="text-gray-900">{request.reviewed_by}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Reviewed At</label>
                    <p className="text-gray-900">{formatted.formattedReviewedAt}</p>
                  </div>
                </>
              )}
            </div>

            {/* Justification */}
            {request.justification && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Justification</label>
                <p className="text-gray-900 bg-gray-50 p-3 rounded-md">{request.justification}</p>
              </div>
            )}

            {/* Current Values */}
            {formatted.currentValues && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Current Values</label>
                <pre className="text-sm text-gray-900 bg-gray-50 p-3 rounded-md overflow-x-auto">
                  {JSON.stringify(formatted.currentValues, null, 2)}
                </pre>
              </div>
            )}

            {/* Requested Changes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Requested Changes</label>
              <pre className="text-sm text-gray-900 bg-blue-50 p-3 rounded-md overflow-x-auto">
                {JSON.stringify(formatted.requestedChanges, null, 2)}
              </pre>
            </div>

            {/* Admin Actions */}
            {isAdmin && request.status === 'PENDING' && (
              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <Button
                  variant="outline"
                  onClick={() => handleReject(request)}
                  disabled={processingId === request.change_id}
                  className="flex items-center gap-2"
                >
                  <X className="h-4 w-4" />
                  Reject
                </Button>
                <Button
                  onClick={() => handleApprove(request)}
                  disabled={processingId === request.change_id}
                  loading={processingId === request.change_id}
                  className="flex items-center gap-2"
                >
                  <Check className="h-4 w-4" />
                  Approve & Apply
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-gray-500">Loading change requests...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with filters */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Change Requests
        </h2>
        <div className="flex items-center space-x-4">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm"
          >
            <option value="ALL">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
          <Button variant="outline" size="sm" onClick={fetchChangeRequests}>
            Refresh
          </Button>
        </div>
      </div>

      {/* Change Requests List */}
      {changeRequests.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Change Requests</h3>
          <p className="text-gray-500">No change requests found matching your criteria.</p>
        </div>
      ) : (
        <div className="bg-white shadow-sm rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Entity</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Requested By</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {changeRequests.map((request) => {
                  const formatted = changeRequestService.formatChangeRequestForDisplay(request);
                  return (
                    <tr key={request.change_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getRequestTypeBadge(request.request_type)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {request.entity_id || 'New BOM'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(request.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getPriorityBadge(request.priority)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {request.requested_by}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatted.formattedRequestedAt}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedRequest(request);
                            setShowDetails(true);
                          }}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        
                        {isAdmin && request.status === 'PENDING' && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleApprove(request)}
                              disabled={processingId === request.change_id}
                              loading={processingId === request.change_id}
                              className="text-green-600 hover:text-green-800"
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleReject(request)}
                              disabled={processingId === request.change_id}
                              className="text-red-600 hover:text-red-800"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {showDetails && selectedRequest && (
        <ViewDetailsModal
          request={selectedRequest}
          onClose={() => {
            setShowDetails(false);
            setSelectedRequest(null);
          }}
        />
      )}
    </div>
  );
};

export default ChangeRequestList;