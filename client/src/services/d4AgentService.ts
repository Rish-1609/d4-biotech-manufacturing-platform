/**
 * D4 Agent Service
 * Connects to the Multi-Agent Data Platform (FastAPI Python backend)
 * Running on port 8501
 * Features: Chat, Memory, History, Undo, Feedback, DB Tables
 */

const D4_AGENT_BASE_URL = 'http://localhost:8501';

export interface D4ChatRequest {
  message: string;
  model: string;
  session_id?: string;
}

export interface D4StepUpdate {
  agent: string;
  type: 'start' | 'tool_call' | 'tool_result' | 'done' | 'error' | 'approval_needed' | 'approved' | 'rejected';
  detail?: string;
  tool?: string;
  args?: string;
  result?: string;
  chart_path?: string;
  web_path?: string;
  timestamp?: string;
  instruction?: string;
}

export interface D4TaskProgress {
  status: 'running' | 'done' | 'error' | 'cancelled';
  steps: D4StepUpdate[];
  result: {
    plan?: Array<{ agent: string; instruction: string; depends_on?: number[] }>;
    results?: Array<{ agent: string; result: string }>;
    final_response?: string;
    error?: string;
  } | null;
  started_at?: string;
  session_id?: string;
  awaiting_approval?: boolean;
}

export interface D4DatasetInfo {
  name: string;
  rows: number;
  columns: string[];
  source?: string;
  dtypes?: Record<string, string>;
}

export interface D4SampleFile {
  filename: string;
  location: string;
  size_kb: number;
}

export interface D4UploadResult {
  status: string;
  filename: string;
  size_bytes: number;
  file_type?: string;
  path?: string;
  preview_columns?: string[];
  preview_rows?: number;
}

export interface D4ChatSession {
  id: string;
  title: string;
  message_count: number;
  created_at: string;
  updated_at: string;
  preview: string;
}

export interface D4ChatSessionFull {
  id: string;
  title: string;
  messages: Array<{
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
    task_id?: string;
    agent?: string;
    plan?: any[];
    metadata?: any;
  }>;
  created_at: string;
  updated_at: string;
}

export interface D4DbTable {
  name: string;
  table_name: string;
  rows: number;
  columns: string[];
  field_types?: Record<string, string>;
}

export interface D4UndoInfo {
  task_id: string;
  actions: Array<{
    action_type: string;
    details: any;
    reversible: boolean;
    undone: boolean;
    timestamp: string;
  }>;
  can_undo: boolean;
}

// Agent metadata
export const AGENT_ICONS: Record<string, string> = {
  planning: '🧠',
  ingestion: '📥',
  analysis: '📊',
  profiling: '✅',
  visualization: '📈',
  mapping: '🔀',
  reconciliation: '⚖️',
  email: '📧',
  calendar: '📅',
  document: '📄',
  forecasting: '🔮',
  web: '🌐',
  snowflake: '❄️',
  databricks: '🧱',
  tableau: '📉',
  powerbi: '⚡',
  reflection: '🔍',
  reporting: '📝',
  screen: '🖥️',
  data_loader: '🗄️',
  reinforcement: '🎯',
  transform: '🔄',
  direct_response: '💬',
  // Communication
  slack: '💬',
  teams: '👥',
  whatsapp: '📱',
  discord: '🎮',
  twilio_sms: '📲',
  telegram: '✈️',
  // CRM
  hubspot: '🧡',
  salesforce: '☁️',
  pipedrive: '🔧',
  // Cloud storage
  aws_s3: '🪣',
  google_drive: '📁',
  dropbox: '📦',
  // Productivity
  google_sheets: '📋',
  notion: '📓',
  confluence: '📖',
  // Databases
  mongodb: '🍃',
  bigquery: '🔎',
  mysql_db: '🐬',
  pinecone: '🌲',
  // Project management & finance
  jira: '🎫',
  stripe: '💳',
  // Payment / Accounting
  razorpay: '💸',
  quickbooks: '📒',
  plaid: '🏦',
  xero: '📊',
  // IoT / Industrial
  azure_iot: '📡',
  opcua: '🏭',
  // MCP
  mcp: '🔌',
  // AI Operations
  ai_test: '🧪',
  ai_fix: '🔧',
};

