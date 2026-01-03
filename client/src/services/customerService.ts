import api from './api';

export type CustomerPayload = any; // keep flexible for now

export const customerService = {
  async getStats() {
    const { data } = await api.get('/customers/stats');
    return data.data;
  },
  async list(params: Record<string, any> = {}) {
    const { data } = await api.get('/customers', { params });
    return data.data;
  },
  async getById(id: string) {
    const { data } = await api.get(`/customers/${id}`);
    return data.data;
  },
  async create(payload: CustomerPayload) {
    const { data } = await api.post('/customers', payload);
    return data.data;
  },
  async update(id: string, payload: Partial<CustomerPayload>) {
    const { data } = await api.put(`/customers/${id}`, payload);
    return data.data;
  },
  async remove(id: string) {
    const { data } = await api.delete(`/customers/${id}`);
    return data.success;
  },
  async uploadDocument(customerId: string, file: File, doc_type: string) {
    const form = new FormData();
    form.append('file', file);
    form.append('doc_type', doc_type);
    const { data } = await api.post(`/customers/${customerId}/documents`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  },
};


