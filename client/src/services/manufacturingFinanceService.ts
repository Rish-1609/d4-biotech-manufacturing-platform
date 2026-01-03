import api from './api';

// ============ PRODUCTION COSTS SERVICE ============
export const productionCostsService = {
  getAll: async (filters = {}) => {
    try {
      const params = new URLSearchParams(filters).toString();
      const response = await api.get(`/finance/production-costs${params ? `?${params}` : ''}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getById: async (id) => {
    try {
      const response = await api.get(`/finance/production-costs/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  create: async (data) => {
    try {
      const response = await api.post('/finance/production-costs', data);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  update: async (id, data) => {
    try {
      const response = await api.put(`/finance/production-costs/${id}`, data);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  delete: async (id) => {
    try {
      const response = await api.delete(`/finance/production-costs/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

// ============ INVENTORY VALUATION SERVICE ============
export const inventoryValuationService = {
  getAll: async (filters = {}) => {
    try {
      const params = new URLSearchParams(filters).toString();
      const response = await api.get(`/finance/inventory-valuation${params ? `?${params}` : ''}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getById: async (id) => {
    try {
      const response = await api.get(`/finance/inventory-valuation/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  create: async (data) => {
    try {
      const response = await api.post('/finance/inventory-valuation', data);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  update: async (id, data) => {
    try {
      const response = await api.put(`/finance/inventory-valuation/${id}`, data);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  delete: async (id) => {
    try {
      const response = await api.delete(`/finance/inventory-valuation/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

// ============ COGS SERVICE ============
export const cogsService = {
  getAll: async (filters = {}) => {
    try {
      const params = new URLSearchParams(filters).toString();
      const response = await api.get(`/finance/cogs-entries${params ? `?${params}` : ''}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getByPeriod: async (period) => {
    try {
      const response = await api.get(`/finance/cogs-entries/period/${period}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  create: async (data) => {
    try {
      const response = await api.post('/finance/cogs-entries', data);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  update: async (id, data) => {
    try {
      const response = await api.put(`/finance/cogs-entries/${id}`, data);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  delete: async (id) => {
    try {
      const response = await api.delete(`/finance/cogs-entries/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

// ============ COST ALLOCATION SERVICE ============
export const costAllocationService = {
  getAll: async (filters = {}) => {
    try {
      const params = new URLSearchParams(filters).toString();
      const response = await api.get(`/finance/cost-allocations${params ? `?${params}` : ''}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  create: async (data) => {
    try {
      const response = await api.post('/finance/cost-allocations', data);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  update: async (id, data) => {
    try {
      const response = await api.put(`/finance/cost-allocations/${id}`, data);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  delete: async (id) => {
    try {
      const response = await api.delete(`/finance/cost-allocations/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

// ============ COST VARIANCE SERVICE ============
export const costVarianceService = {
  getAll: async (filters = {}) => {
    try {
      const params = new URLSearchParams(filters).toString();
      const response = await api.get(`/finance/cost-variances${params ? `?${params}` : ''}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  create: async (data) => {
    try {
      const response = await api.post('/finance/cost-variances', data);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

// ============ MANUFACTURING REPORTS SERVICE ============
export const manufacturingReportsService = {
  getSummary: async () => {
    try {
      const response = await api.get('/finance/manufacturing-summary');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getCostVarianceReport: async () => {
    try {
      const response = await api.get('/finance/cost-variance-report');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getInventoryValuationReport: async () => {
    try {
      const response = await api.get('/finance/inventory-valuation-report');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getCOGSBreakdown: async () => {
    try {
      const response = await api.get('/finance/cogs-breakdown');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getCostFlowAnalysis: async () => {
    try {
      const response = await api.get('/finance/cost-flow-analysis');
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

export default {
  productionCostsService,
  inventoryValuationService,
  cogsService,
  costAllocationService,
  costVarianceService,
  manufacturingReportsService,
};
