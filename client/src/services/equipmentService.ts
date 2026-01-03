import api from './api';

export const EquipmentService = {
  getMetrics: async () => (await api.get('/equipment/metrics')).data.data,
  list: async (params?: any) => (await api.get('/equipment', { params })).data.data,
  create: async (payload: any) => {
    const form = new FormData();
    Object.entries(payload).forEach(([k, v]) => {
      if (v !== undefined && v !== null) form.append(k, v as any);
    });
    return (await api.post('/equipment', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data.data;
  },
  update: async (id: string, payload: any) => {
    const form = new FormData();
    Object.entries(payload).forEach(([k, v]) => {
      if (v !== undefined && v !== null) form.append(k, v as any);
    });
    return (await api.put(`/equipment/${id}`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data.data;
  },
  remove: async (id: string) => (await api.delete(`/equipment/${id}`)).data,
  // Maintenance
  listMaintenance: async () => (await api.get('/equipment/maintenance/list')).data.data,
  scheduleMaintenance: async (id: string, payload: any) => (await api.post(`/equipment/${id}/maintenance`, payload)).data.data,
  updateMaintenance: async (id: string, payload: any) => (await api.put(`/equipment/maintenance/${id}`, payload)).data.data,
  deleteMaintenance: async (id: string) => (await api.delete(`/equipment/maintenance/${id}`)).data,
};

export default EquipmentService;


