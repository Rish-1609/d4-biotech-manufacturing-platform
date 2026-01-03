import React, { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import procurementService from '../../services/procurementService';
import { Download } from 'lucide-react';

interface ViewInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoiceId?: string;
}

const ViewInvoiceModal: React.FC<ViewInvoiceModalProps> = ({ isOpen, onClose, invoiceId }) => {
  const [invoice, setInvoice] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && invoiceId) {
      loadInvoiceDetails();
    }
    // eslint-disable-next-line
  }, [isOpen, invoiceId]);

  const loadInvoiceDetails = async () => {
    if (!invoiceId) return;
    setLoading(true);
    try {
      const res = await procurementService.getInvoiceDetails(invoiceId);
      if (res.success) {
        setInvoice(res.data);
      }
    } catch (error) {
      setInvoice(null);
      console.error('Failed to load invoice details', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!invoiceId) return;
    const downloadUrl = procurementService.getInvoiceDownloadUrl(invoiceId);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.target = '_blank';
    link.download = `invoice-${invoice?.invoice_number || 'download'}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper to get PO item details (for multi-item POs, show all items)
  const renderPOItems = () => {
    const items = invoice?.purchaseOrder?.items;
    if (Array.isArray(items) && items.length > 0) {
      return (
        <table className="min-w-full text-sm mb-2">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 py-2 text-left">Item</th>
              <th className="px-3 py-2 text-center">Quantity</th>
              <th className="px-3 py-2 text-center">UOM</th>
              <th className="px-3 py-2 text-right">Unit Price</th>
              <th className="px-3 py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item: any, idx: number) => (
              <tr key={idx}>
                <td className="px-3 py-2">{item.raw_material_name || item.item_name || '-'}</td>
                <td className="px-3 py-2 text-center">{item.quantity}</td>
                <td className="px-3 py-2 text-center">{item.uom || '-'}</td>
                <td className="px-3 py-2 text-right">₹{(item.unit_price ?? 0).toLocaleString()}</td>
                <td className="px-3 py-2 text-right">₹{(item.total_price ?? (item.unit_price ?? 0) * (item.quantity ?? 0)).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }
    // Fallback for old single-item POs
    return (
      <>
        <p className="mb-1"><span className="font-medium">Item:</span> {invoice.purchaseOrder?.raw_material_name || '-'}</p>
        <p className="mb-1"><span className="font-medium">Quantity:</span> {invoice.purchaseOrder?.quantity} {invoice.purchaseOrder?.uom}</p>
        <p className="mb-1"><span className="font-medium">Unit Price:</span> ₹{invoice.purchaseOrder?.unit_price?.toLocaleString?.() ?? '-'}</p>
      </>
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Invoice Details"
      size="lg"
    >
      {loading ? (
        <div className="p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading invoice details...</p>
        </div>
      ) : invoice ? (
        <div className="space-y-6">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-xl font-bold">{invoice.invoice_number}</h3>
              <p className="text-gray-500">Dated: {invoice.invoice_date ? new Date(invoice.invoice_date).toLocaleDateString() : '-'}</p>
            </div>
            {invoice.has_attachment && (
              <Button
                variant="outline"
                onClick={handleDownload}
                className="flex items-center gap-1"
              >
                <Download className="h-4 w-4" />
                Download Invoice
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium mb-2">Invoice Information</h4>
              <p className="mb-1"><span className="font-medium">Number:</span> {invoice.invoice_number}</p>
              <p className="mb-1"><span className="font-medium">Date:</span> {invoice.invoice_date ? new Date(invoice.invoice_date).toLocaleDateString() : '-'}</p>
              <p className="mb-1"><span className="font-medium">Payment Status:</span> {invoice.payment_status}</p>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium mb-2">Supplier Information</h4>
              <p className="mb-1"><span className="font-medium">Name:</span> {invoice.purchaseOrder?.supplier?.supplier_name || '-'}</p>
              <p className="mb-1"><span className="font-medium">Email:</span> {invoice.purchaseOrder?.supplier?.email || '-'}</p>
              <p className="mb-1"><span className="font-medium">PO Number:</span> {invoice.purchaseOrder?.po_number || '-'}</p>
            </div>
          </div>

          <div>
            <h4 className="font-medium mb-2">Invoice Amount</h4>
            <table className="min-w-full border">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 border text-left">Description</th>
                  <th className="px-4 py-2 border text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="px-4 py-2 border">Base Amount</td>
                  <td className="px-4 py-2 border text-right">{(invoice.amount ?? 0).toLocaleString()}</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 border">GST</td>
                  <td className="px-4 py-2 border text-right">{(invoice.gst_amount ?? 0).toLocaleString()}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr className="bg-gray-50">
                  <td className="px-4 py-2 border font-medium">Total Amount</td>
                  <td className="px-4 py-2 border text-right font-medium">₹{(invoice.total_amount ?? 0).toLocaleString()}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {invoice.has_attachment && (
            <div>
              <h4 className="font-medium mb-2">Invoice PDF</h4>
              <div className="mb-2">
                <Button
                  variant="outline"
                  onClick={handleDownload}
                  className="flex items-center gap-1"
                >
                  <Download className="h-4 w-4" />
                  Download Invoice PDF
                </Button>
              </div>
              <div className="text-xs text-gray-500 mt-1">
                The invoice PDF will be downloaded to your device.
              </div>
            </div>
          )}

          {invoice.purchaseOrder && (
            <div>
              <h4 className="font-medium mb-2">Related Purchase Order</h4>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="mb-1"><span className="font-medium">PO Number:</span> {invoice.purchaseOrder.po_number}</p>
                {renderPOItems()}
                <p className="mb-1"><span className="font-medium">Delivery Date:</span> {invoice.purchaseOrder.delivery_date ? new Date(invoice.purchaseOrder.delivery_date).toLocaleDateString() : '-'}</p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="p-4 text-center text-gray-500">No invoice data found.</div>
      )}
    </Modal>
  );
};

export default ViewInvoiceModal;
