import api from './api';

// ============ DOCUMENT ATTACHMENTS ============

export const attachmentService = {
  // Upload file
  upload: async (formData: FormData) => {
    const response = await api.post('/attachments/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Get attachments for a document
  getByDocument: async (documentType: string, documentId: string) => {
    const response = await api.get(`/attachments/${documentType}/${documentId}`);
    return response.data;
  },

  // Delete attachment
  delete: async (attachmentId: string) => {
    const response = await api.delete(`/attachments/${attachmentId}`);
    return response.data;
  },

  // Download attachment
  download: async (attachmentId: string) => {
    const response = await api.get(`/attachments/download/${attachmentId}`, {
      responseType: 'blob',
    });
    return response.data;
  },
};
