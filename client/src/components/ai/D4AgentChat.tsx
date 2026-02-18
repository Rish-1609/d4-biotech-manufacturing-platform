import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Send, Upload, Trash2, Database, ChevronDown, ChevronUp,
  RefreshCw, Cpu, Zap, AlertTriangle,
  Wrench, CheckCircle2, Loader2, Bot,
  History, ThumbsUp, ThumbsDown, Undo2, Plus, X, Table2, MessageSquare,
  Paperclip, Square, ShieldCheck, ShieldX, ShieldAlert,
} from 'lucide-react';
import { marked } from 'marked';
import {
  d4AgentService,
  D4StepUpdate,
  D4DatasetInfo,
  D4UploadResult,
  D4ChatSession,
  D4DbTable,
  AGENT_ICONS,
  AGENT_COLORS,
  AGENT_LABELS,
  ALL_AGENTS,
} from '../../services/d4AgentService';

// Configure marked for safe HTML output
marked.setOptions({
  breaks: true,
  gfm: true,
});

// ─── Types ───────────────────────────────────────────────────────────

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content?: string;
  taskId?: string;
  steps?: D4StepUpdate[];
  finalResponse?: string;
  pipelineAgents?: string[];
  isStreaming?: boolean;
  error?: string;
  timestamp: Date;
  feedbackRating?: number;
  attachedFile?: string;
}

interface UploadedFileInfo {
  name: string;
  type?: string;
  columns?: string[];
}

type ModelOption = 'gpt-4.1-mini' | 'gpt-4.1' | 'gpt-4o-mini' | 'gpt-4o';

// ─── Quick Actions ──────────────────────────────────────────────────

const QUICK_ACTIONS = [
  { icon: '📥', label: 'Load Sample Data', prompt: 'Load all sample datasets and tell me what is available' },
  { icon: '📊', label: 'Analyze Sales', prompt: 'Analyze the sales_data dataset - provide key statistics and insights' },
  { icon: '✅', label: 'Profile Quality', prompt: 'Run a full data quality profile on sales_data' },
  { icon: '📈', label: 'Visualize Sales', prompt: 'Create a visualization showing sales by product and region from sales_data' },
  { icon: '🔀', label: 'Map Datasets', prompt: 'Map attributes between sales_data and customer_data datasets' },
  { icon: '⚖️', label: 'Reconcile', prompt: 'Reconcile sales_data with inventory_data on the product column' },
  { icon: '📧', label: 'Read Inbox', prompt: 'Read my inbox and summarize recent emails' },
  { icon: '📅', label: 'Calendar', prompt: 'Show my calendar events for this week and find free slots' },
  { icon: '📄', label: 'Read PDF', prompt: 'List available documents and read any uploaded PDF' },
  { icon: '🔮', label: 'Forecast', prompt: 'Forecast future sales trends from sales_data using all methods' },
  { icon: '🌐', label: 'Scrape Web', prompt: 'Scrape https://en.wikipedia.org/wiki/Data_analysis and summarize the content' },
  { icon: '📝', label: 'Gen Report', prompt: 'Create a professional Word report of the sales_data analysis with charts, tables, and executive summary' },
  { icon: '🖥️', label: 'Go to Customers', prompt: 'Navigate to the customers page' },
  { icon: '🖥️', label: 'Add Supplier', prompt: 'Navigate to the suppliers page and open the Add Supplier modal' },
  { icon: '🗄️', label: 'Load DB Table', prompt: 'List all database tables and load the most relevant one' },
  { icon: '🎯', label: 'Review Performance', prompt: 'Analyze agent performance from feedback and suggest improvements' },
];

const WELCOME_CARDS = [
  { icon: '📥', title: 'Load & Explore', desc: 'Ingest sample datasets and explore their structure', prompt: 'Load all sample datasets (sales, customer, inventory) and describe what is in each one' },
  { icon: '✅', title: 'Quality Profile', desc: 'Check completeness, duplicates, and conformity', prompt: 'Load sales_data.csv and run a full data quality profile on it' },
  { icon: '📈', title: 'Analyze & Visualize', desc: 'Get insights and charts from your data', prompt: 'Load sales_data.csv, analyze it, and create a visualization of total sales by product' },
  { icon: '🗄️', title: 'Database Tables', desc: 'Load data directly from system database', prompt: 'List all database tables and show me what data is available in the system' },
  { icon: '📧', title: 'Email Inbox', desc: 'Read, search, and send emails', prompt: 'Read my inbox and give me a summary of recent emails' },
  { icon: '🔮', title: 'Forecast Trends', desc: 'Predict future values', prompt: 'Forecast future sales trends from sales_data using all forecasting methods' },
];

// ─── Component ──────────────────────────────────────────────────────

