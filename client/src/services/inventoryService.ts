const API_BASE = '/api/inventory';

const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token || ''}`,
  };
};

// ============ ITEM MASTER SERVICE ============

export const itemMasterService = {
  async getItems(category, status = 'active', search, skip = 0, take = 50) {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (status) params.append('status', status);
    if (search) params.append('search', search);
    params.append('skip', skip.toString());
    params.append('take', take.toString());

    const response = await fetch(`${API_BASE}/items?${params.toString()}`, {
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to fetch items');
    return response.json();
  },

  async getItemById(item_id) {
    const response = await fetch(`${API_BASE}/items/${item_id}`, {
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to fetch item');
    return response.json();
  },

  async createItem(data) {
    const response = await fetch(`${API_BASE}/items`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to create item');
    return response.json();
  },

  async updateItem(item_id, data) {
    const response = await fetch(`${API_BASE}/items/${item_id}`, {
      method: 'PUT',
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to update item');
    return response.json();
  },
};

// ============ BATCH SERVICE ============

export const batchService = {
  async getBatches(item_id, status = 'active') {
    const params = new URLSearchParams();
    if (item_id) params.append('item_id', item_id);
    if (status) params.append('status', status);

    const response = await fetch(`${API_BASE}/batches?${params.toString()}`, {
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to fetch batches');
    return response.json();
  },

  async createBatch(data) {
    const response = await fetch(`${API_BASE}/batches`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to create batch');
    return response.json();
  },
};

// ============ WAREHOUSE SERVICE ============

export const warehouseService = {
  async getWarehouses() {
    const response = await fetch(`${API_BASE}/warehouses`, {
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to fetch warehouses');
    return response.json();
  },

  async createWarehouse(data) {
    const response = await fetch(`${API_BASE}/warehouses`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to create warehouse');
    return response.json();
  },

  async getBins(warehouse_id) {
    const response = await fetch(`${API_BASE}/warehouses/${warehouse_id}/bins`, {
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to fetch bins');
    return response.json();
  },

  async createBin(warehouse_id, data) {
    const response = await fetch(`${API_BASE}/warehouses/${warehouse_id}/bins`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to create bin');
    return response.json();
  },
};

// ============ STOCK LOCATION SERVICE ============

export const stockLocationService = {
  async getStockLocations(item_id, warehouse_id, bin_id) {
    const params = new URLSearchParams();
    if (item_id) params.append('item_id', item_id);
    if (warehouse_id) params.append('warehouse_id', warehouse_id);
    if (bin_id) params.append('bin_id', bin_id);

    const response = await fetch(`${API_BASE}/stock-locations?${params.toString()}`, {
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to fetch stock locations');
    return response.json();
  },
};

// ============ TRANSACTION SERVICE ============

export const transactionService = {
  async getTransactions(item_id, transaction_type, from_date, to_date, skip = 0, take = 50) {
    const params = new URLSearchParams();
    if (item_id) params.append('item_id', item_id);
    if (transaction_type) params.append('transaction_type', transaction_type);
    if (from_date) params.append('from_date', from_date);
    if (to_date) params.append('to_date', to_date);
    params.append('skip', skip.toString());
    params.append('take', take.toString());

    const response = await fetch(`${API_BASE}/transactions?${params.toString()}`, {
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to fetch transactions');
    return response.json();
  },

  async createInTransaction(data) {
    const response = await fetch(`${API_BASE}/transactions/in`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to create IN transaction');
    return response.json();
  },

  async createOutTransaction(data) {
    const response = await fetch(`${API_BASE}/transactions/out`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to create OUT transaction');
    return response.json();
  },

  async createTransferTransaction(data) {
    const response = await fetch(`${API_BASE}/transactions/transfer`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to create TRANSFER transaction');
    return response.json();
  },
};

// ============ ADJUSTMENT SERVICE ============

export const adjustmentService = {
  async getAdjustments(item_id, approval_status, adjustment_type, skip = 0, take = 50) {
    const params = new URLSearchParams();
    if (item_id) params.append('item_id', item_id);
    if (approval_status) params.append('approval_status', approval_status);
    if (adjustment_type) params.append('adjustment_type', adjustment_type);
    params.append('skip', skip.toString());
    params.append('take', take.toString());

    const response = await fetch(`${API_BASE}/adjustments?${params.toString()}`, {
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to fetch adjustments');
    return response.json();
  },

  async createAdjustment(data) {
    const response = await fetch(`${API_BASE}/adjustments`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to create adjustment');
    return response.json();
  },

  async approveAdjustment(adjustment_id) {
    const response = await fetch(`${API_BASE}/adjustments/${adjustment_id}/approve`, {
      method: 'PUT',
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to approve adjustment');
    return response.json();
  },

  async rejectAdjustment(adjustment_id) {
    const response = await fetch(`${API_BASE}/adjustments/${adjustment_id}/reject`, {
      method: 'PUT',
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to reject adjustment');
    return response.json();
  },
};

// ============ DASHBOARD SERVICE ============

export const dashboardService = {
  async getSummary() {
    const response = await fetch(`${API_BASE}/dashboard/summary`, {
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to fetch summary');
    return response.json();
  },

  async getAlerts() {
    const response = await fetch(`${API_BASE}/dashboard/alerts`, {
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to fetch alerts');
    return response.json();
  },
};

export default {
  itemMasterService,
  batchService,
  warehouseService,
  stockLocationService,
  transactionService,
  adjustmentService,
  dashboardService,
};
