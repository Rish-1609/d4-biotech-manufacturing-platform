import api from './api';

// ============ CHART OF ACCOUNTS ============

export const chartOfAccountsService = {
  getAll: (filters?: { account_type?: string; status?: string }) =>
    api.get('/finance/chart-of-accounts', { params: filters }),
  create: (data: any) => api.post('/finance/chart-of-accounts', data),
  update: (id: string, data: any) => api.put(`/finance/chart-of-accounts/${id}`, data),
  delete: (id: string) => api.delete(`/finance/chart-of-accounts/${id}`),
};

// ============ COST CENTERS ============

export const costCentersService = {
  getAll: (filters?: { type?: string; status?: string }) =>
    api.get('/finance/cost-centers', { params: filters }),
  create: (data: any) => api.post('/finance/cost-centers', data),
  update: (id: string, data: any) => api.put(`/finance/cost-centers/${id}`, data),
  delete: (id: string) => api.delete(`/finance/cost-centers/${id}`),
};

// ============ PROFIT CENTERS ============

export const profitCentersService = {
  getAll: (filters?: { type?: string; status?: string }) =>
    api.get('/finance/profit-centers', { params: filters }),
  create: (data: any) => api.post('/finance/profit-centers', data),
  update: (id: string, data: any) => api.put(`/finance/profit-centers/${id}`, data),
  delete: (id: string) => api.delete(`/finance/profit-centers/${id}`),
};

// ============ TAX CODES ============

export const taxCodesService = {
  getAll: (filters?: { type?: string; status?: string }) =>
    api.get('/finance/tax-codes', { params: filters }),
  create: (data: any) => api.post('/finance/tax-codes', data),
  update: (id: string, data: any) => api.put(`/finance/tax-codes/${id}`, data),
  delete: (id: string) => api.delete(`/finance/tax-codes/${id}`),
};

// ============ PAYMENT TERMS ============

export const paymentTermsService = {
  getAll: () => api.get('/finance/payment-terms'),
  create: (data: any) => api.post('/finance/payment-terms', data),
  update: (id: string, data: any) => api.put(`/finance/payment-terms/${id}`, data),
  delete: (id: string) => api.delete(`/finance/payment-terms/${id}`),
};

// ============ FISCAL CALENDAR ============

export const fiscalCalendarService = {
  getAll: () => api.get('/finance/fiscal-calendars'),
  create: (data: any) => api.post('/finance/fiscal-calendars', data),
  getPeriods: (filters?: { fiscal_calendar_id?: string; status?: string }) =>
    api.get('/finance/fiscal-periods', { params: filters }),
};

// ============ BOM COSTING ============

export const bomCostingService = {
  getAll: () => api.get('/finance/bom-costing'),
  create: (data: any) => api.post('/finance/bom-costing', data),
  update: (id: string, data: any) => api.put(`/finance/bom-costing/${id}`, data),
};

// ============ BATCH COSTING ============

export const batchCostingService = {
  getAll: () => api.get('/finance/batch-costing'),
  create: (data: any) => api.post('/finance/batch-costing', data),
  update: (id: string, data: any) => api.put(`/finance/batch-costing/${id}`, data),
};

// ============ JOURNAL ENTRIES ============

export const journalEntriesService = {
  getAll: (filters?: { status?: string; period?: string }) =>
    api.get('/finance/journal-entries', { params: filters }),
  create: (data: any) => api.post('/finance/journal-entries', data),
  post: (id: string, data: any) => api.post(`/finance/journal-entries/${id}/post`, data),
};

// ============ GENERAL LEDGER ============

export const generalLedgerService = {
  getAll: (filters?: { account_code?: string; start_date?: string; end_date?: string }) =>
    api.get('/finance/general-ledger', { params: filters }),
  post: (data: any) => api.post('/finance/general-ledger', data),
};

// ============ FINANCIAL STATEMENTS ============

export const financialStatementsService = {
  getTrialBalance: () => api.get('/finance/trial-balance'),
  getAll: (fiscal_period?: string) =>
    api.get('/finance/financial-statements', { params: { fiscal_period } }),
  generateIncomeStatement: (data: any) =>
    api.post('/finance/financial-statements/income-statement', data),
};

// ============ VENDORS ============

export const vendorsService = {
  getAll: (filters?: { status?: string }) =>
    api.get('/finance/vendors', { params: filters }),
  create: (data: any) => api.post('/finance/vendors', data),
  update: (id: string, data: any) => api.put(`/finance/vendors/${id}`, data),
};
