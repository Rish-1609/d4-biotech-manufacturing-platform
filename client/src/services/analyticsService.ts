import api from './api';

export interface AnalyticsFilters {
  rawMaterials?: string[];
  suppliers?: string[];
  dateRange?: string;
  fromDate?: string;
  toDate?: string;
  certifications?: string[];
}

export interface POBreakdown {
  totalPOs: number;
  notYetDelivered: number;
  partiallyDelivered: number;
  fullyDelivered: number;
}

export interface RFQBreakdown {
  totalRFQs: number;
  responseRate: number;
  poConversionRate: number;
  overallDeliveryRate: number;
}

export interface ProcurementDetail {
  rawMaterial: string;
  supplier: string;
  rfqsGenerated: number;
  supplierResponses: number;
  responseRate: number;
  poCreated: number;
  poConversionRate: number;
  quantityOrdered: number;
  quantityDelivered: number;
  deliveryRate: number;
  inventoryValue: number;
}

export interface RFQProgressData {
  rfqNumber: string;
  rawMaterial: string;
  supplier: string;
  progress: number;
  currentStage: string;
  stagesCompleted: number;
  stagesRemaining: number;
  estimatedDaysToNext: number;
  stages: {
    name: string;
    status: 'completed' | 'current' | 'pending';
    description: string;
  }[];
}

// Cache for reducing duplicate requests
const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_DURATION = 30000; // 30 seconds

class AnalyticsService {
  private async getCachedOrFetch<T>(key: string, fetchFn: () => Promise<T>): Promise<T> {
    const cached = cache.get(key);
    const now = Date.now();
    
    if (cached && (now - cached.timestamp) < CACHE_DURATION) {
      return cached.data;
    }
    
    try {
      const data = await fetchFn();
      cache.set(key, { data, timestamp: now });
      return data;
    } catch (error: any) {
      if (error?.response?.status === 429) {
        throw { success: false, message: 'Rate limit exceeded. Please wait before making more requests.' };
      }
      throw error;
    }
  }

  async getPOBreakdown(filters: AnalyticsFilters): Promise<{ success: boolean; data: POBreakdown }> {
    return this.getCachedOrFetch(`po-breakdown-${JSON.stringify(filters)}`, async () => {
      try {
        const response = await api.post('/analytics/procurement/po-breakdown', filters);
        return response.data;
      } catch (error: any) {
        if (error?.response?.status === 429) {
          throw { success: false, message: 'Rate limit exceeded. Please wait before making more requests.' };
        }
        throw error;
      }
    });
  }

  async getRFQBreakdown(filters: AnalyticsFilters): Promise<{ success: boolean; data: RFQBreakdown }> {
    return this.getCachedOrFetch(`rfq-breakdown-${JSON.stringify(filters)}`, async () => {
      try {
        const response = await api.post('/analytics/procurement/rfq-breakdown', filters);
        return response.data;
      } catch (error: any) {
        if (error?.response?.status === 429) {
          throw { success: false, message: 'Rate limit exceeded. Please wait before making more requests.' };
        }
        throw error;
      }
    });
  }

  async getProcurementDetails(filters: AnalyticsFilters): Promise<{ success: boolean; data: ProcurementDetail[] }> {
    return this.getCachedOrFetch(`procurement-details-${JSON.stringify(filters)}`, async () => {
      try {
        const response = await api.post('/analytics/procurement/details', filters);
        return response.data;
      } catch (error: any) {
        if (error?.response?.status === 429) {
          throw { success: false, message: 'Rate limit exceeded. Please wait before making more requests.' };
        }
        throw error;
      }
    });
  }

  async trackRFQ(rfqId: string, rawMaterial: string, supplier: string): Promise<{ success: boolean; data: RFQProgressData }> {
    try {
      const response = await api.post('/analytics/procurement/track-rfq', {
        rfqId,
        rawMaterial,
        supplier
      });
      return response.data;
    } catch (error: any) {
      if (error?.response?.status === 429) {
        throw { success: false, message: 'Rate limit exceeded. Please wait before making more requests.' };
      }
      throw error;
    }
  }

  async getRawMaterials(): Promise<{ success: boolean; data: { value: string; label: string }[] }> {
    return this.getCachedOrFetch('raw-materials', async () => {
      const response = await api.get('/analytics/raw-materials');
      return response.data;
    });
  }

  async getSuppliers(): Promise<{ success: boolean; data: { value: string; label: string }[] }> {
    return this.getCachedOrFetch('suppliers', async () => {
      const response = await api.get('/analytics/suppliers');
      return response.data;
    });
  }

  async getRFQs(): Promise<{ success: boolean; data: { value: string; label: string }[] }> {
    return this.getCachedOrFetch('rfqs', async () => {
      const response = await api.get('/analytics/rfqs');
      return response.data;
    });
  }

  async getSupplierOverview(filters: AnalyticsFilters): Promise<{ success: boolean; data: any }>{
    const response = await api.post('/analytics/suppliers/overview', filters);
    return response.data;
  }
}

export default new AnalyticsService();

