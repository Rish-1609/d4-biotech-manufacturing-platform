import api from './api';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  type: string;
  uom: string;
  moq: number;
  specification?: string;
  product_type: 'SKU' | 'BOM';
}

export const productsService = {
  async getAll(params: Record<string, any> = {}): Promise<Product[]> {
    const { data } = await api.get('/products/all', { params });
    return data.data;
  },

  async getSKUs(params: Record<string, any> = {}): Promise<any[]> {
    const { data } = await api.get('/products/skus', { params });
    return data.data;
  },

  async getBOMs(params: Record<string, any> = {}): Promise<any[]> {
    const { data } = await api.get('/products/boms', { params });
    return data.data;
  }
};
