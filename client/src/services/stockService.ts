import api from './api';

export interface StockItem {
  stock_id: string;
  raw_material_id: string;
  location_id: string;
  batch_no: string;
  live_stock: number;
  uom: string;
  expiry?: string;
  minimum_level: number;
  maximum_level: number;
  image?: string;
  rate: number;
  moq?: number;
  specification?: string;
  lead_time?: number;
  item_id?: string;
  category?: string;
  type?: string;
  supplier_name?: string;
  supplier_pocs?: {
    name: string;
    email: string;
    phone: string;
    designation: string;
  }[];
  raw_material: {
    name: string;
    category: string;
    uom: string;
    image?: string;
    type?: string;
    moq?: number;
    specification?: string;
    item_id?: string;
  };
  warehouse: {
    name: string;
    capacity: number;
    type: string;
  };
}

export interface StockMetrics {
  totalItems: number;
  totalValue: number;
  lowStockItems: number;
  outOfStockItems: number;
}

export interface StockMovement {
  movement_id: string;
  date_of_movement: string;
  month: number;
  year: number;
  raw_material_id: string;
  quantity: number;
  live_stock: number;
  punch_in_out: string;
  location_id: string;
  reference?: string;
  user?: string;
  from?: string;
  to?: string;
  image?: string;
  time?: string; // <-- Added
  invoice_id?: string; // <-- Added for PO/invoice linkage
  po_number?: string; // <-- Added for PO linkage
  raw_material?: any;
  warehouse?: any;
}

export interface StockMovementFilters {
  search?: string;
  type?: string | string[];
  category?: string | string[];
  sortBy?: string;
  order?: 'asc' | 'desc';
  from?: string;
  to?: string;
  item_id?: string | string[];
  date_of_movement?: string;
  fromDateTime?: string;
  toDateTime?: string;   // For high-level to date-time filter
}

export const stockService = {
  getStockOverview: async () => {
    const res = await api.get('/stock/overview');
    return res.data.data;
  },
  updateStock: async (stock_id: string, data: Partial<StockItem>) => {
    const res = await api.put(`/stock/${stock_id}`, data);
    return res.data.data;
  },
  addStock: async (data: Partial<StockItem>) => {
    const res = await api.post('/stock', data);
    return res.data.data;
  },
  getStockMovements: async (filters?: StockMovementFilters) => {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([k, v]) => {
        if (Array.isArray(v)) {
          v.forEach(val => {
            if (val !== undefined && val !== null && val !== '') params.append(k, val as string);
          });
        } else if (v !== undefined && v !== null && v !== '') {
          params.append(k, v as string);
        }
      });
    }
    const res = await api.get(`/stock/movements?${params.toString()}`);
    return res.data.data;
  },
  addStockMovement: async (data: Partial<StockMovement> & { image?: File | null }) => {
    const formData = new FormData();
    Object.entries(data).forEach(([k, v]) => {
      if (k === 'image' && v instanceof File) formData.append('image', v);
      else if (v !== undefined && v !== null) formData.append(k, v as any);
    });
    const res = await api.post('/stock/movement', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return res.data.data;
  },
  deleteStockMovement: async (movement_id: string) => {
    const res = await api.delete(`/stock/movement/${movement_id}`);
    return res.data;
  },
  // Add more methods for add/edit/view as needed
};
