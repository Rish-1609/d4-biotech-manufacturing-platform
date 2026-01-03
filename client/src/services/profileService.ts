import api from './api';

export type UserProfile = any;

export const profileService = {
  get: async (): Promise<UserProfile> => {
    const res = await api.get('/profile');
    return res.data.data;
  },
  updatePersonal: async (data: any) => {
    const res = await api.put('/profile/personal', data);
    return res.data;
  },
  updateProfessional: async (data: any) => {
    const res = await api.put('/profile/professional', data);
    return res.data;
  },
  updateContact: async (data: any) => {
    const res = await api.put('/profile/contact', data);
    return res.data;
  },
  updatePreferences: async (data: any) => {
    const res = await api.put('/profile/preferences', data);
    return res.data;
  },
  updateSecurity: async (data: any) => {
    const res = await api.put('/profile/security', data);
    return res.data;
  },
};