export const AGENT_COLORS: Record<string, string> = {
  planning: '#3b82f6',
  ingestion: '#8b5cf6',
  analysis: '#f59e0b',
  profiling: '#22c55e',
  visualization: '#ec4899',
  mapping: '#06b6d4',
  reconciliation: '#f97316',
  email: '#ef4444',
  calendar: '#14b8a6',
  document: '#a855f7',
  forecasting: '#eab308',
  web: '#0ea5e9',
  snowflake: '#29b5e8',
  databricks: '#ff3621',
  tableau: '#e97627',
  powerbi: '#f2c811',
  reflection: '#10b981',
  reporting: '#6366f1',
  screen: '#7c3aed',
  data_loader: '#059669',
  reinforcement: '#dc2626',
  transform: '#8b5cf6',
  direct_response: '#6b7280',
  // Communication
  slack: '#4A154B',
  teams: '#6264A7',
  whatsapp: '#25D366',
  discord: '#5865F2',
  twilio_sms: '#F22F46',
  telegram: '#0088cc',
  // CRM
  hubspot: '#FF7A59',
  salesforce: '#00A1E0',
  pipedrive: '#017737',
  // Cloud storage
  aws_s3: '#FF9900',
  google_drive: '#4285F4',
  dropbox: '#0061FF',
  // Productivity
  google_sheets: '#0F9D58',
  notion: '#000000',
  confluence: '#172B4D',
  // Databases
  mongodb: '#47A248',
  bigquery: '#4285F4',
  mysql_db: '#4479A1',
  pinecone: '#000000',
  // Project management & finance
  jira: '#0052CC',
  stripe: '#635BFF',
  // Payment / Accounting
  razorpay: '#072654',
  quickbooks: '#2CA01C',
  plaid: '#0A85EA',
  xero: '#13B5EA',
  // IoT / Industrial
  azure_iot: '#0078D4',
  opcua: '#FF6600',
  // MCP
  mcp: '#7C3AED',
  // AI Operations
  ai_test: '#059669',
  ai_fix: '#dc2626',
};

export const AGENT_LABELS: Record<string, string> = {
  planning: 'Planning',
  ingestion: 'Data Ingestion',
  analysis: 'Data Analysis',
  profiling: 'Data Profiling',
  visualization: 'Visualization',
  mapping: 'Data Mapping',
  reconciliation: 'Reconciliation',
  email: 'Email',
  calendar: 'Calendar',
  document: 'Document/PDF',
  forecasting: 'Forecasting',
  web: 'Web Scraper',
  snowflake: 'Snowflake',
  databricks: 'Databricks',
  tableau: 'Tableau',
  powerbi: 'Power BI',
  reflection: 'Reflection/QA',
  reporting: 'Reporting',
  screen: 'Screen Control',
  data_loader: 'Data Loader',
  reinforcement: 'Reinforcement',
  transform: 'Transform',
  direct_response: 'Assistant',
  // Communication
  slack: 'Slack',
  teams: 'Microsoft Teams',
  whatsapp: 'WhatsApp',
  discord: 'Discord',
  twilio_sms: 'Twilio SMS',
  telegram: 'Telegram',
  // CRM
  hubspot: 'HubSpot',
  salesforce: 'Salesforce',
  pipedrive: 'Pipedrive',
  // Cloud storage
  aws_s3: 'AWS S3',
  google_drive: 'Google Drive',
  dropbox: 'Dropbox',
  // Productivity
  google_sheets: 'Google Sheets',
  notion: 'Notion',
  confluence: 'Confluence',
  // Databases
  mongodb: 'MongoDB',
  bigquery: 'BigQuery',
  mysql_db: 'MySQL',
  pinecone: 'Pinecone',
  // Project management & finance
  jira: 'JIRA',
  stripe: 'Stripe',
  // Payment / Accounting
  razorpay: 'Razorpay',
  quickbooks: 'QuickBooks',
  plaid: 'Plaid',
  xero: 'Xero',
  // IoT / Industrial
  azure_iot: 'Azure IoT Hub',
  opcua: 'OPC-UA',
  // MCP
  mcp: 'MCP',
  // AI Operations
  ai_test: 'AI Test',
  ai_fix: 'AI Fix',
};

