import api from './api';

export interface AskRequest {
  query: string;
}

export interface AskResponse {
  success: boolean;
  data: {
    query: string;
    answer: string;
    context_used: boolean;
  };
}

export interface AgentRequest {
  action: string;
  parameters: Record<string, any>;
}

export interface AgentResponse {
  success: boolean;
  data: {
    action: string;
    result: {
      message: string;
      [key: string]: any;
    };
    executed_at: string;
  };
}

export interface AnalyzeRequest {
  type: 'inventory_optimization' | 'supplier_performance' | 'cost_optimization' | 'production_efficiency';
}

export interface AnalyzeResponse {
  success: boolean;
  data: {
    type: string;
    insights: string;
    metrics: Record<string, any>;
  };
}

export interface AgentChatRequest {
  message: string;
  sessionId: string;
}

export interface AgentChatResponse {
  success: boolean;
  data: {
    reply: string;
    session?: any;
    supplier_id?: string;
    operation_result?: any;
  };
}

export interface RagChatRequest {
  message: string;
  sessionId: string;
}

export interface RagChatResponse {
  success: boolean;
  data: {
    reply: string;
    suggestions?: string[];
  };
}

export const aiService = {
  // Ask AI questions about workspace data
  ask: async (request: AskRequest): Promise<AskResponse> => {
    try {
      const response = await api.post('/ai-insights/ask', request);
      return response.data;
    } catch (error: any) {
      throw {
        error: 'Failed to get AI response',
        message: error.response?.data?.message || 'Unable to process query',
        details: error.response?.data?.details
      };
    }
  },

  // Execute agent actions
  executeAgent: async (request: AgentRequest): Promise<AgentResponse> => {
    try {
      const response = await api.post('/ai-insights/agent', request);
      return response.data;
    } catch (error: any) {
      throw {
        error: 'Failed to execute agent action',
        message: error.response?.data?.message || 'Unable to execute action',
        details: error.response?.data?.details
      };
    }
  },

  // Get manufacturing insights
  analyze: async (request: AnalyzeRequest): Promise<AnalyzeResponse> => {
    try {
      const response = await api.post('/ai-insights/analyze', request);
      return response.data;
    } catch (error: any) {
      throw {
        error: 'Failed to get insights',
        message: error.response?.data?.message || 'Unable to analyze data',
        details: error.response?.data?.details
      };
    }
  },

  // Enhanced chat with agent (Multi-Agent System)
  chatWithAgent: async (message: string, sessionId: string): Promise<AgentChatResponse> => {
    try {
      const response = await api.post('/ai-insights/ai-agent/chat', { message, sessionId });
      return response.data;
    } catch (error: any) {
      throw {
        error: 'Failed to chat with agent',
        message: error.response?.data?.message || 'Unable to process agent chat',
        details: error.response?.data?.details
      };
    }
  },

  // RAG Chat with Sage AI
  async ragChat(message: string, sessionId: string): Promise<RagChatResponse> {
    const response = await api.post('/ai-insights/rag-chat', {
      message,
      sessionId
    });
    return response.data;
  },

  // Get available agent actions
  getAvailableActions: () => {
    return [
      {
        id: 'create_supplier',
        name: 'Create Supplier',
        description: 'Add a new supplier to the system',
        fields: ['name', 'email', 'phone', 'category', 'contact_person', 'address']
      },
      {
        id: 'add_sku',
        name: 'Add SKU',
        description: 'Create a new product SKU',
        fields: ['item_id', 'name', 'category', 'type', 'uom', 'moq', 'specification']
      },
      {
        id: 'create_rfq',
        name: 'Create RFQ',
        description: 'Generate a request for quotation',
        fields: ['title', 'job_number', 'deadline', 'delivery_date', 'delivery_address']
      },
      {
        id: 'send_email',
        name: 'Send Email',
        description: 'Send automated emails',
        fields: ['to', 'subject', 'message']
      },
      {
        id: 'update_stock',
        name: 'Update Stock',
        description: 'Update inventory levels',
        fields: ['stock_id', 'quantity', 'min_level', 'max_level']
      }
    ];
  },

  // CRUD Agent methods
  async crudOperation(action: 'create' | 'read' | 'update' | 'delete', entity: string, data?: any, query?: string) {
    const response = await api.post('/ai-insights/crud-agent', {
      action,
      entity,
      data,
      query
    });
    return response.data;
  },

  async createSupplier(supplierData: any) {
    return this.crudOperation('create', 'supplier', supplierData);
  },

  async getSuppliers(query?: string) {
    return this.crudOperation('read', 'supplier', undefined, query);
  },

  async updateSupplier(supplierId: string, updateData: any) {
    return this.crudOperation('update', 'supplier', { supplier_id: supplierId, ...updateData });
  },

  async deleteSupplier(supplierId: string) {
    return this.crudOperation('delete', 'supplier', { supplier_id: supplierId });
  },

  // Customer CRUD methods
  async createCustomer(customerData: any) {
    return this.crudOperation('create', 'customer', customerData);
  },

  async getCustomers(query?: string) {
    return this.crudOperation('read', 'customer', undefined, query);
  },

  async updateCustomer(customerId: string, updateData: any) {
    return this.crudOperation('update', 'customer', { customer_id: customerId, ...updateData });
  },

  async deleteCustomer(customerId: string) {
    return this.crudOperation('delete', 'customer', { customer_id: customerId });
  },

  // CRUD Chat Agent
  async crudChat(message: string, sessionId: string) {
    const response = await api.post('/ai-insights/crud-chat', {
      message,
      sessionId
    });
    return response.data;
  },
};
