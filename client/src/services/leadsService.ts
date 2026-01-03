import api from './api';

export interface LeadProduct {
  id?: string;
  product_id?: string;
  product_name: string;
  product_type?: string;
  quantity: number;
  unit_price: number;
  discount_percent: number;
  total_amount: number;
}

export interface Lead {
  lead_id?: string;
  company_name: string;
  contact_person: string;
  email: string;
  phone?: string;
  title?: string;
  industry?: string;
  company_size?: string;
  lead_source?: string;
  interest_level?: string;
  expected_budget_min?: number;
  expected_budget_max?: number;
  interest_timeline?: string;
  notes?: string;
  assigned_to?: string;
  status?: string;
  score?: number;
  products?: LeadProduct[];
  created_at?: string;
  updated_at?: string;
}

export interface LeadStats {
  totalLeads: number;
  qualifiedLeads: number;
  pipelineValue: number;
  weightedValue: number;
  activeOpps: number;
  avgDeal: number;
}

export const leadsService = {
  async getStats(): Promise<LeadStats> {
    const { data } = await api.get('/leads/stats');
    return data.data;
  },

  async list(params: Record<string, any> = {}): Promise<{ data: Lead[]; pagination: any }> {
    const { data } = await api.get('/leads', { params });
    return data;
  },

  async getById(id: string): Promise<Lead> {
    const { data } = await api.get(`/leads/${id}`);
    return data.data;
  },

  async create(payload: Lead): Promise<Lead> {
    const { data } = await api.post('/leads', payload);
    return data.data;
  },

  async update(id: string, payload: Partial<Lead>): Promise<Lead> {
    const { data } = await api.put(`/leads/${id}`, payload);
    return data.data;
  },

  async remove(id: string): Promise<boolean> {
    const { data } = await api.delete(`/leads/${id}`);
    return data.success;
  },

  async convertToOpportunity(id: string): Promise<any> {
    const { data } = await api.post(`/leads/${id}/convert`);
    return data.data;
  },

  async addActivity(id: string, activity: {
    activity_type: string;
    subject?: string;
    description?: string;
    contact_method?: string;
  }): Promise<any> {
    const { data } = await api.post(`/leads/${id}/activities`, activity);
    return data.data;
  },

  async getPipelineCalendar(month: number, year: number): Promise<Record<string, any[]>> {
    const { data } = await api.get('/leads/pipeline-calendar', {
      params: { month, year }
    });
    return data.data;
  }
};