export const ALL_AGENTS = [
  'planning', 'ingestion', 'analysis', 'profiling', 'visualization',
  'mapping', 'reconciliation', 'email', 'calendar', 'document',
  'forecasting', 'web', 'snowflake', 'databricks', 'tableau',
  'powerbi', 'reflection', 'reporting', 'screen',
  'data_loader', 'reinforcement', 'transform',
  // Communication
  'slack', 'teams', 'whatsapp', 'discord', 'twilio_sms', 'telegram',
  // CRM
  'hubspot', 'salesforce', 'pipedrive',
  // Cloud storage
  'aws_s3', 'google_drive', 'dropbox',
  // Productivity
  'google_sheets', 'notion', 'confluence',
  // Databases
  'mongodb', 'bigquery', 'mysql_db', 'pinecone',
  // Project management & finance
  'jira', 'stripe',
  // Payment / Accounting
  'razorpay', 'quickbooks', 'plaid', 'xero',
  // IoT / Industrial
  'azure_iot', 'opcua',
  // MCP
  'mcp',
  // AI Operations
  'ai_test', 'ai_fix',
];

export const d4AgentService = {
  // ─── Core ──────────────────────────────────────────────
  async healthCheck(): Promise<{ status: string; agents: string[]; features: string[] }> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api`);
    if (!res.ok) throw new Error(`Health check failed: ${res.status}`);
    return res.json();
  },

  async startChat(message: string, model: string = 'gpt-4.1-mini', sessionId?: string): Promise<{ task_id: string; session_id: string }> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, model, session_id: sessionId || null }),
    });
    if (!res.ok) throw new Error(`Chat failed: ${res.status}`);
    return res.json();
  },

  async getTaskStatus(taskId: string): Promise<D4TaskProgress> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/chat/status/${taskId}`);
    if (!res.ok) throw new Error(`Status poll failed: ${res.status}`);
    return res.json();
  },

  async cancelTask(taskId: string): Promise<{ status: string; task_id: string }> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/chat/cancel/${taskId}`, { method: 'POST' });
    if (!res.ok) throw new Error(`Cancel failed: ${res.status}`);
    return res.json();
  },

  async approveTask(taskId: string, approved: boolean): Promise<{ status: string; task_id: string; agent?: string }> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/chat/approve/${taskId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approved }),
    });
    if (!res.ok) throw new Error(`Approval failed: ${res.status}`);
    return res.json();
  },

  async getApprovalStatus(taskId: string): Promise<{ pending: boolean; agent?: string; instruction?: string }> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/chat/approval/${taskId}`);
    if (!res.ok) throw new Error(`Approval check failed: ${res.status}`);
    return res.json();
  },

  // ─── Datasets ──────────────────────────────────────────
  async getDatasets(): Promise<D4DatasetInfo[]> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/datasets`);
    if (!res.ok) throw new Error(`Failed to get datasets: ${res.status}`);
    const data = await res.json();
    return data.datasets || [];
  },

  async getDatasetPreview(name: string, rows: number = 20): Promise<any> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/datasets/${name}?rows=${rows}`);
    if (!res.ok) throw new Error(`Failed to preview dataset: ${res.status}`);
    return res.json();
  },

  // ─── File Upload (no auto-process) ────────────────────
  async uploadFile(file: File): Promise<D4UploadResult> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/upload`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
    return res.json();
  },

  async getSampleFiles(): Promise<D4SampleFile[]> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/sample_files`);
    if (!res.ok) throw new Error(`Failed to list files: ${res.status}`);
    const data = await res.json();
    return data.files || [];
  },

  // ─── Chat History / Sessions ───────────────────────────
  async getChatHistory(limit: number = 50): Promise<D4ChatSession[]> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/history?limit=${limit}`);
    if (!res.ok) throw new Error(`Failed to get history: ${res.status}`);
    const data = await res.json();
    return data.sessions || [];
  },

  async getChatSession(sessionId: string): Promise<D4ChatSessionFull> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/history/${sessionId}`);
    if (!res.ok) throw new Error(`Failed to get session: ${res.status}`);
    return res.json();
  },

  async deleteChatSession(sessionId: string): Promise<void> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/history/${sessionId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(`Failed to delete session: ${res.status}`);
  },

  // ─── Feedback ──────────────────────────────────────────
  async submitFeedback(taskId: string, rating: number, comment: string = '',
                       agentsUsed: string[] = [], userQuery: string = '',
                       sessionId: string = ''): Promise<void> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/feedback/${taskId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rating,
        comment,
        agents_used: agentsUsed,
        user_query: userQuery,
        session_id: sessionId,
      }),
    });
    if (!res.ok) throw new Error(`Feedback failed: ${res.status}`);
  },

  // ─── Undo ─────────────────────────────────────────────
  async getUndoInfo(taskId: string): Promise<D4UndoInfo> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/undo/${taskId}`);
    if (!res.ok) throw new Error(`Failed to get undo info: ${res.status}`);
    return res.json();
  },

  async undoTask(taskId: string): Promise<any> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/undo/${taskId}`, { method: 'POST' });
    if (!res.ok) throw new Error(`Undo failed: ${res.status}`);
    return res.json();
  },

  // ─── Database Tables ──────────────────────────────────
  async getDbTables(): Promise<D4DbTable[]> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/db/tables`);
    if (!res.ok) throw new Error(`Failed to get DB tables: ${res.status}`);
    const data = await res.json();
    return data.tables || [];
  },

  async loadDbTable(name: string, limit: number = 1000): Promise<any> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/db/tables/${name}?limit=${limit}&load_as_dataset=true`);
    if (!res.ok) throw new Error(`Failed to load table: ${res.status}`);
    return res.json();
  },

  // ─── Utilities ─────────────────────────────────────────
  async reset(): Promise<void> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/reset`, { method: 'POST' });
    if (!res.ok) throw new Error(`Reset failed: ${res.status}`);
  },

  getOutputUrl(path: string): string {
    if (path.startsWith('http')) return path;
    const cleanPath = path.startsWith('/') ? path.slice(1) : path;
    return `${D4_AGENT_BASE_URL}/${cleanPath}`;
  },

  // ─── AI Tracker ────────────────────────────────────────
  async getTrackerAgents(): Promise<any> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/tracker/agents`);
    if (!res.ok) throw new Error(`Tracker agents failed: ${res.status}`);
    return res.json();
  },

  async getTrackerMetrics(): Promise<any> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/tracker/metrics`);
    if (!res.ok) throw new Error(`Tracker metrics failed: ${res.status}`);
    return res.json();
  },

  async getTrackerCredentials(): Promise<any> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/tracker/credentials`);
    if (!res.ok) throw new Error(`Tracker credentials failed: ${res.status}`);
    return res.json();
  },

  async updateAgentCredentials(agentName: string, envVars: Record<string, string>): Promise<any> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/tracker/credentials/${agentName}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ env_vars: envVars }),
    });
    if (!res.ok) throw new Error(`Update credentials failed: ${res.status}`);
    return res.json();
  },

  async testAgent(agentName: string): Promise<any> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/tracker/test/${agentName}`, { method: 'POST' });
    if (!res.ok) throw new Error(`Test agent failed: ${res.status}`);
    return res.json();
  },

  async testAllAgents(): Promise<any> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/tracker/test-all`, { method: 'POST' });
    if (!res.ok) throw new Error(`Test all agents failed: ${res.status}`);
    return res.json();
  },

  async diagnoseIssues(): Promise<any> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/tracker/fix/diagnose`, { method: 'POST' });
    if (!res.ok) throw new Error(`Diagnose failed: ${res.status}`);
    return res.json();
  },

  async autoFixDependencies(): Promise<any> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/tracker/fix/auto-fix`, { method: 'POST' });
    if (!res.ok) throw new Error(`Auto-fix failed: ${res.status}`);
    return res.json();
  },

  async getFixHistory(): Promise<any> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/tracker/fix/history`);
    if (!res.ok) throw new Error(`Fix history failed: ${res.status}`);
    return res.json();
  },

  async getTrackerWorkflows(): Promise<any> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/tracker/workflows`);
    if (!res.ok) throw new Error(`Tracker workflows failed: ${res.status}`);
    return res.json();
  },

  async getTrackerCosts(): Promise<any> {
    const res = await fetch(`${D4_AGENT_BASE_URL}/api/tracker/costs`);
    if (!res.ok) throw new Error(`Tracker costs failed: ${res.status}`);
    return res.json();
  },
};
