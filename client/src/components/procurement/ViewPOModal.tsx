import React, { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import procurementService from '../../services/procurementService';
import { Printer } from 'lucide-react';

interface ViewPOModalProps {
  isOpen: boolean;
  onClose: () => void;
  poId?: string;
}

const ViewPOModal: React.FC<ViewPOModalProps> = ({ isOpen, onClose, poId }) => {
  const [po, setPO] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && poId) {
      loadPODetails();
    }
  }, [isOpen, poId]);

  const loadPODetails = async () => {
    if (!poId) return;
    
    setLoading(true);
    try {
      const res = await procurementService.getPODetails(poId);
      if (res.success) {
        setPO(res.data);
      }
    } catch (error) {
      console.error('Failed to load PO details', error);
    } finally {
      setLoading(false);
    }
  };

  // Printing functionality
  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    // Handle both old and new PO structure
    const items = po?.items || [];
    const totalAmount = po?.total_amount || 0;

    const itemsTableRows = items.length > 0 
      ? items.map(item => `
          <tr>
            <td>${item.raw_material_name || 'Unknown Item'}</td>
            <td>${item.quantity || 0}</td>
            <td>${item.uom || '-'}</td>
            <td>₹${(item.unit_price || 0).toLocaleString()}</td>
            <td>₹${(item.total_price || 0).toLocaleString()}</td>
          </tr>
        `).join('')
      : `<tr><td colspan="5">No items found</td></tr>`;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Purchase Order ${po?.po_number}</title>
        <meta charset="UTF-8">
        <style>
          body { 
            font-family: Arial, sans-serif; 
            margin: 40px;
            color: #333;
          }
          h1 { 
            color: #2563eb;
            font-size: 24px;
            margin-bottom: 20px;
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
          }
          .section {
            margin-bottom: 20px;
          }
          .grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
          }
          .info-box {
            border: 1px solid #ddd;
            padding: 15px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
          }
          th, td {
            border: 1px solid #ddd;
            padding: 8px;
            text-align: left;
          }
          th {
            background-color: #f2f2f2;
          }
          .total-row {
            font-weight: bold;
            background-color: #e6f0ff;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>PURCHASE ORDER</h1>
          <p>PO Number: ${po?.po_number}</p>
          <p>Date: ${new Date(po?.created_at).toLocaleDateString()}</p>
        </div>

        <div class="section">
          <div class="grid">
            <div class="info-box">
              <h3>Supplier Information</h3>
              <p><strong>Name:</strong> ${po?.supplier.supplier_name}</p>
              <p><strong>Email:</strong> ${po?.supplier.email || '-'}</p>
              <p><strong>Phone:</strong> ${po?.supplier.phone || '-'}</p>
            </div>
            <div class="info-box">
              <h3>Delivery Information</h3>
              <p><strong>Address:</strong> ${po?.rfq?.delivery_address || '-'}</p>
              <p><strong>Delivery Date:</strong> ${new Date(po?.delivery_date).toLocaleDateString()}</p>
            </div>
          </div>
        </div>

        <div class="section">
          <h3>Items</h3>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Quantity</th>
                <th>UOM</th>
                <th>Unit Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsTableRows}
              <tr class="total-row">
                <td colspan="4" style="text-align: right;">Total:</td>
                <td>₹${totalAmount.toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.print();
    }, 500);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Purchase Order Details"
      size="lg"
    >
      {loading ? (
        <div className="p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-2 text-black">Loading PO details...</p>
        </div>
      ) : po ? (
        <div className="space-y-6 text-black">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-xl font-bold">{po.po_number}</h3>
              <p className="text-gray-500">Created on {new Date(po.created_at).toLocaleDateString()}</p>
            </div>
            <Button
              variant="outline"
              onClick={handlePrint}
              className="flex items-center gap-1"
            >
              <Printer className="h-4 w-4" />
              Print PO
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium mb-2">Supplier Information</h4>
              <p className="mb-1"><span className="font-medium">Name:</span> {po.supplier?.supplier_name}</p>
              <p className="mb-1"><span className="font-medium">Email:</span> {po.supplier?.email || '-'}</p>
              <p className="mb-1"><span className="font-medium">Phone:</span> {po.supplier?.phone || '-'}</p>
              <p className="mb-1">
                <span className="font-medium">Contact Person:</span> {po.supplierPOC?.name || po.supplier?.contact_person || '-'}
              </p>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium mb-2">Delivery Information</h4>
              <p className="mb-1"><span className="font-medium">RFQ:</span> {po.rfq?.rfq_number}</p>
              <p className="mb-1"><span className="font-medium">Status:</span> {po.status}</p>
              <p className="mb-1"><span className="font-medium">Address:</span> {po.rfq?.delivery_address || '-'}</p>
              <p className="mb-1"><span className="font-medium">Delivery Date:</span> {new Date(po.delivery_date).toLocaleDateString()}</p>
            </div>
          </div>

          <div>
            <h4 className="font-medium mb-2">Order Details</h4>
            <table className="min-w-full border">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 border text-left">Item</th>
                  <th className="px-4 py-2 border text-center">Quantity</th>
                  <th className="px-4 py-2 border text-center">UOM</th>
                  <th className="px-4 py-2 border text-center">Delivered</th>
                  <th className="px-4 py-2 border text-right">Unit Price (₹)</th>
                  <th className="px-4 py-2 border text-right">Total (₹)</th>
                </tr>
              </thead>
              <tbody>
                {po.items && po.items.length > 0 ? (
                  po.items.map((item, index) => (
                    <tr key={index}>
                      <td className="px-4 py-2 border">{item.raw_material_name}</td>
                      <td className="px-4 py-2 border text-center">{item.quantity}</td>
                      <td className="px-4 py-2 border text-center">{item.uom || '-'}</td>
                      <td className="px-4 py-2 border text-center">{item.qty_delivered || 0}</td>
                      <td className="px-4 py-2 border text-right">{(item.unit_price || 0).toLocaleString()}</td>
                      <td className="px-4 py-2 border text-right">{(item.total_price || 0).toLocaleString()}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-4 py-2 border text-center">No items found</td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr className="bg-gray-50">
                  <td colSpan={5} className="px-4 py-2 border text-right font-medium">Total Amount:</td>
                  <td className="px-4 py-2 border text-right font-medium">₹{(po.total_amount || 0).toLocaleString()}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {po.invoices && po.invoices.length > 0 && (
            <div>
              <h4 className="font-medium mb-2">Invoices</h4>
              <table className="min-w-full border">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 border text-left">Invoice Number</th>
                    <th className="px-4 py-2 border text-left">Date</th>
                    <th className="px-4 py-2 border text-right">Amount (₹)</th>
                    <th className="px-4 py-2 border text-right">GST (₹)</th>
                    <th className="px-4 py-2 border text-right">Total (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {po.invoices.map((invoice: any) => (
                    <tr key={invoice.invoice_id}>
                      <td className="px-4 py-2 border">{invoice.invoice_number}</td>
                      <td className="px-4 py-2 border">{new Date(invoice.invoice_date).toLocaleDateString()}</td>
                      <td className="px-4 py-2 border text-right">{(invoice.amount || 0).toLocaleString()}</td>
                      <td className="px-4 py-2 border text-right">{(invoice.gst_amount || 0).toLocaleString()}</td>
                      <td className="px-4 py-2 border text-right">{(invoice.total_amount || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="p-4 text-center text-gray-500">No purchase order data found.</div>
      )}
    </Modal>
  );
};

export default ViewPOModal;
