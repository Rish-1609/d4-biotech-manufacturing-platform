import api from './api';

// AP Bills service for new finance module
export const apBillsService = {
  getAll: async () => {
    const response = await api.get('/accountsPayable/bills');
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get(`/accountsPayable/bills/${id}`);
    return response.data;
  },

  create: async (data: any) => {
    const response = await api.post('/accountsPayable/bills', data);
    return response.data;
  },

  update: async (id: string, data: any) => {
    const response = await api.put(`/accountsPayable/bills/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await api.delete(`/accountsPayable/bills/${id}`);
    return response.data;
  }
};

// AP Payments service
export const apPaymentsService = {
  getAll: async () => {
    const response = await api.get('/accountsPayable/payments');
    return response.data;
  },

  create: async (data: any) => {
    const response = await api.post('/accountsPayable/payments', data);
    return response.data;
  },

  update: async (id: string, data: any) => {
    const response = await api.put(`/accountsPayable/payments/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await api.delete(`/accountsPayable/payments/${id}`);
    return response.data;
  }
};

// AP Invoice service for new finance module (legacy)
export const apInvoicesService = {
  getSummary: async () => {
    const response = await api.get('/finance/ap/summary');
    return response.data;
  },

  getInvoices: async (filters = {}) => {
    const response = await api.get('/finance/ap/invoices', { params: filters });
    return response.data;
  },

  getInvoice: async (id) => {
    const response = await api.get(`/finance/ap/invoices/${id}`);
    return response.data;
  },

  createInvoice: async (data) => {
    const response = await api.post('/finance/ap/invoices', data);
    return response.data;
  },

  updateInvoice: async (id, data) => {
    const response = await api.put(`/finance/ap/invoices/${id}`, data);
    return response.data;
  },

  deleteInvoice: async (id) => {
    const response = await api.delete(`/finance/ap/invoices/${id}`);
    return response.data;
  },

  getPayments: async (invoiceId) => {
    const response = await api.get(`/finance/ap/invoices/${invoiceId}/payments`);
    return response.data;
  },

  createPayment: async (invoiceId, data) => {
    const response = await api.post(`/finance/ap/invoices/${invoiceId}/payments`, data);
    return response.data;
  },

  deletePayment: async (paymentId) => {
    const response = await api.delete(`/finance/ap/payments/${paymentId}`);
    return response.data;
  },

  getAgingReport: async () => {
    const response = await api.get('/finance/ap/aging-report');
    return response.data;
  }
};

// Legacy AP service (keeping for backward compatibility)
export interface APRow {
  po_id: string;
  po_number: string;
  invoice_numbers: string[];
  supplier: string;
  supplier_id: string;
  materials: string[];
  po_amount: number;
  invoice_amount: number;
  status: 'WAITING_ON_INVOICE_AND_STOCK' | 'PARTIALLY_FILLED' | 'COMPLETE' | 'OVERDUE';
  due_date: string | null;
  notes?: string | null;
}

export const apService = {
  getSummary: async () => (await api.get('/payables/summary')).data,
  getRows: async (params?: Record<string, string>) => {
    const qs = params ? `?${new URLSearchParams(params).toString()}` : '';
    const res = await api.get(`/payables${qs}`);
    return res.data;
  },
  getAnalytics: async (params?: Record<string, string>) => {
    const qs = params ? `?${new URLSearchParams(params).toString()}` : '';
    return (await api.get(`/payables/analytics${qs}`)).data;
  },
  approveInvoice: async (invoiceId: string, data?: any) => (await api.post(`/payables/invoice/${invoiceId}/approve`, data)).data,
  payInvoice: async (invoiceId: string, data: { method: string; amount?: number }) => (await api.post(`/payables/invoice/${invoiceId}/pay`, data)).data,
  confirmPayment: async (paymentId: string, reference?: string) => (await api.post(`/payables/payment/${paymentId}/confirm`, { reference })).data,
  updateInvoice: async (invoiceId: string, data: { notes?: string; due_date?: string }) => (await api.patch(`/payables/invoice/${invoiceId}`, data)).data,
};

export default apService;