const D4AgentChat: React.FC = () => {
  // Core state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [model, setModel] = useState<ModelOption>('gpt-4.1-mini');
  const [connected, setConnected] = useState<boolean | null>(null);
  const [datasets, setDatasets] = useState<D4DatasetInfo[]>([]);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [showDatasets, setShowDatasets] = useState(false);
  const [showAgents, setShowAgents] = useState(false);

  // Session & history state
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [chatSessions, setChatSessions] = useState<D4ChatSession[]>([]);

  // Upload state (no auto-process)
  const [uploadedFile, setUploadedFile] = useState<UploadedFileInfo | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Database tables state
  const [showDbTables, setShowDbTables] = useState(false);
  const [dbTables, setDbTables] = useState<D4DbTable[]>([]);
  const [loadingDbTable, setLoadingDbTable] = useState<string | null>(null);
  const [attachedDbTable, setAttachedDbTable] = useState<D4DbTable | null>(null);

  // Cancel state
  const [currentTaskId, setCurrentTaskId] = useState<string | null>(null);

  // Feedback state
  const [feedbackSent, setFeedbackSent] = useState<Record<string, number>>({});

  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const navigate = useNavigate();

  // ─── Screen Command Executor ──────────────────────────────────────

  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const executeScreenCommands = useCallback(async (commands: any[]) => {
    for (const cmd of commands) {
      try {
        switch (cmd.action) {
          case 'navigate':
            if (cmd.route) navigate(cmd.route);
            await sleep(cmd.wait_ms || 1500);
            break;

          case 'click_button':
            if (cmd.button_text) {
              await sleep(500);
              const btn = Array.from(document.querySelectorAll('button'))
                .find(b => b.textContent?.toLowerCase().includes(cmd.button_text.toLowerCase()));
              if (btn) (btn as HTMLButtonElement).click();
            }
            await sleep(cmd.wait_ms || 1000);
            break;

          case 'wait':
            await sleep(cmd.wait_ms || 1000);
            break;

          case 'search_table': {
            await sleep(1000);
            const waitForTable = () => new Promise<void>(resolve => {
              let attempts = 0;
              const check = () => {
                const rows = document.querySelectorAll('tbody tr');
                if (rows.length > 0 || attempts++ > 10) resolve();
                else setTimeout(check, 500);
              };
              check();
            });
            await waitForTable();
            break;
          }

          case 'click_table_action': {
            if (!cmd.search_text) break;
            const tableRows = document.querySelectorAll('tbody tr');
            let targetRow: Element | null = null;
            for (const row of tableRows) {
              const nameCell = row.querySelector('td:first-child');
              if (nameCell?.textContent?.toLowerCase().includes(cmd.search_text.toLowerCase())) {
                targetRow = row;
                break;
              }
            }
            if (targetRow) {
              const action = (cmd.row_action || 'view').toLowerCase();
              const keywords = action === 'delete' ? ['delete', 'trash', 'remove'] :
                               action === 'edit' ? ['edit', 'update', 'pencil'] :
                               ['view', 'open', 'eye', 'details'];
              const buttons = Array.from(targetRow.querySelectorAll('button, a'));
              for (const b of buttons) {
                const combined = `${b.textContent || ''} ${b.getAttribute('title') || ''} ${b.getAttribute('aria-label') || ''}`.toLowerCase();
                if (keywords.some(k => combined.includes(k))) {
                  (b as HTMLElement).click();
                  break;
                }
              }
            }
            await sleep(cmd.wait_ms || 1500);
            break;
          }

          case 'fill_form': {
            if (!cmd.field_label || !cmd.field_value) break;
            await sleep(500);
            const labels = document.querySelectorAll('label');
            for (const label of labels) {
              if (label.textContent?.toLowerCase().includes(cmd.field_label.toLowerCase())) {
                const inputId = label.getAttribute('for');
                let formInput: HTMLInputElement | HTMLTextAreaElement | null = null;
                if (inputId) {
                  formInput = document.getElementById(inputId) as any;
                } else {
                  formInput = label.parentElement?.querySelector('input, textarea, select') as any;
                }
                if (formInput) {
                  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
                    window.HTMLInputElement.prototype, 'value'
                  )?.set;
                  if (nativeInputValueSetter) {
                    nativeInputValueSetter.call(formInput, cmd.field_value);
                    formInput.dispatchEvent(new Event('input', { bubbles: true }));
                    formInput.dispatchEvent(new Event('change', { bubbles: true }));
                  }
                }
                break;
              }
            }
            await sleep(300);
            break;
          }

          default:
            break;
        }
      } catch (e) {
        console.error('Screen command execution error:', e);
      }
    }
  }, [navigate]);

  const processScreenCommands = useCallback((response: string): string => {
    const regex = /<!--SCREEN_COMMANDS:(.*?):SCREEN_COMMANDS-->/s;
    const match = response.match(regex);
    if (match) {
      try {
        const payload = JSON.parse(match[1]);
        if (payload.screen_commands && Array.isArray(payload.screen_commands)) {
          executeScreenCommands(payload.screen_commands);
        }
      } catch (e) {
        console.error('Failed to parse screen commands:', e);
      }
      return response.replace(regex, '').trim();
    }
    return response;
  }, [executeScreenCommands]);

  // ─── Initialization ────────────────────────────────────────────────

  useEffect(() => {
    checkConnection();
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const checkConnection = async () => {
    try {
      await d4AgentService.healthCheck();
      setConnected(true);
      refreshDatasets();
    } catch {
      setConnected(false);
    }
  };

  const refreshDatasets = async () => {
    try {
      const ds = await d4AgentService.getDatasets();
      setDatasets(ds);
    } catch { /* ignore */ }
  };

  // ─── History ───────────────────────────────────────────────────────

  const fetchHistory = async () => {
    try {
      const sessions = await d4AgentService.getChatHistory();
      setChatSessions(sessions);
    } catch { /* ignore */ }
  };

  const handleLoadSession = async (sid: string) => {
    try {
      const session = await d4AgentService.getChatSession(sid);
      setSessionId(sid);
      const loaded: ChatMessage[] = session.messages.map(m => ({
        id: m.id,
        role: m.role,
        content: m.role === 'user' ? m.content : undefined,
        finalResponse: m.role === 'assistant' ? m.content : undefined,
        taskId: m.task_id,
        timestamp: new Date(m.timestamp),
      }));
      setMessages(loaded);
      setShowHistory(false);
    } catch { /* ignore */ }
  };

  const handleDeleteSession = async (sid: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this chat session?')) return;
    try {
      await d4AgentService.deleteChatSession(sid);
      setChatSessions(prev => prev.filter(s => s.id !== sid));
      if (sessionId === sid) {
        handleNewChat();
      }
    } catch { /* ignore */ }
  };

  const handleNewChat = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    setMessages([]);
    setSessionId(null);
    setUploadedFile(null);
    setAttachedDbTable(null);
    setCurrentTaskId(null);
    setIsProcessing(false);
    setFeedbackSent({});
  };

  // ─── Database Tables ──────────────────────────────────────────────

  const fetchDbTables = async () => {
    try {
      const tables = await d4AgentService.getDbTables();
      setDbTables(tables);
    } catch { /* ignore */ }
  };

  const handleLoadDbTable = async (tableName: string) => {
    // Attach DB table as a chip on the prompt instead of loading directly
    const table = dbTables.find(t => (t.table_name || t.name) === tableName);
    if (table) {
      setAttachedDbTable(table);
    }
  };

  // ─── Cancel Task ────────────────────────────────────────────────

  const handleCancelTask = async () => {
    if (!currentTaskId) return;
    try {
      await d4AgentService.cancelTask(currentTaskId);
    } catch { /* ignore - polling will catch the cancelled state */ }
  };

  // ─── Approval Response ─────────────────────────────────────────

  const handleApproval = async (taskId: string, approved: boolean) => {
    try {
      await d4AgentService.approveTask(taskId, approved);
    } catch { /* ignore - polling will pick up state change */ }
  };

  // ─── Feedback ──────────────────────────────────────────────────────

  const handleFeedback = async (taskId: string, rating: number, agents: string[], query: string) => {
    try {
      await d4AgentService.submitFeedback(taskId, rating, '', agents, query, sessionId || '');
      setFeedbackSent(prev => ({ ...prev, [taskId]: rating }));
      setMessages(prev => prev.map(m =>
        m.taskId === taskId ? { ...m, feedbackRating: rating } : m
      ));
    } catch { /* ignore */ }
  };

  // ─── Undo ──────────────────────────────────────────────────────────

  const handleUndo = async (taskId: string) => {
    if (!window.confirm('Undo the actions from this task?')) return;
    try {
      const result = await d4AgentService.undoTask(taskId);
      setMessages(prev => [...prev, {
        id: `undo-${Date.now()}`,
        role: 'assistant',
        finalResponse: `⏪ **Undo Applied**\n\n${result.message || 'Task actions have been reversed.'}`,
        timestamp: new Date(),
      }]);
      refreshDatasets();
    } catch (err: any) {
      setMessages(prev => [...prev, {
        id: `undo-error-${Date.now()}`,
        role: 'assistant',
        error: `Undo failed: ${err.message}`,
        timestamp: new Date(),
      }]);
    }
  };

  // ─── Scroll ────────────────────────────────────────────────────────

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // ─── Send Message ──────────────────────────────────────────────────

  const sendMessage = async (text?: string) => {
    let msg = (text || input).trim();
    if (!msg && !uploadedFile && !attachedDbTable) return;
    if (isProcessing) return;

    // If there's an uploaded file, include its context
    const attachedFileName = uploadedFile?.name;
    if (uploadedFile && !text) {
      const fileCtx = `[Attached file: ${uploadedFile.name}${uploadedFile.columns ? ` (columns: ${uploadedFile.columns.join(', ')})` : ''}]`;
      msg = msg ? `${fileCtx}\n${msg}` : `Load the uploaded file ${uploadedFile.name} and describe its contents`;
    }

    // If there's an attached DB table, LOAD it into the data store first, then include context
    const attachedTableName = attachedDbTable?.name;
    let dbLoadedAs = '';
    if (attachedDbTable && !text) {
      try {
        // Actually load the table data into the Python data_store so agents can find it
        const loadResult = await d4AgentService.loadDbTable(attachedDbTable.table_name || attachedDbTable.name);
        dbLoadedAs = loadResult?.loaded_as || `db_${attachedDbTable.table_name || attachedDbTable.name}`;
        const rowCount = loadResult?.data?.length || attachedDbTable.rows || 0;
        const dbCtx = `[DB table "${attachedDbTable.name}" has been loaded as dataset "${dbLoadedAs}" with ${rowCount} rows and columns: ${(loadResult?.columns || attachedDbTable.columns || []).join(', ')}]`;
        msg = msg ? `${dbCtx}\n${msg}` : `Analyze the database table "${attachedDbTable.name}" which is loaded as dataset "${dbLoadedAs}"`;
      } catch {
        // Fallback: just add text context if loading fails
        const dbCtx = `[Attached DB table: ${attachedDbTable.name} (${attachedDbTable.rows} rows, ${attachedDbTable.columns?.length || 0} columns)]`;
        msg = msg ? `${dbCtx}\n${msg}` : `Load data from the database table "${attachedDbTable.name}" and describe its contents`;
      }
    }

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: msg,
      attachedFile: attachedFileName,
      timestamp: new Date(),
    };

    const assistantMsg: ChatMessage = {
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      taskId: undefined,
      steps: [],
      pipelineAgents: [],
      isStreaming: true,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg, assistantMsg]);
    setInput('');
    setUploadedFile(null);
    setAttachedDbTable(null);
    setIsProcessing(true);

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    try {
      const { task_id, session_id } = await d4AgentService.startChat(msg, model, sessionId || undefined);
      setSessionId(session_id);
      setCurrentTaskId(task_id);

      setMessages(prev =>
        prev.map(m =>
          m.id === assistantMsg.id ? { ...m, taskId: task_id } : m
        )
      );

      // Start polling
      let renderedStepCount = 0;

      pollRef.current = setInterval(async () => {
        try {
          const progress = await d4AgentService.getTaskStatus(task_id);

          if (progress.steps && progress.steps.length > renderedStepCount) {
            const newSteps = progress.steps.slice(renderedStepCount);
            renderedStepCount = progress.steps.length;

            setMessages(prev =>
              prev.map(m => {
                if (m.id !== assistantMsg.id) return m;
                const updatedSteps = [...(m.steps || []), ...newSteps];
                const agents = new Set(m.pipelineAgents || []);
                newSteps.forEach(s => {
                  if (s.agent && s.agent !== 'direct_response') agents.add(s.agent);
                });
                return { ...m, steps: updatedSteps, pipelineAgents: Array.from(agents) };
              })
            );
          }

          if (progress.status === 'done') {
            if (pollRef.current) clearInterval(pollRef.current);
            pollRef.current = null;

            const rawResponse = progress.result?.final_response || 'No response generated.';
            const cleanedResponse = processScreenCommands(rawResponse);

            setMessages(prev =>
              prev.map(m =>
                m.id === assistantMsg.id
                  ? { ...m, isStreaming: false, finalResponse: cleanedResponse }
                  : m
              )
            );
            setIsProcessing(false);
            setCurrentTaskId(null);
            refreshDatasets();
          } else if (progress.status === 'error') {
            if (pollRef.current) clearInterval(pollRef.current);
            pollRef.current = null;

            setMessages(prev =>
              prev.map(m =>
                m.id === assistantMsg.id
                  ? { ...m, isStreaming: false, error: progress.result?.error || 'An unknown error occurred.' }
                  : m
              )
            );
            setIsProcessing(false);
            setCurrentTaskId(null);
          } else if (progress.status === 'cancelled') {
            if (pollRef.current) clearInterval(pollRef.current);
            pollRef.current = null;

            setMessages(prev =>
              prev.map(m =>
                m.id === assistantMsg.id
                  ? { ...m, isStreaming: false, finalResponse: '⏹️ **Task cancelled.** The pipeline was stopped before completion.' }
                  : m
              )
            );
            setIsProcessing(false);
            setCurrentTaskId(null);
          }
        } catch {
          // Network error during polling, keep trying
        }
      }, 1500);
    } catch (err: any) {
      setMessages(prev =>
        prev.map(m =>
          m.id === assistantMsg.id
            ? { ...m, isStreaming: false, error: err.message || 'Failed to reach D4 Agent backend.' }
            : m
        )
      );
      setIsProcessing(false);
    }
  };

  // ─── File Upload (no auto-process) ────────────────────────────────

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const result: D4UploadResult = await d4AgentService.uploadFile(file);
      if (result.status === 'uploaded') {
        setUploadedFile({
          name: result.filename,
          type: result.file_type,
          columns: result.preview_columns,
        });
      }
    } catch {
      setMessages(prev => [...prev, {
        id: `error-${Date.now()}`,
        role: 'assistant',
        error: 'File upload failed. Is the D4 Agent backend running?',
        timestamp: new Date(),
      }]);
    }
    setIsUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // ─── Clear / Reset ────────────────────────────────────────────────

  const handleClear = () => {
    if (window.confirm('Clear conversation history?')) {
      handleNewChat();
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Reset all data and clear conversation?')) return;
    try {
      await d4AgentService.reset();
      handleNewChat();
      setDatasets([]);
      refreshDatasets();
    } catch { /* ignore */ }
  };

  // ─── Key Handler ───────────────────────────────────────────────────

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // ─── Auto-resize textarea ─────────────────────────────────────────

  const handleTextareaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const ta = e.target;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 120) + 'px';
  };

  // ─── Connection Error ──────────────────────────────────────────────

  if (connected === false) {
    return (
      <div className="flex flex-col h-full gap-4 p-2">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <h3 className="font-semibold text-red-900">Connection Error</h3>
          </div>
          <p className="text-sm text-red-700 mb-3">
            Cannot connect to D4 Agent API. Make sure the Python backend is running on http://localhost:8501
          </p>
          <p className="text-sm text-red-600 mb-2 font-medium">To fix:</p>
          <div className="bg-red-100 rounded p-2 mb-3">
            <code className="text-xs text-red-800 block">cd "agentic-ai/Muliagentic flow"</code>
            <code className="text-xs text-red-800 block">pip install -r requirements.txt</code>
            <code className="text-xs text-red-800 block">python main.py</code>
          </div>
          <button
            onClick={checkConnection}
            className="w-full bg-red-600 hover:bg-red-700 text-white rounded-lg px-4 py-2 text-sm font-medium transition-colors"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (connected === null) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
      </div>
    );
  }

  // ─── Main Render ───────────────────────────────────────────────────

  return (
    <div className="flex h-full bg-white rounded-lg border border-gray-200 overflow-hidden" style={{ minHeight: 0 }}>

      {/* ─── History Sidebar ─────────────────────────────────────── */}
      {showHistory && (
        <div className="w-56 border-r bg-gray-50 flex flex-col flex-shrink-0">
          <div className="px-3 py-2 border-b flex items-center justify-between bg-white">
            <span className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
              <History className="h-3 w-3" /> Chat History
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => { handleNewChat(); setShowHistory(false); }}
                className="p-0.5 hover:bg-gray-100 rounded text-gray-400 hover:text-blue-600 transition-colors"
                title="New chat"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setShowHistory(false)}
                className="p-0.5 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-600 transition-colors"
                title="Close"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {chatSessions.length === 0 ? (
              <div className="p-3 text-center">
                <MessageSquare className="h-6 w-6 text-gray-300 mx-auto mb-2" />
                <p className="text-[10px] text-gray-400">No previous chats</p>
              </div>
            ) : (
              chatSessions.map(session => (
                <button
                  key={session.id}
                  onClick={() => handleLoadSession(session.id)}
                  className={`w-full text-left px-3 py-2 border-b border-gray-100 hover:bg-white transition-colors group ${
                    sessionId === session.id ? 'bg-blue-50 border-l-2 border-l-blue-500' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="text-[11px] font-medium text-gray-800 truncate flex-1">
                      {session.title || 'Untitled Chat'}
                    </div>
                    <button
                      onClick={(e) => handleDeleteSession(session.id, e)}
                      className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-red-100 rounded transition-all"
                      title="Delete session"
                    >
                      <Trash2 className="h-2.5 w-2.5 text-red-400" />
                    </button>
                  </div>
                  <div className="text-[9px] text-gray-500 truncate mt-0.5">{session.preview}</div>
                  <div className="text-[9px] text-gray-400 mt-0.5">
                    {session.message_count} messages · {new Date(session.updated_at).toLocaleDateString()}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* ─── Main Chat Area ──────────────────────────────────────── */}
      <div className="flex flex-col flex-1 min-w-0">

        {/* Header */}
        <div className="px-3 py-2 border-b bg-gradient-to-r from-blue-600 to-indigo-700 text-white flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                onClick={() => { setShowHistory(!showHistory); if (!showHistory) fetchHistory(); }}
                className="p-1 hover:bg-white/20 rounded transition-colors"
                title="Chat history"
              >
                <History className="h-3.5 w-3.5" />
              </button>
              <Bot className="h-4 w-4" />
              <h2 className="font-semibold text-sm">D4 Agent</h2>
              <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded-full">
                {ALL_AGENTS.length} agents
              </span>
              {sessionId && (
                <span className="text-[9px] bg-white/10 px-1.5 py-0.5 rounded-full truncate max-w-[80px]" title={`Session: ${sessionId}`}>
                  session
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={handleNewChat}
                className="p-1 hover:bg-white/20 rounded transition-colors"
                title="New chat"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <select
                value={model}
                onChange={e => setModel(e.target.value as ModelOption)}
                className="bg-white/20 text-white border-0 rounded px-1.5 py-0.5 text-[10px] cursor-pointer outline-none"
              >
                <option value="gpt-4.1-mini" className="text-gray-900">gpt-4.1-mini</option>
                <option value="gpt-4.1" className="text-gray-900">gpt-4.1</option>
                <option value="gpt-4o-mini" className="text-gray-900">gpt-4o-mini</option>
                <option value="gpt-4o" className="text-gray-900">gpt-4o</option>
              </select>
              <button onClick={handleClear} className="p-1 hover:bg-white/20 rounded" title="Clear history">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible Sections: Agents, Datasets, DB Tables, Quick Actions */}
        <div className="flex-shrink-0 border-b bg-gray-50 divide-y divide-gray-200">
          {/* Agents */}
          <button
            onClick={() => setShowAgents(!showAgents)}
            className="w-full flex items-center justify-between px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <Cpu className="h-3 w-3" /> Agents ({ALL_AGENTS.length})
            </span>
            {showAgents ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
          {showAgents && (
            <div className="px-3 py-2 flex flex-wrap gap-1">
              {ALL_AGENTS.map(a => (
                <span
                  key={a}
                  className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full"
                  style={{
                    background: `${AGENT_COLORS[a]}15`,
                    color: AGENT_COLORS[a],
                    border: `1px solid ${AGENT_COLORS[a]}30`,
                  }}
                >
                  {AGENT_ICONS[a]} {AGENT_LABELS[a]}
                </span>
              ))}
            </div>
          )}

          {/* Datasets */}
          <button
            onClick={() => { setShowDatasets(!showDatasets); if (!showDatasets) refreshDatasets(); }}
            className="w-full flex items-center justify-between px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <Database className="h-3 w-3" /> Datasets ({datasets.length})
            </span>
            {showDatasets ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
          {showDatasets && (
            <div className="px-3 py-2 max-h-40 overflow-y-auto">
              {datasets.length === 0 ? (
                <p className="text-[10px] text-gray-400 italic">No datasets loaded</p>
              ) : (
                datasets.map(ds => (
                  <button
                    key={ds.name}
                    onClick={() => sendMessage(`Describe the ${ds.name} dataset`)}
                    className="w-full text-left mb-1 p-1.5 rounded bg-white border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-colors"
                  >
                    <div className="text-[11px] font-medium text-gray-800">{ds.name}</div>
                    <div className="text-[9px] text-gray-500">
                      {ds.rows} rows, {ds.columns?.length || 0} cols
                    </div>
                  </button>
                ))
              )}

              {/* Database Tables sub-section */}
              <div className="mt-2 pt-2 border-t border-gray-200">
                <button
                  onClick={(e) => { e.stopPropagation(); setShowDbTables(!showDbTables); if (!showDbTables) fetchDbTables(); }}
                  className="w-full flex items-center justify-between text-[10px] font-medium text-gray-500 hover:text-gray-700 py-1 transition-colors"
                >
                  <span className="flex items-center gap-1">
                    <Table2 className="h-3 w-3" /> Load from Database ({dbTables.length})
                  </span>
                  {showDbTables ? <ChevronUp className="h-2.5 w-2.5" /> : <ChevronDown className="h-2.5 w-2.5" />}
                </button>
                {showDbTables && (
                  <div className="mt-1 max-h-32 overflow-y-auto space-y-0.5">
                    {dbTables.length === 0 ? (
                      <p className="text-[9px] text-gray-400 italic py-1">Loading tables...</p>
                    ) : (
                      dbTables.map(table => (
                        <button
                          key={table.name}
                          onClick={() => handleLoadDbTable(table.table_name || table.name)}
                          disabled={loadingDbTable === (table.table_name || table.name)}
                          className="w-full text-left p-1.5 rounded bg-emerald-50 border border-emerald-200 hover:border-emerald-400 hover:bg-emerald-100 transition-colors disabled:opacity-50"
                        >
                          <div className="flex items-center justify-between">
                            <div className="text-[10px] font-medium text-emerald-800">{table.name}</div>
                            {loadingDbTable === (table.table_name || table.name) ? (
                              <Loader2 className="h-2.5 w-2.5 animate-spin text-emerald-600" />
                            ) : (
                              <span className="text-[8px] text-emerald-600 bg-emerald-100 px-1 rounded">Load</span>
                            )}
                          </div>
                          <div className="text-[9px] text-emerald-600">
                            {table.rows != null ? `${table.rows} rows` : ''}{table.columns?.length ? ` · ${table.columns.length} cols` : ''}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <button
            onClick={() => setShowQuickActions(!showQuickActions)}
            className="w-full flex items-center justify-between px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <Zap className="h-3 w-3" /> Quick Actions
            </span>
            {showQuickActions ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
          {showQuickActions && (
            <div className="px-3 py-2 max-h-48 overflow-y-auto space-y-1">
              {QUICK_ACTIONS.map((qa, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(qa.prompt)}
                  disabled={isProcessing}
                  className="w-full text-left p-1.5 rounded bg-white border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-colors text-[11px] disabled:opacity-50"
                >
                  <span className="mr-1">{qa.icon}</span> {qa.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0">
          {messages.length === 0 ? (
            <WelcomeScreen onSend={sendMessage} />
          ) : (
            messages.map(msg => (
              <MessageBubble
                key={msg.id}
                message={msg}
                feedbackRating={msg.taskId ? feedbackSent[msg.taskId] : undefined}
                onFeedback={handleFeedback}
                onUndo={handleUndo}
                onApprove={handleApproval}
              />
            ))
          )}
          {isProcessing && (
            <div className="flex items-center gap-2 text-gray-400 text-xs px-2">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Agents are working...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Uploaded File Chip */}
        {(uploadedFile || isUploading) && (
          <div className="px-3 py-1.5 border-t bg-blue-50 flex-shrink-0">
            {isUploading ? (
              <div className="flex items-center gap-2 text-xs text-blue-600">
                <Loader2 className="h-3 w-3 animate-spin" />
                <span>Uploading file...</span>
              </div>
            ) : uploadedFile && (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 bg-white border border-blue-200 rounded-lg px-2.5 py-1.5 text-xs text-blue-800">
                  <Paperclip className="h-3 w-3 text-blue-500 flex-shrink-0" />
                  <span className="font-medium truncate max-w-[160px]">{uploadedFile.name}</span>
                  {uploadedFile.type && (
                    <span className="text-[9px] text-blue-500 bg-blue-50 px-1 rounded">{uploadedFile.type}</span>
                  )}
                  {uploadedFile.columns && uploadedFile.columns.length > 0 && (
                    <span className="text-[9px] text-blue-400">{uploadedFile.columns.length} cols</span>
                  )}
                  <button
                    onClick={() => setUploadedFile(null)}
                    className="p-0.5 hover:bg-blue-100 rounded ml-0.5 transition-colors"
                    title="Remove file"
                  >
                    <X className="h-3 w-3 text-blue-400 hover:text-blue-600" />
                  </button>
                </div>
                <span className="text-[10px] text-blue-500">Add a prompt and press Enter</span>
              </div>
            )}
          </div>
        )}

        {/* Attached DB Table Chip */}
        {attachedDbTable && (
          <div className="px-3 py-1.5 border-t bg-emerald-50 flex-shrink-0">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 bg-white border border-emerald-200 rounded-lg px-2.5 py-1.5 text-xs text-emerald-800">
                <Table2 className="h-3 w-3 text-emerald-500 flex-shrink-0" />
                <span className="font-medium truncate max-w-[160px]">{attachedDbTable.name}</span>
                <span className="text-[9px] text-emerald-500 bg-emerald-50 px-1 rounded">DB Table</span>
                {attachedDbTable.rows != null && (
                  <span className="text-[9px] text-emerald-400">{attachedDbTable.rows} rows</span>
                )}
                {attachedDbTable.columns?.length > 0 && (
                  <span className="text-[9px] text-emerald-400">{attachedDbTable.columns.length} cols</span>
                )}
                <button
                  onClick={() => setAttachedDbTable(null)}
                  className="p-0.5 hover:bg-emerald-100 rounded ml-0.5 transition-colors"
                  title="Remove table"
                >
                  <X className="h-3 w-3 text-emerald-400 hover:text-emerald-600" />
                </button>
              </div>
              <span className="text-[10px] text-emerald-500">Add a prompt and press Enter to load</span>
            </div>
          </div>
        )}

        {/* Input Area */}
        <div className="border-t bg-white p-2 flex-shrink-0">
          <div className="flex items-end gap-1.5">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-2 rounded-lg border border-gray-200 text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors flex-shrink-0"
              title="Upload file"
              disabled={isUploading}
            >
              <Upload className="h-4 w-4" />
            </button>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleTextareaInput}
              onKeyDown={handleKeyDown}
              placeholder={uploadedFile ? `Ask about ${uploadedFile.name}...` : attachedDbTable ? `Ask about ${attachedDbTable.name} table...` : 'Ask D4 Agent anything...'}
              disabled={isProcessing}
              rows={1}
              className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm resize-none outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-200 disabled:bg-gray-50 disabled:opacity-60"
              style={{ minHeight: 38, maxHeight: 120 }}
            />
            {isProcessing ? (
              <button
                onClick={handleCancelTask}
                className="p-2 rounded-lg bg-red-500 text-white hover:bg-red-600 transition-colors flex-shrink-0"
                title="Stop pipeline"
              >
                <Square className="h-4 w-4" />
              </button>
            ) : (
              <button
                onClick={() => sendMessage()}
                disabled={!input.trim() && !uploadedFile && !attachedDbTable}
                className="p-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex-shrink-0"
              >
                <Send className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="flex items-center justify-between mt-1 px-1">
            <button
              onClick={handleReset}
              className="text-[10px] text-gray-400 hover:text-red-500 transition-colors"
            >
              Reset all data
            </button>
            <button
              onClick={() => refreshDatasets()}
              className="text-[10px] text-gray-400 hover:text-blue-500 transition-colors flex items-center gap-0.5"
            >
              <RefreshCw className="h-2.5 w-2.5" /> Refresh datasets
            </button>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".csv,.xlsx,.xls,.json,.parquet,.docx,.pdf,.txt,.md"
          onChange={handleFileUpload}
        />
      </div>
    </div>
  );
};

// ─── Welcome Screen ──────────────────────────────────────────────────

const WelcomeScreen: React.FC<{ onSend: (text: string) => void }> = ({ onSend }) => (
  <div className="flex flex-col items-center justify-center h-full px-2 py-6">
    <Bot className="h-10 w-10 text-blue-500 mb-3" />
    <h3 className="text-base font-bold text-gray-800 mb-1">D4 Multi-Agent Platform</h3>
    <p className="text-xs text-gray-500 text-center mb-4 max-w-xs">
      Load, analyze, profile, visualize, map & reconcile data. Send emails, manage calendar, read PDFs, forecast trends, load database tables, and more.
    </p>
    <div className="grid grid-cols-2 gap-2 w-full max-w-xs">
      {WELCOME_CARDS.map((card, i) => (
        <button
          key={i}
          onClick={() => onSend(card.prompt)}
          className="text-left p-2.5 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-all group"
        >
          <div className="text-base mb-1">{card.icon}</div>
          <div className="text-xs font-semibold text-gray-800 group-hover:text-blue-700">{card.title}</div>
          <div className="text-[10px] text-gray-500 leading-tight">{card.desc}</div>
        </button>
      ))}
    </div>
  </div>
);

// ─── Message Bubble ──────────────────────────────────────────────────

interface MessageBubbleProps {
  message: ChatMessage;
  feedbackRating?: number;
  onFeedback: (taskId: string, rating: number, agents: string[], query: string) => void;
  onUndo: (taskId: string) => void;
  onApprove: (taskId: string, approved: boolean) => void;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, feedbackRating, onFeedback, onUndo, onApprove }) => {
  const { role, content, steps, finalResponse, pipelineAgents, isStreaming, error, taskId, attachedFile } = message;

  if (role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] bg-blue-600 text-white rounded-xl rounded-br-sm px-3 py-2 text-sm">
          {attachedFile && (
            <div className="flex items-center gap-1 mb-1 text-blue-200 text-[10px]">
              <Paperclip className="h-2.5 w-2.5" />
              <span>{attachedFile}</span>
            </div>
          )}
          {content}
        </div>
      </div>
    );
  }

  // Find user query for feedback (find preceding user message context)
  const userQuery = content || '';

  // Assistant message
  return (
    <div className="flex justify-start">
      <div className="max-w-[95%] w-full">
        {/* Pipeline Progress Bar */}
        {pipelineAgents && pipelineAgents.length > 0 && (
          <PipelineBar agents={pipelineAgents} steps={steps || []} />
        )}

        {/* Step Cards */}
        {steps && steps.length > 0 && (
          <StepCards steps={steps} taskId={taskId} onApprove={onApprove} />
        )}

        {/* Final Response (markdown) */}
        {finalResponse && (
          <div className="bg-gray-50 border border-gray-200 rounded-xl rounded-bl-sm p-3 mt-1">
            <div
              className="prose prose-sm max-w-none text-gray-800 
                [&_h3]:text-sm [&_h3]:font-bold [&_h3]:text-gray-900 [&_h3]:mt-3 [&_h3]:mb-1
                [&_h4]:text-xs [&_h4]:font-semibold [&_h4]:text-gray-800 [&_h4]:mt-2
                [&_p]:text-xs [&_p]:leading-relaxed [&_p]:mb-2
                [&_ul]:text-xs [&_ul]:pl-4 [&_ul]:mb-2
                [&_ol]:text-xs [&_ol]:pl-4 [&_ol]:mb-2
                [&_li]:mb-0.5
                [&_table]:text-[10px] [&_table]:w-full [&_table]:border-collapse
                [&_th]:bg-gray-100 [&_th]:px-2 [&_th]:py-1 [&_th]:border [&_th]:border-gray-300 [&_th]:text-left [&_th]:font-semibold
                [&_td]:px-2 [&_td]:py-1 [&_td]:border [&_td]:border-gray-200
                [&_pre]:bg-gray-900 [&_pre]:text-green-300 [&_pre]:p-2 [&_pre]:rounded-lg [&_pre]:text-[10px] [&_pre]:overflow-x-auto
                [&_code]:bg-gray-200 [&_code]:px-1 [&_code]:rounded [&_code]:text-[10px]
                [&_pre_code]:bg-transparent [&_pre_code]:p-0
                [&_hr]:border-gray-300 [&_hr]:my-3
                [&_strong]:text-blue-700
                [&_img]:max-w-full [&_img]:rounded-lg [&_img]:my-2
              "
              dangerouslySetInnerHTML={{ __html: marked.parse(
                finalResponse
                  // Rewrite markdown image refs: ![alt](outputs/...) or ![alt](/outputs/...)
                  .replace(/(!\[[^\]]*?\])\((\/?outputs\/[^)]+)\)/g, (_, prefix, path) =>
                    `${prefix}(${d4AgentService.getOutputUrl(path)})`
                  )
                  // Rewrite bare image filenames the LLM may reference (e.g. "chart_foo.png")
                  .replace(/(!\[[^\]]*?\])\(([a-zA-Z0-9_-]+\.(?:png|jpg|jpeg|svg|gif))\)/g, (_, prefix, file) =>
                    `${prefix}(${d4AgentService.getOutputUrl('outputs/' + file)})`
                  )
              ) as string }}
            />

            {/* Feedback & Undo bar */}
            {taskId && (
              <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-200">
                {/* Feedback buttons */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onFeedback(taskId, 1, pipelineAgents || [], userQuery)}
                    className={`p-1 rounded transition-colors ${
                      feedbackRating === 1
                        ? 'bg-green-100 text-green-600'
                        : 'text-gray-300 hover:text-green-500 hover:bg-green-50'
                    }`}
                    title="Good response"
                    disabled={feedbackRating !== undefined}
                  >
                    <ThumbsUp className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => onFeedback(taskId, -1, pipelineAgents || [], userQuery)}
                    className={`p-1 rounded transition-colors ${
                      feedbackRating === -1
                        ? 'bg-red-100 text-red-600'
                        : 'text-gray-300 hover:text-red-500 hover:bg-red-50'
                    }`}
                    title="Poor response"
                    disabled={feedbackRating !== undefined}
                  >
                    <ThumbsDown className="h-3 w-3" />
                  </button>
                  {feedbackRating !== undefined && (
                    <span className="text-[9px] text-gray-400 ml-1">
                      {feedbackRating === 1 ? 'Thanks!' : 'Noted'}
                    </span>
                  )}
                </div>

                {/* Undo button */}
                <button
                  onClick={() => onUndo(taskId)}
                  className="flex items-center gap-0.5 p-1 rounded text-gray-300 hover:text-amber-600 hover:bg-amber-50 transition-colors text-[10px]"
                  title="Undo this task"
                >
                  <Undo2 className="h-3 w-3" />
                  <span>Undo</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-3 py-2 mt-1">
            <div className="flex items-center gap-1.5 text-red-700 text-xs font-medium mb-1">
              <AlertTriangle className="h-3 w-3" /> Error
            </div>
            <p className="text-xs text-red-600">{error}</p>
          </div>
        )}

        {/* Streaming indicator */}
        {isStreaming && !error && (steps?.length ?? 0) === 0 && (
          <div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 mt-1 flex items-center gap-2">
            <Loader2 className="h-3 w-3 animate-spin text-blue-500" />
            <span className="text-xs text-gray-500">Planning agent is analyzing your request...</span>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Pipeline Bar ────────────────────────────────────────────────────

const PipelineBar: React.FC<{ agents: string[]; steps: D4StepUpdate[] }> = ({ agents, steps }) => {
  const getAgentState = (agent: string): 'active' | 'done' | 'error' | 'pending' | 'approval' | 'rejected' => {
    const agentSteps = steps.filter(s => s.agent === agent);
    if (agentSteps.some(s => s.type === 'rejected')) return 'rejected';
    if (agentSteps.some(s => s.type === 'error')) return 'error';
    if (agentSteps.some(s => s.type === 'done')) return 'done';
    if (agentSteps.some(s => s.type === 'approval_needed')) return 'approval';
    if (agentSteps.length > 0) return 'active';
    return 'pending';
  };

  return (
    <div className="flex flex-wrap gap-1 mb-1.5 px-1">
      {agents.map((agent, idx) => {
        const state = getAgentState(agent);
        return (
          <React.Fragment key={agent}>
            {idx > 0 && <span className="text-gray-300 text-[10px] self-center">›</span>}
            <span
              className={`inline-flex items-center gap-0.5 text-[9px] px-1.5 py-0.5 rounded-full font-medium transition-all ${
                state === 'done'
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : state === 'active'
                  ? 'bg-blue-50 text-blue-700 border border-blue-200 animate-pulse'
                  : state === 'error'
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : state === 'approval'
                  ? 'bg-orange-50 text-orange-700 border border-orange-200 animate-pulse'
                  : state === 'rejected'
                  ? 'bg-red-50 text-red-600 border border-red-200 line-through'
                  : 'bg-gray-50 text-gray-400 border border-gray-200'
              }`}
            >
              {AGENT_ICONS[agent] || '⚙️'} {AGENT_LABELS[agent] || agent}
              {state === 'done' && <CheckCircle2 className="h-2 w-2 ml-0.5" />}
              {state === 'active' && <Loader2 className="h-2 w-2 ml-0.5 animate-spin" />}
              {state === 'approval' && <ShieldAlert className="h-2 w-2 ml-0.5" />}
              {state === 'rejected' && <ShieldX className="h-2 w-2 ml-0.5" />}
            </span>
          </React.Fragment>
        );
      })}
    </div>
  );
};

// ─── Step Cards ──────────────────────────────────────────────────────

const StepCards: React.FC<{ steps: D4StepUpdate[]; taskId?: string; onApprove?: (taskId: string, approved: boolean) => void }> = ({ steps, taskId, onApprove }) => {
  const [expanded, setExpanded] = useState(false);

  const visibleSteps = expanded ? steps : steps.slice(-4);
  const hasHidden = steps.length > 4 && !expanded;

  return (
    <div className="space-y-1 mb-1">
      {hasHidden && (
        <button
          onClick={() => setExpanded(true)}
          className="text-[10px] text-blue-500 hover:underline px-1"
        >
          Show {steps.length - 4} earlier steps...
        </button>
      )}
      {visibleSteps.map((step, i) => (
        <StepCard key={i} step={step} taskId={taskId} onApprove={onApprove} />
      ))}
    </div>
  );
};

const StepCard: React.FC<{ step: D4StepUpdate; taskId?: string; onApprove?: (taskId: string, approved: boolean) => void }> = ({ step, taskId, onApprove }) => {
  const [responded, setResponded] = useState(false);
  const icon = AGENT_ICONS[step.agent] || '⚙️';
  const label = AGENT_LABELS[step.agent] || step.agent;

  const borderColor =
    step.type === 'start' ? 'border-l-blue-400' :
    step.type === 'tool_call' ? 'border-l-amber-400' :
    step.type === 'tool_result' ? 'border-l-purple-400' :
    step.type === 'done' ? 'border-l-green-400' :
    step.type === 'error' ? 'border-l-red-400' :
    step.type === 'approval_needed' ? 'border-l-orange-400' :
    step.type === 'approved' ? 'border-l-emerald-400' :
    step.type === 'rejected' ? 'border-l-red-400' :
    'border-l-gray-300';

  const handleApproveClick = (approved: boolean) => {
    if (!taskId || !onApprove || responded) return;
    setResponded(true);
    onApprove(taskId, approved);
  };

  const renderContent = () => {
    switch (step.type) {
      case 'approval_needed':
        return (
          <>
            <div className="flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 text-orange-500" />
              <span className="font-semibold text-orange-700">Approval Required</span>
              <span className="text-[9px] px-1 py-0 rounded bg-orange-100 text-orange-600 animate-pulse">waiting</span>
            </div>
            <p className="text-[10px] text-gray-600 mt-1">{step.detail}</p>
            {!responded && taskId && onApprove && (
              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => handleApproveClick(true)}
                  className="flex items-center gap-1 px-3 py-1 text-[10px] font-medium rounded-lg bg-green-500 text-white hover:bg-green-600 transition-colors shadow-sm"
                >
                  <ShieldCheck className="h-3 w-3" /> Approve
                </button>
                <button
                  onClick={() => handleApproveClick(false)}
                  className="flex items-center gap-1 px-3 py-1 text-[10px] font-medium rounded-lg bg-red-500 text-white hover:bg-red-600 transition-colors shadow-sm"
                >
                  <ShieldX className="h-3 w-3" /> Reject
                </button>
              </div>
            )}
            {responded && (
              <p className="text-[10px] text-gray-400 mt-1 italic">Response sent...</p>
            )}
          </>
        );
      case 'approved':
        return (
          <>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span className="font-medium text-emerald-700">{label}</span>
              <span className="text-[9px] px-1 py-0 rounded bg-emerald-100 text-emerald-600">approved</span>
            </div>
            {step.detail && (
              <p className="text-[10px] text-gray-500 mt-0.5">{step.detail}</p>
            )}
          </>
        );
      case 'rejected':
        return (
          <>
            <div className="flex items-center gap-1.5">
              <ShieldX className="h-3.5 w-3.5 text-red-500" />
              <span className="font-medium text-red-700">{label}</span>
              <span className="text-[9px] px-1 py-0 rounded bg-red-100 text-red-600">rejected</span>
            </div>
            {step.detail && (
              <p className="text-[10px] text-red-500 mt-0.5">{step.detail}</p>
            )}
          </>
        );
      case 'start':
        return (
          <>
            <div className="flex items-center gap-1.5">
              <span>{icon}</span>
              <span className="font-medium">{label}</span>
              <span className="text-[9px] px-1 py-0 rounded bg-blue-100 text-blue-600">starting</span>
            </div>
            {step.detail && (
              <p className="text-[10px] text-gray-500 mt-0.5 line-clamp-2">{step.detail}</p>
            )}
          </>
        );
      case 'tool_call': {
        let argsStr = '';
        try {
          const args = JSON.parse(step.args || '{}');
          argsStr = Object.entries(args)
            .map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`)
            .join(', ');
        } catch { argsStr = step.args || ''; }
        return (
          <>
            <div className="flex items-center gap-1.5">
              <Wrench className="h-3 w-3 text-amber-500" />
              <span className="font-medium">Tool: <code className="text-[10px] bg-gray-100 px-1 rounded">{step.tool}</code></span>
            </div>
            {argsStr && <p className="text-[10px] text-gray-500 mt-0.5 truncate">{argsStr}</p>}
          </>
        );
      }
      case 'tool_result': {
        let preview = '';
        try {
          const r = JSON.parse(step.result || '{}');
          if (r.status) preview += `Status: ${r.status}`;
          if (r.dataset_name) preview += ` | Dataset: ${r.dataset_name}`;
          if (r.rows !== undefined) preview += ` | ${r.rows} rows`;
          if (r.overall_quality_score !== undefined) preview += ` | Quality: ${r.overall_quality_score}%`;
          if (r.reconciliation_score_pct !== undefined) preview += ` | Recon: ${r.reconciliation_score_pct}%`;
          if (!preview) preview = (step.result || '').substring(0, 150);
        } catch {
          preview = (step.result || '').substring(0, 150);
        }

        let imagePath = '';
        try {
          const r = JSON.parse(step.result || '{}');
          if (r.web_path) imagePath = d4AgentService.getOutputUrl(r.web_path);
        } catch { /* ignore */ }
        if (step.chart_path) imagePath = d4AgentService.getOutputUrl(step.chart_path);

        return (
          <>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3 w-3 text-purple-500" />
              <span className="font-medium">Result: {step.tool}</span>
            </div>
            {preview && <p className="text-[10px] text-gray-500 mt-0.5 truncate">{preview}</p>}
            {imagePath && (
              <img
                src={imagePath}
                alt="Chart output"
                className="mt-1 max-w-full rounded-lg border border-gray-200"
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
              />
            )}
          </>
        );
      }
      case 'done':
        return (
          <>
            <div className="flex items-center gap-1.5">
              <span>{icon}</span>
              <span className="font-medium">{label}</span>
              <span className="text-[9px] px-1 py-0 rounded bg-green-100 text-green-600">done</span>
            </div>
            {step.detail && (
              <p className="text-[10px] text-gray-500 mt-0.5 line-clamp-2">{step.detail}</p>
            )}
          </>
        );
      case 'error':
        return (
          <>
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="h-3 w-3 text-red-500" />
              <span className="font-medium text-red-700">{label} Error</span>
            </div>
            {step.detail && (
              <p className="text-[10px] text-red-500 mt-0.5">{step.detail}</p>
            )}
          </>
        );
      default:
        return <p className="text-[10px] text-gray-500">{step.detail || JSON.stringify(step)}</p>;
    }
  };

  return (
    <div className={`bg-gray-50 border border-gray-200 border-l-[3px] ${borderColor} rounded-r-lg px-2 py-1.5 text-[11px] text-gray-700`}>
      {renderContent()}
    </div>
  );
};

export default D4AgentChat;
