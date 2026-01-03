import api from './api';

export interface Supplier {
  supplier_id: string;
  supplier_name: string;
  category: string;
  rating: number;
  on_time_delivery: number;
  quality_score: number;
  total_orders: number;
  total_value: number;
  status: string;
  email?: string;
  phone?: string;
  address?: string;
  contact_person?: string;
  created_at: string;
  updated_at: string;
  gst_certificate?: any; // Buffer or null
  iso_certificate?: any; // Buffer or null
  lead_time?: number; // <-- Added
}

export interface SupplierPOC {
  name: string;
  email: string;
  phone: string;
  designation: string;
}

export interface CreateSupplierData {
  supplier_name: string;
  category: string | string[]; // <-- Allow array for multi-category
  rating: number;
  on_time_delivery: number;
  quality_score: number;
  total_orders: number;
  total_value: number;
  status: string;
  email?: string;
  phone?: string;
  address?: string;
  contact_person?: string;
  pocs?: SupplierPOC[];
  raw_material_ids?: string[];
  gst_certificate?: File | null;
  iso_certificate?: File | null;
  certifications?: string; // Comma-separated values like "ISO 9001,ISO 14001"
}

export interface UpdateSupplierData extends Partial<CreateSupplierData> {}

export interface SupplierFilters {
  search?: string;
  category?: string;
  status?: string;
  sortBy?: string;
  order?: 'asc' | 'desc';
  ratingAbove?: number;
  ratingBelow?: number;
  leadTimeAbove?: number;
  leadTimeBelow?: number;
}

export interface SuppliersResponse {
  success: boolean;
  data: {
    suppliers: Supplier[];
    summary: {
      total: number;
      active: number;
      blocked: number;
      averageRating: number;
      avgLeadTime?: number; // <-- Added
    };
  };
}

export interface SupplierResponse {
  success: boolean;
  data: Supplier;
  message?: string;
}

export interface ApiError {
  error: string;
  message: string;
  details?: Array<{
    field: string;
    message: string;
    value: any;
  }>;
}

