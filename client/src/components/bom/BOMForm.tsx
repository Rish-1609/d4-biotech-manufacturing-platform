import React, { useState, useEffect } from 'react';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';

const statusOptions = [
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' }
];

interface BOMFormProps {
  initialData?: any;
  onSubmit: (data: any) => void;
  rawMaterials: any[];
  subBOMs?: any[];
}

const BOMForm: React.FC<BOMFormProps> = ({ initialData, onSubmit, rawMaterials }) => {
  const [form, setForm] = useState({
    product_name: '',
    version: '1.0',
    status: 'Active',
    created_by: 'system',
    approved_by: '',
    items: [] as any[],
    packingMaterials: [] as any[],
  });

  const [material, setMaterial] = useState({
    raw_material_id: '',
    quantity: '',
    unit_cost: '',
    scrap_percent: '',
    uom: '',
    raw_material_description: '',
  });

  // Initialize form data
  useEffect(() => {
    if (initialData) {
      setForm({
        product_name: initialData.finished_good?.product_name || '',
        version: initialData.version || '1.0',
        status: initialData.status || 'Active',
        created_by: initialData.created_by || 'system',
        approved_by: initialData.approved_by || '',
        items: initialData.items || [],
        packingMaterials: initialData.packingMaterials || [],
      });
    }
  }, [initialData]);

  const handleAddMaterial = () => {
    if (!material.raw_material_id || !material.quantity || !material.uom) {
      alert('Please fill required fields');
      return;
    }

    const selectedMaterial = rawMaterials.find((rm: any) => rm.value === material.raw_material_id);
    
    setForm(f => ({
      ...f,
      items: [
        ...f.items,
        {
          raw_material_id: material.raw_material_id,
          raw_material_description: selectedMaterial?.label || '',
          quantity: Number(material.quantity),
          uom: material.uom,
          unit_cost: material.unit_cost ? Number(material.unit_cost) : 0,
          scrap_percent: material.scrap_percent ? Number(material.scrap_percent) : 0
        }
      ]
    }));
    
    setMaterial({
      raw_material_id: '',
      quantity: '',
      unit_cost: '',
      scrap_percent: '',
      uom: '',
      raw_material_description: '',
    });
  };

  const handleSubmit = (e: any) => {
    e.preventDefault();
    if (!form.product_name) {
      alert('Product name is required');
      return;
    }
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Basic Information */}
      <div className="mb-6 p-6 rounded-lg bg-gray-50 border border-gray-200">
        <div className="font-semibold mb-4 text-black text-lg">Basic Information</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input 
            label="Product Name *" 
            value={form.product_name} 
            onChange={e => setForm(f => ({ ...f, product_name: e.target.value }))} 
            required 
          />
          <Input 
            label="Version" 
            value={form.version} 
            onChange={e => setForm(f => ({ ...f, version: e.target.value }))} 
          />
          <Select 
            label="Status" 
            value={form.status} 
            onChange={e => setForm(f => ({ ...f, status: e.target.value }))} 
            options={statusOptions} 
          />
          <Input 
            label="Created By" 
            value={form.created_by} 
            onChange={e => setForm(f => ({ ...f, created_by: e.target.value }))} 
          />
          <Input 
            label="Approved By" 
            value={form.approved_by} 
            onChange={e => setForm(f => ({ ...f, approved_by: e.target.value }))} 
          />
        </div>
      </div>

      {/* Materials */}
      <div className="mb-6 p-6 rounded-lg bg-gray-50 border border-gray-200">
        <div className="font-semibold mb-4 text-black text-lg">Materials</div>
        <div className="grid grid-cols-1 md:grid-cols-6 gap-2 mb-4">
          <Select 
            label="Select Material" 
            value={material.raw_material_id} 
            onChange={e => setMaterial(m => ({ ...m, raw_material_id: e.target.value }))} 
            options={[
              { value: '', label: 'Select Material' },
              ...rawMaterials
            ]} 
          />
          <Input 
            label="Quantity *" 
            type="number" 
            value={material.quantity} 
            onChange={e => setMaterial(m => ({ ...m, quantity: e.target.value }))} 
          />
          <Input 
            label="Unit Cost" 
            type="number"
            value={material.unit_cost} 
            onChange={e => setMaterial(m => ({ ...m, unit_cost: e.target.value }))} 
          />
          <Input 
            label="Scrap %" 
            type="number"
            value={material.scrap_percent} 
            onChange={e => setMaterial(m => ({ ...m, scrap_percent: e.target.value }))} 
          />
          <Input 
            label="UOM *" 
            value={material.uom} 
            onChange={e => setMaterial(m => ({ ...m, uom: e.target.value }))} 
            placeholder="kg, pcs, etc."
          />
          <Button 
            type="button" 
            onClick={handleAddMaterial} 
            className="mt-6 bg-green-600 hover:bg-green-700"
          >
            + Add
          </Button>
        </div>

        {/* Materials List */}
        {form.items.length > 0 && (
          <div className="mt-4">
            <h4 className="font-medium mb-2">Added Materials:</h4>
            <div className="space-y-2">
              {form.items.map((item: any, idx: number) => (
                <div key={idx} className="flex justify-between items-center p-2 bg-white rounded border">
                  <span>{item.raw_material_description} - {item.quantity} {item.uom}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setForm(f => ({ 
                      ...f, 
                      items: f.items.filter((_, i) => i !== idx) 
                    }))}
                    className="text-red-600"
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => window.history.back()}>
          Cancel
        </Button>
        <Button type="submit" className="bg-green-600 hover:bg-green-700">
          Create BOM
        </Button>
      </div>
    </form>
  );
};

export default BOMForm;