import api from './api';

export interface ChangeRequest {
  change_id: string;
  request_type: 'CREATE' | 'UPDATE' | 'DELETE';
  entity_type: string;
  entity_id: string | null;
  requested_changes: string;
  current_values: string | null;
  justification: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requested_by: string;
  reviewed_by: string | null;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  requested_at: string;
  reviewed_at: string | null;
}

export interface CreateChangeRequestData {
  request_type: 'CREATE' | 'UPDATE' | 'DELETE';
  entity_id?: string;
  requested_changes: any;
  current_values?: any;
  justification?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
}

export interface BOMUpdateRequestData {
  requested_changes: {
    version?: string;
    status?: string;
    approved_by?: string;
    items?: any[];
    packingMaterials?: any[];
    subAssemblies?: any[];
  };
  justification?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
}

export interface BOMDeleteRequestData {
  justification?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
}

export interface TestConfigurationUpdateRequestData {
  requested_changes: {
    test_name?: string;
    test_code?: string;
    category?: string;
    test_method?: string;
    expected_range?: string;
    units?: string;
    acceptance_criteria?: string;
    is_mandatory?: boolean;
    priority?: string;
  };
  justification?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
}

export interface TestConfigurationDeleteRequestData {
  justification?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
}

export const changeRequestService = {
  // Get all change requests
  getChangeRequests: async (filters?: {
    status?: string;
    request_type?: string;
    entity_type?: string;
  }): Promise<{ success: boolean; data: ChangeRequest[] }> => {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.request_type) params.append('request_type', filters.request_type);
    if (filters?.entity_type) params.append('entity_type', filters.entity_type);
    
    const response = await api.get(`/production/bom/change-requests?${params.toString()}`);
    return response.data;
  },

  // Create general change request
  createChangeRequest: async (data: CreateChangeRequestData): Promise<{ success: boolean; data: ChangeRequest }> => {
    const response = await api.post('/production/bom/change-request', data);
    return response.data;
  },

  // Request BOM update
  requestBOMUpdate: async (bomId: string, data: BOMUpdateRequestData): Promise<{ success: boolean; data: ChangeRequest }> => {
    const changeRequestData = {
      request_type: 'UPDATE' as const,
      entity_type: 'BOM',
      entity_id: bomId,
      requested_changes: data.requested_changes,
      justification: data.justification || '',
      priority: data.priority || 'MEDIUM'
    };
    const response = await api.post('/production/bom/change-request', changeRequestData);
    return response.data;
  },

  // Request BOM deletion
  requestBOMDelete: async (bomId: string, data: BOMDeleteRequestData): Promise<{ success: boolean; data: ChangeRequest }> => {
    const changeRequestData = {
      request_type: 'DELETE' as const,
      entity_type: 'BOM',
      entity_id: bomId,
      requested_changes: { delete: true },
      justification: data.justification || 'Deletion requested',
      priority: data.priority || 'MEDIUM'
    };
    const response = await api.post('/production/bom/change-request', changeRequestData);
    return response.data;
  },

  // Approve change request (admin only)
  approveChangeRequest: async (changeId: string, comments?: string): Promise<{ success: boolean; data: ChangeRequest }> => {
    const response = await api.put(`/production/bom/change-requests/${changeId}/approve`, { comments });
    return response.data;
  },

  // Reject change request (admin only)
  rejectChangeRequest: async (changeId: string, comments?: string): Promise<{ success: boolean; data: ChangeRequest }> => {
    const response = await api.put(`/production/bom/change-requests/${changeId}/reject`, { comments });
    return response.data;
  },

  // Get specific change request
  getChangeRequest: async (changeId: string): Promise<{ success: boolean; data: ChangeRequest }> => {
    const response = await api.get(`/production/bom/change-requests/${changeId}`);
    return response.data;
  },

  // Helper function to parse JSON fields
  parseChangeRequestData: (changeRequest: ChangeRequest) => {
    try {
      return {
        ...changeRequest,
        requestedChanges: JSON.parse(changeRequest.requested_changes),
        currentValues: changeRequest.current_values ? JSON.parse(changeRequest.current_values) : null
      };
    } catch (error) {
      console.error('Error parsing change request data:', error);
      return {
        ...changeRequest,
        requestedChanges: {},
        currentValues: null
      };
    }
  },

  // ====================================================
  // TEST CONFIGURATION CHANGE REQUESTS
  // ====================================================

  // Get test configuration change requests
  getTestConfigurationChangeRequests: async (filters?: {
    status?: string;
    request_type?: string;
  }): Promise<{ success: boolean; data: ChangeRequest[] }> => {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.request_type) params.append('request_type', filters.request_type);
    
    const response = await api.get(`/qc-setup/test-configurations/change-requests?${params.toString()}`);
    return response.data;
  },

  // Request test configuration update
  requestTestConfigurationUpdate: async (testConfigId: string, data: TestConfigurationUpdateRequestData): Promise<{ success: boolean; data: ChangeRequest }> => {
    const changeRequestData = {
      request_type: 'UPDATE' as const,
      entity_id: testConfigId,
      requested_changes: data.requested_changes,
      justification: data.justification || '',
      priority: data.priority || 'MEDIUM'
    };
    const response = await api.post('/qc-setup/test-configurations/change-request', changeRequestData);
    return response.data;
  },

  // Request test configuration deletion
  requestTestConfigurationDelete: async (testConfigId: string, data: TestConfigurationDeleteRequestData): Promise<{ success: boolean; data: ChangeRequest }> => {
    const changeRequestData = {
      request_type: 'DELETE' as const,
      entity_id: testConfigId,
      requested_changes: { delete: true },
      justification: data.justification || 'Deletion requested',
      priority: data.priority || 'MEDIUM'
    };
    const response = await api.post('/qc-setup/test-configurations/change-request', changeRequestData);
    return response.data;
  },

  // Approve test configuration change request
  approveTestConfigurationChangeRequest: async (changeId: string, comments?: string): Promise<{ success: boolean; data: ChangeRequest }> => {
    const response = await api.put(`/qc-setup/test-configurations/change-requests/${changeId}/approve`, { approved_by_comments: comments });
    return response.data;
  },

  // Reject test configuration change request
  rejectTestConfigurationChangeRequest: async (changeId: string, comments?: string): Promise<{ success: boolean; data: ChangeRequest }> => {
    const response = await api.put(`/qc-setup/test-configurations/change-requests/${changeId}/reject`, { rejection_reason: comments });
    return response.data;
  },

  // Helper function to format change request for display
  formatChangeRequestForDisplay: (changeRequest: ChangeRequest) => {
    const parsed = changeRequestService.parseChangeRequestData(changeRequest);
    
    const entityTypeLabels: Record<string, Record<string, string>> = {
      'BOM': {
        'CREATE': 'Create New BOM',
        'UPDATE': 'Update BOM',
        'DELETE': 'Delete BOM'
      },
      'TEST_CONFIGURATION': {
        'CREATE': 'Create Test Configuration',
        'UPDATE': 'Update Test Configuration',
        'DELETE': 'Delete Test Configuration'
      }
    };
    
    return {
      ...parsed,
      requestTypeLabel: entityTypeLabels[changeRequest.entity_type]?.[changeRequest.request_type] || changeRequest.request_type,
      statusLabel: {
        'PENDING': 'Pending Review',
        'APPROVED': 'Approved',
        'REJECTED': 'Rejected'
      }[changeRequest.status] || changeRequest.status,
      priorityLabel: {
        'LOW': 'Low',
        'MEDIUM': 'Medium', 
        'HIGH': 'High',
        'URGENT': 'Urgent'
      }[changeRequest.priority] || changeRequest.priority,
      formattedRequestedAt: new Date(changeRequest.requested_at).toLocaleDateString(),
      formattedReviewedAt: changeRequest.reviewed_at ? new Date(changeRequest.reviewed_at).toLocaleDateString() : null
    };
  }
};