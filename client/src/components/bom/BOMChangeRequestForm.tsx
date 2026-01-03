import React, { useState, useEffect } from 'react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { ArrowRight, AlertCircle, FileText, Plus, Minus, Edit, Package, Settings } from 'lucide-react';
import { changeRequestService, BOMUpdateRequestData } from '../../services/changeRequestService';
import toast from 'react-hot-toast';

interface BOMChangeRequestFormProps {
  bom: any;
  onSubmit: () => void;
  onCancel: () => void;
}

const BOMChangeRequestForm: React.FC<BOMChangeRequestFormProps> = ({ bom, onSubmit, onCancel }) => {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('header');
  
  // Change request metadata
  const [changeCategory, setChangeCategory] = useState('MATERIAL_CHANGE');
  const [changeReason, setChangeReason] = useState('');
  const [changePriority, setChangePriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');
  
  // BOM Header changes
  const [headerChanges, setHeaderChanges] = useState({
    version: bom?.version || '',
    status: bom?.status || '',
    approved_by: bom?.approved_by || '',
    finished_good_id: bom?.finished_good_id || ''
  });

  // BOM Items - Initialize with existing items
  const [bomItems, setBomItems] = useState<any[]>([]);
  const [packingMaterials, setPackingMaterials] = useState<any[]>([]);
  const [subAssemblies, setSubAssemblies] = useState<any[]>([]);

  useEffect(() => {
    // Initialize with existing BOM data
    if (bom) {
      setBomItems((bom.bomitem || bom.items)?.map((item: any) => ({
        ...item,
        isExisting: true,
        isModified: false,
        action: 'KEEP' // KEEP, MODIFY, REMOVE, ADD
      })) || []);
      
      setPackingMaterials(bom.packingMaterials?.map((pm: any) => ({
        ...pm,
        isExisting: true,
        isModified: false,
        action: 'KEEP'
      })) || []);
      
      setSubAssemblies(bom.subAssemblies?.map((sa: any) => ({
        ...sa,
        isExisting: true,
        isModified: false,
        action: 'KEEP'
      })) || []);
    }
  }, [bom]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!changeReason.trim()) {
      toast.error('Please provide a reason for the change request');
      return;
    }

    // Prepare the requested changes
    const requested_changes: any = {};
    
    // Check for header changes
    if (headerChanges.version !== bom.version) {
      requested_changes.version = headerChanges.version;
    }
    if (headerChanges.status !== bom.status) {
      requested_changes.status = headerChanges.status;
    }
    if (headerChanges.approved_by !== bom.approved_by) {
      requested_changes.approved_by = headerChanges.approved_by;
    }

    // Check for BOM items changes
    const modifiedItems = bomItems.filter(item => item.isModified || item.action !== 'KEEP');
    if (modifiedItems.length > 0) {
      requested_changes.items = modifiedItems.map(item => ({
        action: item.action,
        bom_item_id: item.bom_item_id,
        raw_material_id: item.raw_material_id,
        raw_material_description: item.raw_material_description,
        quantity: item.quantity,
        uom: item.uom,
        unit_cost: item.unit_cost,
        scrap_percent: item.scrap_percent
      }));
    }

    // Check for packing materials changes
    const modifiedPackingMaterials = packingMaterials.filter(pm => pm.isModified || pm.action !== 'KEEP');
    if (modifiedPackingMaterials.length > 0) {
      requested_changes.packingMaterials = modifiedPackingMaterials;
    }

    // Check for sub-assemblies changes
    const modifiedSubAssemblies = subAssemblies.filter(sa => sa.isModified || sa.action !== 'KEEP');
    if (modifiedSubAssemblies.length > 0) {
      requested_changes.subAssemblies = modifiedSubAssemblies;
    }

    // Add change metadata
    requested_changes.changeCategory = changeCategory;

    // Check if there are any changes
    if (Object.keys(requested_changes).filter(key => key !== 'changeCategory').length === 0) {
      toast.error('No changes detected. Please modify at least one field.');
      return;
    }

    setLoading(true);
    try {
      const updateRequestData: BOMUpdateRequestData = {
        requested_changes,
        justification: changeReason,
        priority: changePriority
      };

      await changeRequestService.requestBOMUpdate(bom.bom_id, updateRequestData);
      toast.success(`Change request submitted for BOM ${bom.bom_id}. Awaiting admin approval.`);
      onSubmit();
    } catch (error: any) {
      console.error('Error submitting BOM change request:', error);
      toast.error(error.response?.data?.message || 'Failed to submit change request');
    } finally {
      setLoading(false);
    }
  };

  // Helper functions for managing BOM items
  const updateBomItem = (index: number, field: string, value: any) => {
    const updated = [...bomItems];
    updated[index] = { 
      ...updated[index], 
      [field]: value, 
      isModified: true,
      action: updated[index].action === 'KEEP' ? 'MODIFY' : updated[index].action
    };
    setBomItems(updated);
  };

  const addBomItem = () => {
    setBomItems([...bomItems, {
      bom_item_id: `new_${Date.now()}`,
      raw_material_id: '',
      raw_material_description: '',
      quantity: 0,
      uom: 'KG',
      unit_cost: 0,
      scrap_percent: 0,
      isExisting: false,
      isModified: false,
      action: 'ADD'
    }]);
  };

  const removeBomItem = (index: number) => {
    const updated = [...bomItems];
    if (updated[index].isExisting) {
      updated[index].action = 'REMOVE';
      updated[index].isModified = true;
    } else {
      updated.splice(index, 1);
    }
    setBomItems(updated);
  };

  // Helper functions for packing materials
  const updatePackingMaterial = (index: number, field: string, value: any) => {
    const updated = [...packingMaterials];
    updated[index] = { 
      ...updated[index], 
      [field]: value, 
      isModified: true,
      action: updated[index].action === 'KEEP' ? 'MODIFY' : updated[index].action
    };
    setPackingMaterials(updated);
  };

  const addPackingMaterial = () => {
    setPackingMaterials([...packingMaterials, {
      bom_packing_id: `new_${Date.now()}`,
      material_type: 'INTERNAL',
      material_name: '',
      material_description: '',
      quantity: 0,
      uom: 'PCS',
      unit_cost: 0,
      supplier_name: '',
      isExisting: false,
      isModified: false,
      action: 'ADD'
    }]);
  };

  const removePackingMaterial = (index: number) => {
    const updated = [...packingMaterials];
    if (updated[index].isExisting) {
      updated[index].action = 'REMOVE';
      updated[index].isModified = true;
    } else {
      updated.splice(index, 1);
    }
    setPackingMaterials(updated);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header Information */}
      <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
        <div className="flex items-center gap-2 mb-3">
          <FileText className="h-5 w-5 text-blue-600" />
          <h3 className="text-lg font-medium text-blue-900">Request BOM Changes</h3>
        </div>
        <p className="text-blue-800 text-sm">
          Submit a change request to modify BOM <strong>{bom?.bom_id}</strong> - {bom?.finished_good?.product_name}. 
          All changes require admin approval before being applied.
        </p>
      </div>

      {/* Change Request Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Change Category <span className="text-red-500">*</span>
            </label>
            <select
              value={changeCategory}
              onChange={(e) => setChangeCategory(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="MATERIAL_CHANGE">Material Modification</option>
              <option value="VERSION_CHANGE">Version Update</option>
              <option value="STATUS_CHANGE">Status Change</option>
              <option value="QUANTITY_CHANGE">Quantity Adjustment</option>
              <option value="COST_CHANGE">Cost Optimization</option>
              <option value="APPROVAL_CHANGE">Approval Update</option>
              <option value="PACKING_CHANGE">Packing Material Change</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Change Priority
            </label>
            <select
              value={changePriority}
              onChange={(e) => setChangePriority(e.target.value as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT')}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Change Reason <span className="text-red-500">*</span>
          </label>
          <textarea
            value={changeReason}
            onChange={(e) => setChangeReason(e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            rows={6}
            placeholder="Describe the reason for this change..."
            required
          />
        </div>
      </div>

      {/* Tabs for different sections */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {[
            { key: 'header', label: 'BOM Details', icon: FileText },
            { key: 'materials', label: `Materials (${bomItems.filter(item => item.action !== 'REMOVE').length})`, icon: Package },
            { key: 'packing', label: `Packing (${packingMaterials.filter(pm => pm.action !== 'REMOVE').length})`, icon: Package }
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === key
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* BOM Header Details Tab */}
      {activeTab === 'header' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Current Values */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Current Values
              </h4>
              <div className="space-y-2 text-sm">
                <div><strong>BOM ID:</strong> {bom?.bom_id}</div>
                <div><strong>Product:</strong> {bom?.finished_good?.product_name}</div>
                <div><strong>Version:</strong> {bom?.version}</div>
                <div><strong>Status:</strong> {bom?.status}</div>
                <div><strong>Approved By:</strong> {bom?.approved_by || 'Not approved'}</div>
                <div><strong>Created By:</strong> {bom?.created_by}</div>
                <div><strong>Created:</strong> {bom?.created_at ? new Date(bom.created_at).toLocaleDateString() : 'N/A'}</div>
              </div>
            </div>

            {/* Proposed Changes */}
            <div className="bg-green-50 p-4 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                <Edit className="h-4 w-4" />
                Proposed Changes
              </h4>
              <div className="space-y-3">
                <Input
                  label="Version"
                  value={headerChanges.version}
                  onChange={(e) => setHeaderChanges({ ...headerChanges, version: e.target.value })}
                  placeholder="e.g., 1.1, 2.0"
                />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select
                    value={headerChanges.status}
                    onChange={(e) => setHeaderChanges({ ...headerChanges, status: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Draft">Draft</option>
                  </select>
                </div>
                <Input
                  label="Approved By"
                  value={headerChanges.approved_by}
                  onChange={(e) => setHeaderChanges({ ...headerChanges, approved_by: e.target.value })}
                  placeholder="Approver name/email"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BOM Materials Tab */}
      {activeTab === 'materials' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-gray-900 flex items-center gap-2">
              <Package className="h-4 w-4" />
              BOM Materials ({bomItems.filter(item => item.action !== 'REMOVE').length} items)
            </h4>
            <Button type="button" variant="outline" size="sm" onClick={addBomItem} className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add Material
            </Button>
          </div>

          <div className="space-y-3">
            {bomItems.map((item, index) => (
              <div 
                key={item.bom_item_id || index} 
                className={`p-4 rounded-lg border ${
                  item.action === 'REMOVE' ? 'bg-red-50 border-red-200 opacity-75' :
                  item.action === 'ADD' ? 'bg-green-50 border-green-200' :
                  item.isModified ? 'bg-yellow-50 border-yellow-200' :
                  'bg-gray-50 border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <h5 className="font-medium text-gray-900">
                      {item.isExisting ? 'Existing Material' : 'New Material'} #{index + 1}
                    </h5>
                    {item.action !== 'KEEP' && (
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        item.action === 'ADD' ? 'bg-green-100 text-green-700' :
                        item.action === 'MODIFY' ? 'bg-yellow-100 text-yellow-700' :
                        item.action === 'REMOVE' ? 'bg-red-100 text-red-700' : ''
                      }`}>
                        {item.action}
                      </span>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeBomItem(index)}
                    className="text-red-600 hover:text-red-800"
                    disabled={item.action === 'REMOVE'}
                  >
                    <Minus className="h-4 w-4" />
                    {item.action === 'REMOVE' ? 'Removed' : 'Remove'}
                  </Button>
                </div>
                
                {item.action !== 'REMOVE' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
                    <Input
                      label="Material ID"
                      value={item.raw_material_id || ''}
                      onChange={(e) => updateBomItem(index, 'raw_material_id', e.target.value)}
                      placeholder="Material ID"
                      disabled={item.action === 'REMOVE'}
                    />
                    <Input
                      label="Description"
                      value={item.raw_material_description || ''}
                      onChange={(e) => updateBomItem(index, 'raw_material_description', e.target.value)}
                      placeholder="Material description"
                      disabled={item.action === 'REMOVE'}
                    />
                    <Input
                      label="Quantity"
                      type="number"
                      step="0.01"
                      value={item.quantity || 0}
                      onChange={(e) => updateBomItem(index, 'quantity', parseFloat(e.target.value) || 0)}
                      placeholder="0"
                      disabled={item.action === 'REMOVE'}
                    />
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">UOM</label>
                      <select
                        value={item.uom || 'KG'}
                        onChange={(e) => updateBomItem(index, 'uom', e.target.value)}
                        className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        disabled={item.action === 'REMOVE'}
                      >
                        <option value="KG">KG</option>
                        <option value="PCS">PCS</option>
                        <option value="LTR">LTR</option>
                        <option value="MTR">MTR</option>
                      </select>
                    </div>
                    <Input
                      label="Unit Cost"
                      type="number"
                      step="0.01"
                      value={item.unit_cost || 0}
                      onChange={(e) => updateBomItem(index, 'unit_cost', parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      disabled={item.action === 'REMOVE'}
                    />
                    <Input
                      label="Scrap %"
                      type="number"
                      step="0.1"
                      value={item.scrap_percent || 0}
                      onChange={(e) => updateBomItem(index, 'scrap_percent', parseFloat(e.target.value) || 0)}
                      placeholder="0.0"
                      disabled={item.action === 'REMOVE'}
                    />
                  </div>
                )}
                
                {item.isExisting && item.raw_material && (
                  <div className="mt-2 p-2 bg-white rounded text-xs text-gray-600">
                    <strong>Current:</strong> {item.raw_material.name} | Category: {item.raw_material.category} | Type: {item.raw_material.type}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Packing Materials Tab */}
      {activeTab === 'packing' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-gray-900 flex items-center gap-2">
              <Package className="h-4 w-4" />
              Packing Materials ({packingMaterials.filter(pm => pm.action !== 'REMOVE').length} items)
            </h4>
            <Button type="button" variant="outline" size="sm" onClick={addPackingMaterial} className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add Packing Material
            </Button>
          </div>

          <div className="space-y-3">
            {packingMaterials.map((material, index) => (
              <div 
                key={material.bom_packing_id || index} 
                className={`p-4 rounded-lg border ${
                  material.action === 'REMOVE' ? 'bg-red-50 border-red-200 opacity-75' :
                  material.action === 'ADD' ? 'bg-green-50 border-green-200' :
                  material.isModified ? 'bg-yellow-50 border-yellow-200' :
                  'bg-gray-50 border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <h5 className="font-medium text-gray-900">
                      {material.isExisting ? 'Existing Packing Material' : 'New Packing Material'} #{index + 1}
                    </h5>
                    {material.action !== 'KEEP' && (
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        material.action === 'ADD' ? 'bg-green-100 text-green-700' :
                        material.action === 'MODIFY' ? 'bg-yellow-100 text-yellow-700' :
                        material.action === 'REMOVE' ? 'bg-red-100 text-red-700' : ''
                      }`}>
                        {material.action}
                      </span>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removePackingMaterial(index)}
                    className="text-red-600 hover:text-red-800"
                    disabled={material.action === 'REMOVE'}
                  >
                    <Minus className="h-4 w-4" />
                    {material.action === 'REMOVE' ? 'Removed' : 'Remove'}
                  </Button>
                </div>
                
                {material.action !== 'REMOVE' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                      <select
                        value={material.material_type || 'INTERNAL'}
                        onChange={(e) => updatePackingMaterial(index, 'material_type', e.target.value)}
                        className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        disabled={material.action === 'REMOVE'}
                      >
                        <option value="INTERNAL">Internal</option>
                        <option value="EXTERNAL">External</option>
                      </select>
                    </div>
                    <Input
                      label="Material Name"
                      value={material.material_name || ''}
                      onChange={(e) => updatePackingMaterial(index, 'material_name', e.target.value)}
                      placeholder="Packing material name"
                      disabled={material.action === 'REMOVE'}
                    />
                    <Input
                      label="Quantity"
                      type="number"
                      step="0.01"
                      value={material.quantity || 0}
                      onChange={(e) => updatePackingMaterial(index, 'quantity', parseFloat(e.target.value) || 0)}
                      placeholder="0"
                      disabled={material.action === 'REMOVE'}
                    />
                    <Input
                      label="Unit Cost"
                      type="number"
                      step="0.01"
                      value={material.unit_cost || 0}
                      onChange={(e) => updatePackingMaterial(index, 'unit_cost', parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      disabled={material.action === 'REMOVE'}
                    />
                    <Input
                      label="Supplier"
                      value={material.supplier_name || ''}
                      onChange={(e) => updatePackingMaterial(index, 'supplier_name', e.target.value)}
                      placeholder="Supplier name"
                      disabled={material.action === 'REMOVE'}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Warning Message */}
      <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
        <div className="flex items-start gap-2">
          <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
          <div>
            <h4 className="font-medium text-amber-900">Important Notice</h4>
            <p className="text-amber-800 text-sm mt-1">
              This change request will be submitted for admin review. The BOM will not be modified 
              until an administrator approves the request. You will be notified of the decision.
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" loading={loading} disabled={loading} className="flex items-center gap-2">
          <ArrowRight className="h-4 w-4" />
          Submit Change Request
        </Button>
      </div>
    </form>
  );
};

export default BOMChangeRequestForm;