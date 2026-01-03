import React from 'react';
import Modal from '../ui/Modal';
import Badge from '../ui/Badge';
import { StockItem } from '../../services/stockService';

interface ViewStockModalProps {
  isOpen: boolean;
  onClose: () => void;
  stockItem: StockItem | null;
}

const ViewStockModal: React.FC<ViewStockModalProps> = ({
  isOpen,
  onClose,
  stockItem,
}) => {
  if (!stockItem) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Stock Item Details" size="lg">
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="font-semibold text-gray-700">Item ID</div>
            <div className="text-gray-900">{stockItem.item_id}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Item Name</div>
            <div className="text-gray-900">{stockItem.raw_material.name}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Category</div>
            <div className="text-gray-900">{stockItem.category}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Type</div>
            <div className="text-gray-900">{stockItem.type}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Supplier Name</div>
            <div className="text-gray-900">{stockItem.supplier_name}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">MOQ</div>
            <div className="text-gray-900">{stockItem.moq}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">UOM</div>
            <div className="text-gray-900">{stockItem.uom}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Lead Time</div>
            <div className="text-gray-900">{stockItem.lead_time !== undefined && stockItem.lead_time !== null ? `${stockItem.lead_time} days` : '-'}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Specification</div>
            <div className="text-gray-900">{stockItem.specification}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Image</div>
            <div className="text-gray-900">
              {stockItem.image ? (
                <img src={stockItem.image} alt="Stock" className="w-16 h-16 object-cover rounded" />
              ) : (
                <span className="text-gray-400">-</span>
              )}
            </div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Warehouse</div>
            <div className="text-gray-900">{stockItem.warehouse.name}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Batch No</div>
            <div className="text-gray-900">{stockItem.batch_no}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Expiry</div>
            <div className="text-gray-900">{stockItem.expiry ? stockItem.expiry.substring(0, 10) : '-'}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Min Level</div>
            <div className="text-gray-900">{stockItem.minimum_level}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Max Level</div>
            <div className="text-gray-900">{stockItem.maximum_level}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-700">Rate</div>
            <div className="text-gray-900">{stockItem.rate}</div>
          </div>
        </div>
        <div className="border-t pt-4">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Stock Metrics</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-gray-50 p-4 rounded-lg">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary-600">{stockItem.live_stock}</div>
              <div className="text-sm text-gray-600">Live Stock</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-warning-600">{stockItem.minimum_level}</div>
              <div className="text-sm text-gray-600">Min Level</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-secondary-600">{stockItem.maximum_level}</div>
              <div className="text-sm text-gray-600">Max Level</div>
            </div>
          </div>
        </div>
        <div className="border-t pt-4">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Status</h3>
          <div>
            {stockItem.live_stock === 0 ? (
              <Badge variant="error">Out of Stock</Badge>
            ) : stockItem.live_stock <= stockItem.minimum_level ? (
              <Badge variant="warning">Low Stock</Badge>
            ) : (
              <Badge variant="success">In Stock</Badge>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default ViewStockModal;
