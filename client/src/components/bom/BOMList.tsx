import React, { useState } from 'react';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import { ChevronDown, ChevronRight, Trash2 } from 'lucide-react';
import { changeRequestService, BOMUpdateRequestData, BOMDeleteRequestData } from '../../services/changeRequestService';
import toast from 'react-hot-toast';

interface BOMListProps {
  boms: any[];
  onEdit: (bom: any) => void;
  onChangeRequestCreated?: () => void;
}

const BOMList: React.FC<BOMListProps> = ({ boms, onEdit, onChangeRequestCreated }) => {
  const [expandedBOMs, setExpandedBOMs] = useState<Set<string>>(new Set());
  const [isRequestingDelete, setIsRequestingDelete] = useState<string | null>(null);

  const toggleBOM = (bomId: string) => {
    const newExpanded = new Set(expandedBOMs);
    if (newExpanded.has(bomId)) {
      newExpanded.delete(bomId);
    } else {
      newExpanded.add(bomId);
    }
    setExpandedBOMs(newExpanded);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Active':
        return <Badge variant="success">ACTIVE</Badge>;
      case 'Inactive':
        return <Badge variant="error">INACTIVE</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const calculateTotalCost = (items: any[]) => {
    if (!items || !Array.isArray(items)) return 0;
    return items.reduce((sum, item) => {
      const unitCost = parseFloat(item.unit_cost) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (unitCost * quantity);
    }, 0);
  };

  const handleEditRequest = (bom: any) => {
    // Open the change request form instead of direct edit
    onEdit(bom);
  };

  const handleDeleteRequest = async (bom: any) => {
    if (!window.confirm(`Are you sure you want to request deletion of BOM ${bom.bom_id}? This will create a change request for admin approval.`)) {
      return;
    }

    setIsRequestingDelete(bom.bom_id);
    try {
      const justification = prompt('Please provide a reason for deleting this BOM:');
      
      if (justification === null) {
        return; // User cancelled
      }

      const deleteRequestData: BOMDeleteRequestData = {
        justification: justification || 'BOM deletion requested',
        priority: 'HIGH'
      };

      await changeRequestService.requestBOMDelete(bom.bom_id, deleteRequestData);
      
      toast.success(`Delete request submitted for BOM ${bom.bom_id}. Awaiting admin approval.`);
      
      if (onChangeRequestCreated) {
        onChangeRequestCreated();
      }
    } catch (error: any) {
      console.error('Error requesting BOM deletion:', error);
      toast.error(error.response?.data?.message || 'Failed to submit delete request');
    } finally {
      setIsRequestingDelete(null);
    }
  };

  return (
    <div className="space-y-4">
      {boms.map((bom) => {
        const isExpanded = expandedBOMs.has(bom.bom_id);
        const totalCost = calculateTotalCost(bom.bomitem || bom.items);
        
        return (
          <div key={bom.bom_id} className="border border-gray-200 rounded-lg overflow-hidden">
            {/* BOM Header */}
            <div className="bg-white p-4 hover:bg-gray-50 cursor-pointer" onClick={() => toggleBOM(bom.bom_id)}>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <button className="text-gray-400 hover:text-gray-600">
                    {isExpanded ? (
                      <ChevronDown className="h-5 w-5" />
                    ) : (
                      <ChevronRight className="h-5 w-5" />
                    )}
                  </button>
                  <div className="flex items-center space-x-6">
                    <div>
                      <div className="font-semibold text-black">{bom.bom_id} - {bom.finished_good?.product_name || 'Unknown Product'}</div>
                      <div className="text-sm text-gray-500">Version {bom.version} | Status: {bom.status}</div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-6">
                  <div className="text-right">
                    <div className="font-bold text-green-600">${totalCost.toFixed(2)}</div>
                    <div className="text-sm text-gray-500">Total Cost</div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-black">{getStatusBadge(bom.status)}</div>
                  </div>
                  <div className="flex items-center space-x-2" onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditRequest(bom)}
                      className="text-blue-600 hover:text-blue-800 border-blue-200 hover:bg-blue-50"
                      title="Submit Change Request"
                    >
                      Change Request
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteRequest(bom)}
                      className="text-red-600 hover:text-red-800"
                      disabled={isRequestingDelete === bom.bom_id}
                      loading={isRequestingDelete === bom.bom_id}
                      title="Request BOM Deletion (Change Request)"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* BOM Details - Expandable Content */}
            {isExpanded && (
              <div className="border-t border-gray-200 bg-gray-50">
                {/* Raw Materials Section */}
                {(bom.bomitem || bom.items) && (bom.bomitem || bom.items).length > 0 && (
                  <div className="p-4">
                    <div className="flex items-center space-x-2 mb-3">
                      <div className="w-6 h-6 bg-blue-100 rounded flex items-center justify-center">
                        <span className="text-blue-600 font-bold text-xs">RM</span>
                      </div>
                      <h4 className="font-medium text-black">Raw Materials ({(bom.bomitem || bom.items || []).length})</h4>
                    </div>
                    
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm border border-gray-300">
                        <thead className="bg-gray-100">
                          <tr>
                            <th className="px-4 py-2 text-left text-black border-b border-gray-300">MATERIAL</th>
                            <th className="px-4 py-2 text-left text-black border-b border-gray-300">QUANTITY</th>
                            <th className="px-4 py-2 text-left text-black border-b border-gray-300">UOM</th>
                            <th className="px-4 py-2 text-left text-black border-b border-gray-300">UNIT COST</th>
                            <th className="px-4 py-2 text-left text-black border-b border-gray-300">SCRAP %</th>
                            <th className="px-4 py-2 text-left text-black border-b border-gray-300">TOTAL COST</th>
                            <th className="px-4 py-2 text-left text-black border-b border-gray-300">STOCK STATUS</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(bom.bomitem || bom.items || []).map((item: any, idx: number) => {
                            const itemTotalCost = (parseFloat(item.unit_cost) || 0) * (parseFloat(item.quantity) || 0);
                            const totalWithScrap = item.quantity * (1 + (item.scrap_percent || 0)/100);
                            return (
                              <tr key={idx} className="border-b border-gray-200">
                                <td className="px-4 py-2 text-black">
                                  <div className="flex items-center space-x-2">
                                    <div className="w-4 h-4 bg-gray-300 rounded"></div>
                                    <span>{item.raw_material?.name || item.raw_material_description || item.raw_material_id}</span>
                                  </div>
                                </td>
                                <td className="px-4 py-2 text-black">
                                  {item.quantity}
                                  {item.scrap_percent > 0 && (
                                    <div className="text-xs text-gray-500">
                                      +{item.scrap_percent}% scrap = {totalWithScrap.toFixed(2)}
                                    </div>
                                  )}
                                </td>
                                <td className="px-4 py-2 text-black">{item.uom}</td>
                                <td className="px-4 py-2 text-black">${(item.unit_cost || 0).toFixed(2)}</td>
                                <td className="px-4 py-2 text-black">{item.scrap_percent || 0}%</td>
                                <td className="px-4 py-2 text-black font-medium">${itemTotalCost.toFixed(2)}</td>
                                <td className="px-4 py-2">
                                  <Badge variant="neutral">Unknown</Badge>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}



                {/* BOM Metadata */}
                <div className="p-4 border-t border-gray-200 bg-gray-100">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Created By:</span>
                      <div className="font-medium text-black">{bom.created_by}</div>
                    </div>
                    <div>
                      <span className="text-gray-600">Approved By:</span>
                      <div className="font-medium text-black">{bom.approved_by || 'Not Approved'}</div>
                    </div>
                    <div>
                      <span className="text-gray-600">Created At:</span>
                      <div className="font-medium text-black">{new Date(bom.created_at).toLocaleDateString()}</div>
                    </div>
                    <div>
                      <span className="text-gray-600">Items Count:</span>
                      <div className="font-medium text-black">{((bom.bomitem || bom.items)?.length || 0) + (bom.subAssemblies?.length || 0)} items</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
      
      {boms.length === 0 && (
        <div className="text-center py-8">
          <p className="text-gray-500">No BOMs found</p>
        </div>
      )}
    </div>
  );
};

export default BOMList;
