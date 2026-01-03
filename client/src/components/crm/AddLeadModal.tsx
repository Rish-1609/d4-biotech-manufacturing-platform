import React, { useState, useEffect, useRef } from 'react';
import { Plus, ChevronDown } from 'lucide-react';
// Removed react-window import to avoid export error
import { Lead, LeadProduct } from '../../services/leadsService';
import { productsService, Product } from '../../services/productsService';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';

interface AddLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (lead: Lead) => void;
  products: Product[];
}

const PRODUCT_BATCH_SIZE = 50;

const AddLeadModal: React.FC<AddLeadModalProps> = ({ isOpen, onClose, onSubmit, products }) => {
  const [formData, setFormData] = useState<Partial<Lead>>({
    company_name: '',
    contact_person: '',
    email: '',
    phone: '',
    title: '',
    industry: '',
    company_size: 'SME',
    lead_source: 'Website',
    interest_level: 'Medium',
    expected_budget_min: 0,
    expected_budget_max: 0,
    interest_timeline: 'THIS_QUARTER',
    notes: '',
    products: []
  });

  const [productRows, setProductRows] = useState([{
    product_id: '',
    product_name: '',
    product_type: '',
    quantity: 1,
    unit_price: 0,
    discount_percent: 0,
    total_amount: 0
  }]);

  // Virtualized product dropdown states (simplified without react-window)
  const [visibleProducts, setVisibleProducts] = useState<Product[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [productBatch, setProductBatch] = useState(PRODUCT_BATCH_SIZE);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedProductIndex, setSelectedProductIndex] = useState<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Filter and batch products for dropdown
    const filtered = productSearch
      ? products.filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase()) || p.sku.toLowerCase().includes(productSearch.toLowerCase()))
      : products;
    setVisibleProducts(filtered.slice(0, productBatch));
  }, [products, productSearch, productBatch]);

  const handleProductDropdownScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.target as HTMLDivElement;
    if (target.scrollTop + target.clientHeight >= target.scrollHeight - 10) {
      setProductBatch(batch => batch + PRODUCT_BATCH_SIZE);
    }
  };

  const handleProductSelect = (rowIndex: number, product: Product) => {
    console.log('Selecting product:', product.name, 'for row:', rowIndex);
    console.log('Before update - productRows:', productRows);
    
    // Update all fields in a single state update to avoid timing issues
    const newRows = [...productRows];
    newRows[rowIndex] = {
      ...newRows[rowIndex],
      product_id: product.id,
      product_name: product.name,
      product_type: product.product_type
    };
    
    console.log('Updated rows:', newRows);
    setProductRows(newRows);
    
    // Close dropdown and reset search after a brief delay to ensure state is updated
    setTimeout(() => {
      setIsDropdownOpen(false);
      setSelectedProductIndex(null);
      setProductSearch('');
      console.log('Dropdown closed, selectedProductIndex reset');
    }, 50);
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.company_name && formData.contact_person && formData.email) {
      // Filter out empty product rows and calculate totals
      const validProducts = productRows
        .filter(row => row.product_name && row.quantity > 0)
        .map(row => ({
          ...row,
          total_amount: row.quantity * row.unit_price * (1 - row.discount_percent / 100)
        }));

      const leadData = {
        ...formData,
        products: validProducts
      } as Lead;

      onSubmit(leadData);
    }
  };

  const addProductRow = () => {
    setProductRows([...productRows, {
      product_id: '',
      product_name: '',
      product_type: '',
      quantity: 1,
      unit_price: 0,
      discount_percent: 0,
      total_amount: 0
    }]);
  };

  const updateProductRow = (index: number, field: string, value: any) => {
    console.log(`Updating row ${index}, field ${field}, value:`, value);
    
    const newRows = [...productRows];
    newRows[index] = { ...newRows[index], [field]: value };
    
    // Calculate total amount
    if (field === 'quantity' || field === 'unit_price' || field === 'discount_percent') {
      const quantity = field === 'quantity' ? value : newRows[index].quantity;
      const unitPrice = field === 'unit_price' ? value : newRows[index].unit_price;
      const discount = field === 'discount_percent' ? value : newRows[index].discount_percent;
      
      newRows[index].total_amount = quantity * unitPrice * (1 - discount / 100);
    }
    
    console.log('Updated rows:', newRows);
    setProductRows(newRows);
  };

  const removeProductRow = (index: number) => {
    setProductRows(productRows.filter((_, i) => i !== index));
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create New Lead">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Company Name *
            </label>
            <Input
              required
              value={formData.company_name}
              onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Contact Person *
            </label>
            <Input
              required
              value={formData.contact_person}
              onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email *
            </label>
            <Input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone
            </label>
            <Input
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Title
            </label>
            <Input
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Industry
            </label>
            <Input
              value={formData.industry}
              onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Company Size
            </label>
            <Select
              value={formData.company_size}
              onChange={(e) => setFormData({ ...formData, company_size: e.target.value })}
            >
              <option value="SME">SME</option>
              <option value="Enterprise">Enterprise</option>
              <option value="Startup">Startup</option>
            </Select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Lead Source
            </label>
            <Select
              value={formData.lead_source}
              onChange={(e) => setFormData({ ...formData, lead_source: e.target.value })}
            >
              <option value="Website">Website</option>
              <option value="Referral">Referral</option>
              <option value="Social Media">Social Media</option>
              <option value="Cold Call">Cold Call</option>
            </Select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Interest Level
            </label>
            <Select
              value={formData.interest_level}
              onChange={(e) => setFormData({ ...formData, interest_level: e.target.value })}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Very High">Very High</option>
            </Select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Interest Timeline
            </label>
            <Select
              value={formData.interest_timeline}
              onChange={(e) => setFormData({ ...formData, interest_timeline: e.target.value })}
            >
              <option value="IMMEDIATE">Immediate</option>
              <option value="THIS_QUARTER">This Quarter</option>
              <option value="NEXT_QUARTER">Next Quarter</option>
              <option value="NEXT_YEAR">Next Year</option>
              <option value="UNCERTAIN">Uncertain</option>
            </Select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Expected Budget Min (INR)
            </label>
            <Input
              type="number"
              value={formData.expected_budget_min}
              onChange={(e) => setFormData({ ...formData, expected_budget_min: parseFloat(e.target.value) || 0 })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Expected Budget Max (INR)
            </label>
            <Input
              type="number"
              value={formData.expected_budget_max}
              onChange={(e) => setFormData({ ...formData, expected_budget_max: parseFloat(e.target.value) || 0 })}
            />
          </div>
        </div>

        {/* Products of Interest */}
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Products of Interest</h3>
          <div className="space-y-4">
            {productRows.map((row, index) => (
              <div key={index} className="grid grid-cols-6 gap-4 items-end">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Product
                  </label>
                  {/* Combobox-style dropdown */}
                  <div className="relative" ref={dropdownRef}>
                    <button
                      type="button"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-left flex justify-between items-center focus:outline-none focus:ring-2 focus:ring-primary-500"
                      onClick={() => {
                        console.log('Dropdown button clicked for row:', index);
                        console.log('Current selectedProductIndex:', selectedProductIndex);
                        console.log('Current isDropdownOpen:', isDropdownOpen);
                        console.log('Current row product_name:', row.product_name);
                        console.log('Current row state:', row);
                        
                        if (selectedProductIndex === index && isDropdownOpen) {
                          // Close if clicking the same row
                          setIsDropdownOpen(false);
                          setSelectedProductIndex(null);
                        } else {
                          // Open for this row
                          setSelectedProductIndex(index);
                          setIsDropdownOpen(true);
                          setProductSearch(''); // Clear search when opening
                        }
                      }}
                    >
                      <span className={row.product_name ? 'text-gray-900' : 'text-gray-500'}>
                        {row.product_name || 'Select Product'}
                      </span>
                      <ChevronDown className="w-4 h-4 text-gray-400" />
                    </button>
                    {isDropdownOpen && selectedProductIndex === index && (
                      <div className="absolute z-10 mt-1 min-w-[300px] w-[340px] bg-white border border-gray-300 rounded-md shadow-lg">
                        {/* Search input */}
                        <input
                          type="text"
                          placeholder="Search product..."
                          value={productSearch}
                          onChange={(e) => {
                            setProductSearch(e.target.value);
                            setProductBatch(PRODUCT_BATCH_SIZE);
                          }}
                          className="w-full px-3 py-2 border-b border-gray-300 focus:outline-none text-sm"
                          autoFocus
                        />
                        {/* Scrollable list */}
                        <div
                          className="max-h-80 overflow-y-auto text-sm"
                          onScroll={handleProductDropdownScroll}
                        >
                          {visibleProducts.map((product) => {
                            const selected = product.id === row.product_id;
                            return (
                              <div
                                key={product.id}
                                className={`px-3 py-2 cursor-pointer flex justify-between items-center ${
                                  selected ? 'bg-primary-50 text-primary-700 font-medium' : 'hover:bg-gray-100'
                                }`}
                                onClick={() => {
                                  console.log('Product option clicked:', product.name);
                                  handleProductSelect(index, product);
                                }}
                                title={product.name}
                              >
                                <span className="truncate">{product.name}</span>
                                <span className="ml-2 text-xs text-gray-500">({product.sku})</span>
                              </div>
                            );
                          })}
                          {visibleProducts.length === 0 && (
                            <div className="px-3 py-4 text-center text-gray-500 text-sm">
                              No products found
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Quantity
                  </label>
                  <Input
                    type="number"
                    value={row.quantity}
                    onChange={(e) => updateProductRow(index, 'quantity', parseInt(e.target.value) || 1)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Unit Price (INR)
                  </label>
                  <Input
                    type="number"
                    value={row.unit_price}
                    onChange={(e) => updateProductRow(index, 'unit_price', parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Discount %
                  </label>
                  <Input
                    type="number"
                    value={row.discount_percent}
                    onChange={(e) => updateProductRow(index, 'discount_percent', parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Total
                  </label>
                  <Input
                    type="number"
                    value={row.total_amount.toFixed(2)}
                    readOnly
                    className="bg-gray-50"
                  />
                </div>
                <div>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => removeProductRow(index)}
                    disabled={productRows.length === 1}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              onClick={addProductRow}
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Product
            </Button>
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Notes
          </label>
          <textarea
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            placeholder="Additional notes about this lead..."
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          />
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-3">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">
            Create Lead
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddLeadModal;
       