export const supplierService = {
  // Get all suppliers with optional filtering
  getSuppliers: async (filters?: SupplierFilters): Promise<SuppliersResponse> => {
    try {
      const params = new URLSearchParams();
      if (filters?.search) params.append('search', filters.search);
      if (filters?.category) params.append('category', filters.category);
      if (filters?.status) params.append('status', filters.status);
      if (filters?.sortBy) params.append('sortBy', filters.sortBy);
      if (filters?.order) params.append('order', filters.order);
      if (filters?.ratingAbove !== undefined) params.append('ratingAbove', String(filters.ratingAbove));
      if (filters?.ratingBelow !== undefined) params.append('ratingBelow', String(filters.ratingBelow));
      if (filters?.leadTimeAbove !== undefined) params.append('leadTimeAbove', String(filters.leadTimeAbove));
      if (filters?.leadTimeBelow !== undefined) params.append('leadTimeBelow', String(filters.leadTimeBelow));

      const response = await api.get(`/suppliers?${params.toString()}`);
      return response.data;
    } catch (error: any) {
      console.error('Get suppliers error:', error);
      throw {
        error: 'Failed to fetch suppliers',
        message: error.response?.data?.message || 'Unable to retrieve suppliers at this time',
        details: error.response?.data?.details
      };
    }
  },

  // Get single supplier by ID
  getSupplier: async (id: string): Promise<SupplierResponse> => {
    try {
      const response = await api.get(`/suppliers/${id}`);
      return response.data;
    } catch (error: any) {
      console.error('Get supplier error:', error);
      throw {
        error: 'Failed to fetch supplier',
        message: error.response?.data?.message || 'Unable to retrieve supplier details',
        details: error.response?.data?.details
      };
    }
  },

  // Create new supplier (with docs, POCs, raw materials)
  createSupplier: async (data: CreateSupplierData | FormData): Promise<SupplierResponse> => {
    try {
      let payload: any = data;
      let config: any = {};
      if (!(data instanceof FormData)) {
        const formData = new FormData();
        Object.entries(data).forEach(([key, value]) => {
          if (key === 'pocs' && value) {
            formData.append('pocs', JSON.stringify(value));
          } else if (key === 'raw_material_ids' && value) {
            formData.append('raw_material_ids', JSON.stringify(value));
          } else if (value instanceof File) {
            formData.append(key, value);
          } else if (value !== undefined && value !== null) {
            formData.append(key, value as any);
          }
        });
        payload = formData;
        config = { headers: { 'Content-Type': 'multipart/form-data' } };
      } else {
        config = { headers: { 'Content-Type': 'multipart/form-data' } };
      }
      const response = await api.post('/suppliers', payload, config);
      return response.data;
    } catch (error: any) {
      console.error('Create supplier error:', error);
      throw {
        error: error.response?.data?.error || 'Failed to create supplier',
        message: error.response?.data?.message || 'Unable to create supplier at this time',
        details: error.response?.data?.details
      };
    }
  },

  // Update supplier (restricted fields only, now supports FormData for file upload)
  updateSupplier: async (supplier_id: string, data: UpdateSupplierData | FormData): Promise<SupplierResponse> => {
    try {
      let config = {};
      let payload: any = data;
      if (data instanceof FormData) {
        config = { headers: { 'Content-Type': 'multipart/form-data' } };
      }
      const response = await api.put(`/suppliers/${supplier_id}`, payload, config);
      return response.data;
    } catch (error: any) {
      console.error('Update supplier error:', error);
      throw {
        error: error.response?.data?.error || 'Failed to update supplier',
        message: error.response?.data?.message || 'Unable to update supplier at this time',
        details: error.response?.data?.details
      };
    }
  },

  // Update supplier status
  updateSupplierStatus: async (supplier_id: string, status: 'ACTIVE' | 'BLOCKED' | 'PENDING'): Promise<SupplierResponse> => {
    try {
      const response = await api.patch(`/suppliers/${supplier_id}/status`, { status });
      return response.data;
    } catch (error: any) {
      console.error('Update supplier status error:', error);
      throw {
        error: error.response?.data?.error || 'Failed to update supplier status',
        message: error.response?.data?.message || 'Unable to update supplier status at this time',
        details: error.response?.data?.details
      };
    }
  },

  // Delete supplier (soft delete)
  deleteSupplier: async (supplier_id: string): Promise<{ success: boolean; message: string }> => {
    try {
      const response = await api.delete(`/suppliers/${supplier_id}`);
      console.log('Supplier deleted successfully:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('Delete supplier error:', error);
      throw {
        error: error.response?.data?.error || 'Failed to delete supplier',
        message: error.response?.data?.message || 'Unable to delete supplier at this time',
        details: error.response?.data?.details
      };
    }
  },

  // Get supplier categories (for dropdowns)
  getCategories: (): string[] => {
    return [
      'Raw Materials',
      'Electronics',
      'Plastics',
      'Chemicals',
      'Textiles',
      'Automotive',
      'Construction',
      'Food & Beverage',
      'Pharmaceuticals',
      'Energy',
      'Other'
    ];
  },

  // Validate supplier data on frontend
  validateSupplierData: (data: CreateSupplierData | UpdateSupplierData): string[] => {
    const errors: string[] = [];

    if ('supplierName' in data && data.supplierName) {
      if (data.supplierName.length < 2 || data.supplierName.length > 100) {
        errors.push('Supplier name must be between 2 and 100 characters');
      }
      if (!/^[a-zA-Z0-9\s&.-]+$/.test(data.supplierName)) {
        errors.push('Supplier name contains invalid characters');
      }
    }

    if ('category' in data && data.category) {
      const validCategories = supplierService.getCategories();
      if (!validCategories.includes(data.category)) {
        errors.push('Please select a valid category');
      }
    }

    if ('email' in data && data.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(data.email)) {
        errors.push('Please enter a valid email address');
      }
    }

    if ('phone' in data && data.phone) {
      const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
      if (!phoneRegex.test(data.phone.replace(/[\s\-\(\)]/g, ''))) {
        errors.push('Please enter a valid phone number');
      }
    }

    if ('rating' in data && data.rating !== undefined) {
      if (data.rating < 0 || data.rating > 5) {
        errors.push('Rating must be between 0 and 5');
      }
    }

    if ('onTimeDelivery' in data && data.onTimeDelivery !== undefined) {
      if (data.onTimeDelivery < 0 || data.onTimeDelivery > 100) {
        errors.push('On-time delivery must be between 0 and 100');
      }
    }

    if ('qualityScore' in data && data.qualityScore !== undefined) {
      if (data.qualityScore < 0 || data.qualityScore > 100) {
        errors.push('Quality score must be between 0 and 100');
      }
    }

    return errors;
  },

  // Get raw materials linked to suppliers
  getSupplierRawMaterials: async () => {
    const response = await api.get('/suppliers/raw-materials', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token') || ''}` }
    });
    return response.data.data;
  }
};