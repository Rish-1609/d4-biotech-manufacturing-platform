import api from './api';

// ============ AR INVOICES ============

export const arInvoicesService = {
  getAll: (filters?: any) => 
    api.get('/ar/invoices', { params: filters }),
  
  getById: (id: string) => 
    api.get(`/ar/invoices/${id}`),
  
  create: (data: any) => 
    api.post('/ar/invoices', data),
  
  update: (id: string, data: any) => 
    api.put(`/ar/invoices/${id}`, data),
  
  delete: (id: string) => 
    api.delete(`/ar/invoices/${id}`),
};

// ============ AR PAYMENTS ============

export const arPaymentsService = {
  getAll: (filters?: any) => 
    api.get('/ar/payments', { params: filters }),
  
  create: (data: any) => 
    api.post('/ar/payments', data),
  
  update: (id: string, data: any) => 
    api.put(`/ar/payments/${id}`, data),
  
  delete: (id: string) => 
    api.delete(`/ar/payments/${id}`),
};

// ============ AR SUMMARY & REPORTS ============

export const arReportsService = {
  getSummary: () => 
    api.get('/ar/summary'),
  
  getAgingReport: (customerId?: string) => 
    api.get('/ar/aging-report', { params: { customer_id: customerId } }),
};
