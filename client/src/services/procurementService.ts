import api from './api';

export interface ProcurementItem {
  po_id: string;
  po_number: string;
  invoice_number: string | null;
  invoice_id: string | null;
  supplier_name: string;
  supplier_id: string;
  item_name: string;
  raw_material_id: string;
  qty_ordered: number;
  qty_delivered: number;
  unit_price: number;
  po_amount: number;
  invoice_amount: number | null;
  delivery_date: string;
  status: string;
  payment_status: string | null;
  has_gst: boolean;
  items_count?: number; // Added for consolidated view
}

export interface ProcurementFilters {
  status?: string;
  supplier_id?: string;
  fromDate?: string;
  toDate?: string;
  search?: string;
}

export interface InvoiceData {
  invoice_number: string;
  amount: number;
  gst_amount?: number;
  total_amount: number;
  invoice_date?: Date;
  file_attachment?: File;
}

export interface ReminderData {
  message?: string;
}

export const procurementService = {
  // Get all procurement tracking items with optional filters
  getTrackingItems: async (filters?: ProcurementFilters) => {
    try {
      const params = new URLSearchParams();
      if (filters?.status) params.append('status', filters.status);
      if (filters?.supplier_id) params.append('supplier_id', filters.supplier_id);
      if (filters?.fromDate) params.append('fromDate', filters.fromDate);
      if (filters?.toDate) params.append('toDate', filters.toDate);
      if (filters?.search) params.append('search', filters.search);

      const response = await api.get(`/procurement/tracking?${params}`);
      return response.data;
    } catch (error: any) {
      // Handle 429 specifically
      if (error.response?.status === 429) {
        console.warn('Rate limit exceeded for procurement tracking');
        throw new Error('Too many requests. Please try again in a moment.');
      }
      
      // Improved error handling: show backend error if available
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        'Failed to fetch procurement data';
      console.error('Get procurement tracking error:', message, error);
      throw {
        error: 'Failed to fetch procurement data',
        message
      };
    }
  },

  // Update PO details
  updatePO: async (poId: string, data: { qty_delivered?: number; status?: string }) => {
    try {
      const response = await api.patch(`/procurement/po/${poId}`, data);
      return response.data;
    } catch (error: any) {
      console.error('Update PO error:', error);
      throw {
        error: 'Failed to update purchase order',
        message: error.response?.data?.message || error.message
      };
    }
  },

  // Create invoice for a PO
  createInvoice: async (poId: string, data: InvoiceData) => {
    try {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(key, value as any);
        }
      });

      const response = await api.post(`/procurement/po/${poId}/invoice`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return response.data;
    } catch (error: any) {
      console.error('Create invoice error:', error);
      throw {
        error: 'Failed to create invoice',
        message: error.response?.data?.message || error.message
      };
    }
  },

  // Send reminder email for PO
  sendReminder: async (poId: string, data: ReminderData) => {
    try {
      const response = await api.post(`/procurement/po/${poId}/reminder`, data);
      return response.data;
    } catch (error: any) {
      console.error('Send reminder error:', error);
      throw {
        error: 'Failed to send reminder',
        message: error.response?.data?.message || error.message
      };
    }
  },

  // Get PO details
  getPODetails: async (poId: string) => {
    try {
      const response = await api.get(`/procurement/po/${poId}`);
      return response.data;
    } catch (error: any) {
      console.error('Get PO details error:', error);
      throw {
        error: 'Failed to fetch PO details',
        message: error.response?.data?.message || error.message
      };
    }
  },

  // Get invoice details
  getInvoiceDetails: async (invoiceId: string) => {
    try {
      const response = await api.get(`/procurement/invoice/${invoiceId}`);
      return response.data;
    } catch (error: any) {
      console.error('Get invoice details error:', error);
      throw {
        error: 'Failed to fetch invoice details',
        message: error.response?.data?.message || error.message
      };
    }
  },

  // Get download URL for invoice
  getInvoiceDownloadUrl: (invoiceId: string) => {
    return `${api.defaults.baseURL}/procurement/invoice/${invoiceId}/download`;
  }
};

export default procurementService;
