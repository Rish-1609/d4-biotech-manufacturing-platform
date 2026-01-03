import React, { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import { Supplier, SupplierPOC } from '../../services/supplierService';
import api from '../../services/api'; // Use configured api service

interface SupplierViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  supplier: Supplier | null;
  onEdit: () => void;
  onStatusToggle: (supplier: Supplier) => void;
  onDelete: () => void;
}

const SupplierViewModal: React.FC<SupplierViewModalProps> = ({
  isOpen,
  onClose,
  supplier,
  onEdit,
  onStatusToggle,
  onDelete,
}) => {
  const [pocs, setPocs] = useState<SupplierPOC[]>([]);
  const [hasGst, setHasGst] = useState(false);
  const [hasIso, setHasIso] = useState(false);

  useEffect(() => {
    if (!supplier) return;
    // Fetch POCs and file presence from backend
    (async () => {
      try {
        // Get token from localStorage or your auth context
        const token = localStorage.getItem('token');
        const res = await api.get(
          `/suppliers/${supplier.supplier_id}/pocs`,
          {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          }
        );
        setPocs(res.data.pocs || []);
        // Fetch file presence (or you can include this in supplier object)
        setHasGst(!!supplier.gst_certificate);
        setHasIso(!!supplier.iso_certificate);
      } catch {
        setPocs([]);
        setHasGst(false);
        setHasIso(false);
      }
    })();
  }, [supplier]);

  const handleDownload = async (type: 'gst' | 'iso') => {
    if (!supplier) return;
    const url = `/suppliers/${supplier.supplier_id}/${type}-certificate`;
    try {
      const res = await api.get(url, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.download = `${supplier.supplier_name}_${type}_certificate.pdf`;
      link.click();
    } catch {
      alert('Failed to download file');
    }
  };

  // Helper to get raw materials as a string
  const getRawMaterials = () => {
    if (!supplier?.rawMaterials || supplier.rawMaterials.length === 0) return '-';
    // Try to show names if available, else show IDs
    return supplier.rawMaterials
      .map((rm: any) => rm.rawMaterial?.name || rm.raw_material_id)
      .filter(Boolean)
      .join(', ');
  };

  if (!supplier) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Supplier Details" size="lg">
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="font-semibold text-gray-700">Supplier Name</div>
            <div className="text-gray-900">{supplier.supplier_name}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Category</div>
            <div className="text-gray-900">{supplier.category}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Email</div>
            <div className="text-gray-900">{supplier.email || '-'}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Phone</div>
            <div className="text-gray-900">{supplier.phone || '-'}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Contact Person</div>
            <div className="text-gray-900">{supplier.contact_person || '-'}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Address</div>
            <div className="text-gray-900">{supplier.address || '-'}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Status</div>
            <div>
              {supplier.status === 'ACTIVE' && <Badge variant="success">Active</Badge>}
              {supplier.status === 'BLOCKED' && <Badge variant="error">Blocked</Badge>}
              {supplier.status === 'PENDING' && <Badge variant="warning">Pending</Badge>}
            </div>
          </div>
        </div>
        <div className="border-t pt-4">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Performance Metrics</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-gray-50 p-4 rounded-lg">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary-600">{supplier.rating?.toFixed(1)}</div>
              <div className="text-sm text-gray-600">Rating</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-success-600">{supplier.on_time_delivery}%</div>
              <div className="text-sm text-gray-600">On-time Delivery</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-secondary-600">{supplier.quality_score}%</div>
              <div className="text-sm text-gray-600">Quality Score</div>
            </div>
          </div>
        </div>
        <div className="border-t pt-4">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Point(s) of Contact</h3>
          {pocs.length === 0 ? (
            <div className="text-black">No POC details available.</div>
          ) : (
            <div className="space-y-2">
              {pocs.map((poc, idx) => (
                <div key={idx} className="bg-gray-50 rounded p-2 flex flex-col md:flex-row md:items-center md:space-x-6">
                  <div className="text-black"><span className="font-semibold">Name:</span> {poc.name}</div>
                  <div className="text-black"><span className="font-semibold">Email:</span> {poc.email}</div>
                  <div className="text-black"><span className="font-semibold">Phone:</span> {poc.phone}</div>
                  <div className="text-black"><span className="font-semibold">Designation:</span> {poc.designation}</div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="border-t pt-4">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Documents</h3>
          <div className="flex flex-col space-y-2">
            <div>
              GST Certificate:{' '}
              {hasGst ? (
                <Button size="sm" variant="outline" onClick={() => handleDownload('gst')}>
                  Download GST PDF
                </Button>
              ) : (
                <span className="text-gray-500">Not uploaded</span>
              )}
            </div>
            <div>
              ISO Certificate:{' '}
              {hasIso ? (
                <Button size="sm" variant="outline" onClick={() => handleDownload('iso')}>
                  Download ISO PDF
                </Button>
              ) : (
                <span className="text-gray-500">Not uploaded</span>
              )}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <span className="font-medium">Category</span>: {supplier?.category || '-'}
          </div>
          {/* Add Raw Materials/Products row */}
          <div>
            <span className="font-medium">Raw Materials</span>: {getRawMaterials()}
          </div>
        </div>
      </div>
      <div className="flex justify-end space-x-3 pt-6 text-black">
        <Button
          type="button"
          variant={supplier.status === 'ACTIVE' ? 'outline' : 'success'}
          onClick={() => onStatusToggle(supplier)}
        >
          {supplier.status === 'ACTIVE' ? 'Block' : 'Activate'}
        </Button>
        <Button type="button" onClick={onEdit}>
          Edit
        </Button>
        <Button type="button" variant="danger" onClick={onDelete}>
          Delete
          </Button>
      </div>
    </Modal>
  );
};

export default SupplierViewModal;
