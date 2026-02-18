import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity, Brain, CheckCircle, XCircle, AlertTriangle, Settings,
  Play, RefreshCw, Search, ChevronDown, Eye, EyeOff,
  Zap, Clock, DollarSign, BarChart3, Shield, Wrench, Workflow,
  Server, Save, Loader2, ChevronUp, TrendingUp,
  Cpu, Hash, CreditCard, Layers, Receipt, PieChart
} from 'lucide-react';
import { d4AgentService, AGENT_ICONS, AGENT_LABELS } from '../../services/d4AgentService';
import toast from 'react-hot-toast';

// ─── Types ──────────────────────────────────────────────────────
interface AgentInfo {
  name: string;
  label: string;
  category: string;
  status: 'ready' | 'not_configured' | 'missing_deps' | 'error' | 'unknown';
  env_vars: Record<string, boolean>;
  deps: Record<string, boolean>;
  module_import: string;
  issues: string[];
  metrics: {
    invocations: number;
    successes: number;
    failures: number;
    avg_time_ms: number;
    total_cost_usd: number;
    last_used: string | null;
  };
}

interface CredentialInfo {
  is_set: boolean;
  masked: string;
}

interface AgentCredentials {
  category: string;
  credentials: Record<string, CredentialInfo>;
  all_configured: boolean;
}

interface WorkflowInfo {
  task_id: string;
  status: string;
  started_at: string;
  agents_used: string[];
  step_count: number;
  session_id: string;
}

interface DiagnoseResult {
  total_issues: number;
  auto_fixable: number;
  issues: Array<{
    agent: string;
    type: string;
    detail: string;
    auto_fixable: boolean;
    fix_command?: string;
    suggestion?: string;
  }>;
}

// ─── Status Badge ───────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { bg: string; text: string; icon: React.ReactNode; label: string }> = {
    ready: { bg: 'bg-emerald-100', text: 'text-emerald-700', icon: <CheckCircle className="w-3 h-3" />, label: 'Ready' },
    not_configured: { bg: 'bg-amber-100', text: 'text-amber-700', icon: <AlertTriangle className="w-3 h-3" />, label: 'Not Configured' },
    missing_deps: { bg: 'bg-orange-100', text: 'text-orange-700', icon: <AlertTriangle className="w-3 h-3" />, label: 'Missing Deps' },
    error: { bg: 'bg-red-100', text: 'text-red-700', icon: <XCircle className="w-3 h-3" />, label: 'Error' },
    unknown: { bg: 'bg-gray-100', text: 'text-gray-600', icon: <AlertTriangle className="w-3 h-3" />, label: 'Unknown' },
  };
  const c = config[status] || config.unknown;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${c.bg} ${c.text}`}>
      {c.icon} {c.label}
    </span>
  );
}

// ─── Tab Navigation ─────────────────────────────────────────────
const TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'agents', label: 'Agents', icon: Brain },
  { id: 'credentials', label: 'Tools & Credentials', icon: Settings },
  { id: 'workflows', label: 'Workflows', icon: Workflow },
  { id: 'costs', label: 'Costs', icon: DollarSign },
  { id: 'testfix', label: 'Test & Fix', icon: Wrench },
];

// ═══════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════
export default function AITracker() {
  const [activeTab, setActiveTab] = useState('overview');
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [credentials, setCredentials] = useState<Record<string, AgentCredentials>>({});
  const [workflows, setWorkflows] = useState<WorkflowInfo[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [costData, setCostData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Load data
  const loadData = useCallback(async (showToast = false) => {
    try {
      setRefreshing(true);
      const [agentData, credData, wfData, metricsData, costResult] = await Promise.all([
        d4AgentService.getTrackerAgents(),
        d4AgentService.getTrackerCredentials(),
        d4AgentService.getTrackerWorkflows(),
        d4AgentService.getTrackerMetrics(),
        d4AgentService.getTrackerCosts(),
      ]);
      setAgents(agentData.agents || []);
      setSummary(agentData.summary || {});
      setCredentials(credData.credentials || {});
      setWorkflows(wfData.workflows || []);
      setMetrics(metricsData);
      setCostData(costResult);
      if (showToast) toast.success('Data refreshed');
    } catch (err: any) {
      toast.error('Failed to load tracker data: ' + err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    // Auto-refresh every 30 seconds
    const interval = setInterval(() => loadData(), 30000);
    return () => clearInterval(interval);
  }, [loadData]);

  // Get unique categories
  const categories = ['All', ...Array.from(new Set(agents.map(a => a.category)))];

  // Filter agents
  const filteredAgents = agents.filter(a => {
    const matchesSearch = searchQuery === '' ||
      a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (AGENT_LABELS[a.name] || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || a.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <div className="text-center">
          <Loader2 className="w-10 h-10 text-blue-600 animate-spin mx-auto mb-3" />
          <p className="text-gray-500">Loading AI Tracker...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Activity className="w-7 h-7 text-blue-600" />
            AI Tracker
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Monitor, configure, and manage all {agents.length} AI agents in real-time
          </p>
        </div>
        <button
          onClick={() => loadData(true)}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors text-sm font-medium"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Tab Bar */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-1 -mb-px">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  isActive
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <OverviewTab agents={agents} summary={summary} metrics={metrics} workflows={workflows} />
      )}
      {activeTab === 'agents' && (
        <AgentsTab
          agents={filteredAgents}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          categoryFilter={categoryFilter}
          setCategoryFilter={setCategoryFilter}
          categories={categories}
          onRefresh={loadData}
        />
      )}
      {activeTab === 'credentials' && (
        <CredentialsTab credentials={credentials} onRefresh={loadData} />
      )}
      {activeTab === 'workflows' && (
        <WorkflowsTab workflows={workflows} />
      )}
      {activeTab === 'costs' && (
        <CostTab costData={costData} agents={agents} onRefresh={loadData} />
      )}
      {activeTab === 'testfix' && (
        <TestFixTab agents={agents} onRefresh={loadData} />
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// OVERVIEW TAB
// ═══════════════════════════════════════════════════════════════
function OverviewTab({
  agents, summary, metrics, workflows
}: {
  agents: AgentInfo[];
  summary: Record<string, number>;
  metrics: any;
  workflows: WorkflowInfo[];
}) {
  const readyCount = summary.ready || 0;
  const notConfigured = summary.not_configured || 0;
  const missingDeps = summary.missing_deps || 0;
  const errorCount = summary.error || 0;
  const totalAgents = agents.length;

  const kpiCards = [
    { label: 'Total Agents', value: totalAgents, icon: Brain, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Ready', value: readyCount, icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Not Configured', value: notConfigured, icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Errors', value: errorCount + missingDeps, icon: XCircle, color: 'text-red-600', bg: 'bg-red-50' },
    { label: 'Total Invocations', value: metrics?.total_invocations || 0, icon: Zap, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Success Rate', value: `${metrics?.success_rate || 0}%`, icon: Shield, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Avg Response', value: `${metrics?.avg_time_ms || 0}ms`, icon: Clock, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { label: 'Total Cost', value: `$${(metrics?.total_cost_usd || 0).toFixed(4)}`, icon: DollarSign, color: 'text-orange-600', bg: 'bg-orange-50' },
  ];

  // Group agents by category for donut-style display
  const byCategory: Record<string, AgentInfo[]> = {};
  agents.forEach(a => {
    if (!byCategory[a.category]) byCategory[a.category] = [];
    byCategory[a.category].push(a);
  });

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpiCards.map(kpi => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">{kpi.label}</span>
                <div className={`p-2 rounded-lg ${kpi.bg}`}>
                  <Icon className={`w-4 h-4 ${kpi.color}`} />
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-900">{kpi.value}</p>
            </div>
          );
        })}
      </div>

      {/* Category Breakdown + Recent Workflows */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Agent Categories */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Server className="w-4 h-4 text-gray-400" />
            Agents by Category
          </h3>
          <div className="space-y-3">
            {Object.entries(byCategory).map(([cat, catAgents]) => {
              const ready = catAgents.filter(a => a.status === 'ready').length;
              const pct = Math.round((ready / catAgents.length) * 100);
              return (
                <div key={cat}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="font-medium text-gray-700">{cat}</span>
                    <span className="text-gray-500">{ready}/{catAgents.length} ready</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all ${pct === 100 ? 'bg-emerald-500' : pct > 50 ? 'bg-blue-500' : 'bg-amber-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Workflows */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Workflow className="w-4 h-4 text-gray-400" />
            Recent Workflows
          </h3>
          {workflows.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No workflow executions yet</p>
          ) : (
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {workflows.slice(0, 10).map(wf => (
                <div key={wf.task_id} className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg text-sm">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${
                        wf.status === 'done' ? 'bg-emerald-500' :
                        wf.status === 'running' ? 'bg-blue-500 animate-pulse' :
                        wf.status === 'error' ? 'bg-red-500' : 'bg-gray-400'
                      }`} />
                      <span className="font-medium text-gray-700">{wf.agents_used.length} agents</span>
                      <span className="text-gray-400">|</span>
                      <span className="text-gray-500">{wf.step_count} steps</span>
                    </div>
                  </div>
                  <span className="text-xs text-gray-400">
                    {wf.started_at ? new Date(wf.started_at).toLocaleTimeString() : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* All Agents Mini Grid */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">All Agents Status</h3>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-2">
          {agents.map(a => (
            <div
              key={a.name}
              title={`${AGENT_LABELS[a.name] || a.name}\nStatus: ${a.status}\nCategory: ${a.category}`}
              className={`flex flex-col items-center p-2 rounded-lg border text-center cursor-default transition-colors ${
                a.status === 'ready'
                  ? 'border-emerald-200 bg-emerald-50/50'
                  : a.status === 'not_configured'
                  ? 'border-amber-200 bg-amber-50/50'
                  : 'border-red-200 bg-red-50/50'
              }`}
            >
              <span className="text-lg">{AGENT_ICONS[a.name] || '🤖'}</span>
              <span className="text-[10px] font-medium text-gray-600 mt-1 leading-tight truncate w-full">
                {AGENT_LABELS[a.name] || a.name}
              </span>
              <span className={`w-1.5 h-1.5 rounded-full mt-1 ${
                a.status === 'ready' ? 'bg-emerald-500' :
                a.status === 'not_configured' ? 'bg-amber-500' : 'bg-red-500'
              }`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// AGENTS TAB
// ═══════════════════════════════════════════════════════════════
function AgentsTab({
  agents, searchQuery, setSearchQuery, categoryFilter, setCategoryFilter, categories, onRefresh
}: {
  agents: AgentInfo[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  categoryFilter: string;
  setCategoryFilter: (c: string) => void;
  categories: string[];
  onRefresh: () => void;
}) {
  const [expandedAgent, setExpandedAgent] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);

  const handleTestAgent = async (name: string) => {
    setTesting(name);
    try {
      const result = await d4AgentService.testAgent(name);
      if (result.status === 'ready') {
        toast.success(`${AGENT_LABELS[name] || name} is ready!`);
      } else {
        toast.error(`${AGENT_LABELS[name] || name}: ${result.issues?.join(', ') || result.status}`);
      }
      onRefresh();
    } catch (err: any) {
      toast.error(`Test failed: ${err.message}`);
    } finally {
      setTesting(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search agents..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {categories.map(c => (
            <option key={c} value={c}>{c} {c !== 'All' ? `(${agents.filter(a => a.category === c).length})` : ''}</option>
          ))}
        </select>
      </div>

      {/* Results Count */}
      <p className="text-xs text-gray-500">{agents.length} agent(s) shown</p>

      {/* Agent Cards */}
      <div className="space-y-2">
        {agents.map(agent => {
          const isExpanded = expandedAgent === agent.name;

          return (
            <div
              key={agent.name}
              className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-sm transition-shadow"
            >
              {/* Header Row */}
              <div
                className="flex items-center gap-3 p-4 cursor-pointer"
                onClick={() => setExpandedAgent(isExpanded ? null : agent.name)}
              >
                <span className="text-xl" style={{ filter: agent.status !== 'ready' ? 'grayscale(50%)' : 'none' }}>
                  {AGENT_ICONS[agent.name] || '🤖'}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-gray-900">
                      {AGENT_LABELS[agent.name] || agent.name}
                    </span>
                    <StatusBadge status={agent.status} />
                    <span className="text-xs text-gray-400 px-2 py-0.5 bg-gray-100 rounded-full">{agent.category}</span>
                  </div>
                  <div className="flex items-center gap-4 mt-1 text-xs text-gray-500">
                    <span className="flex items-center gap-1"><Zap className="w-3 h-3" />{agent.metrics.invocations} calls</span>
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{agent.metrics.avg_time_ms}ms avg</span>
                    <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />${agent.metrics.total_cost_usd.toFixed(4)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={e => { e.stopPropagation(); handleTestAgent(agent.name); }}
                    disabled={testing === agent.name}
                    className="px-3 py-1.5 text-xs font-medium bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 transition-colors"
                  >
                    {testing === agent.name ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Test'}
                  </button>
                  {isExpanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                </div>
              </div>

              {/* Expanded Details */}
              {isExpanded && (
                <div className="border-t border-gray-100 p-4 bg-gray-50/50">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Environment Variables */}
                    <div>
                      <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Environment Variables</h4>
                      <div className="space-y-1">
                        {Object.entries(agent.env_vars).map(([key, isSet]) => (
                          <div key={key} className="flex items-center gap-2 text-xs">
                            {isSet ? (
                              <CheckCircle className="w-3 h-3 text-emerald-500 flex-shrink-0" />
                            ) : (
                              <XCircle className="w-3 h-3 text-red-400 flex-shrink-0" />
                            )}
                            <span className={`font-mono ${isSet ? 'text-gray-700' : 'text-red-500'}`}>{key}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Dependencies */}
                    <div>
                      <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Dependencies</h4>
                      {Object.keys(agent.deps).length === 0 ? (
                        <p className="text-xs text-gray-400">No external dependencies</p>
                      ) : (
                        <div className="space-y-1">
                          {Object.entries(agent.deps).map(([dep, installed]) => (
                            <div key={dep} className="flex items-center gap-2 text-xs">
                              {installed ? (
                                <CheckCircle className="w-3 h-3 text-emerald-500 flex-shrink-0" />
                              ) : (
                                <XCircle className="w-3 h-3 text-red-400 flex-shrink-0" />
                              )}
                              <span className={`font-mono ${installed ? 'text-gray-700' : 'text-red-500'}`}>{dep}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Metrics */}
                    <div>
                      <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Metrics</h4>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between"><span className="text-gray-500">Invocations:</span><span className="font-medium">{agent.metrics.invocations}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Successes:</span><span className="font-medium text-emerald-600">{agent.metrics.successes}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Failures:</span><span className="font-medium text-red-600">{agent.metrics.failures}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Avg Time:</span><span className="font-medium">{agent.metrics.avg_time_ms}ms</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Cost:</span><span className="font-medium">${agent.metrics.total_cost_usd.toFixed(4)}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Last Used:</span><span className="font-medium">{agent.metrics.last_used ? new Date(agent.metrics.last_used).toLocaleString() : 'Never'}</span></div>
                      </div>
                    </div>
                  </div>

                  {/* Issues */}
                  {agent.issues.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-gray-200">
                      <h4 className="text-xs font-semibold text-red-500 uppercase tracking-wide mb-2">Issues</h4>
                      <ul className="space-y-1">
                        {agent.issues.map((issue, i) => (
                          <li key={i} className="text-xs text-red-600 flex items-start gap-1.5">
                            <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                            {issue}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// CREDENTIALS TAB
// ═══════════════════════════════════════════════════════════════
function CredentialsTab({
  credentials, onRefresh
}: {
  credentials: Record<string, AgentCredentials>;
  onRefresh: () => void;
}) {
  const [editingAgent, setEditingAgent] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [showValues, setShowValues] = useState<Record<string, boolean>>({});
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  // Group by category
  const byCategory: Record<string, Array<{ name: string; cred: AgentCredentials }>> = {};
  Object.entries(credentials).forEach(([name, cred]) => {
    const cat = cred.category;
    if (!byCategory[cat]) byCategory[cat] = [];
    byCategory[cat].push({ name, cred });
  });

  // Initialize all categories as expanded
  useEffect(() => {
    const initial: Record<string, boolean> = {};
    Object.keys(byCategory).forEach(cat => { initial[cat] = true; });
    setExpandedCategories(prev => ({ ...initial, ...prev }));
  }, []);

  const startEditing = (agentName: string) => {
    const agentCreds = credentials[agentName];
    if (!agentCreds) return;
    const values: Record<string, string> = {};
    Object.keys(agentCreds.credentials).forEach(key => { values[key] = ''; });
    setEditValues(values);
    setEditingAgent(agentName);
  };

  const handleSave = async () => {
    if (!editingAgent) return;
    const nonEmpty: Record<string, string> = {};
    Object.entries(editValues).forEach(([k, v]) => { if (v.trim()) nonEmpty[k] = v.trim(); });
    if (Object.keys(nonEmpty).length === 0) {
      toast.error('Enter at least one credential value');
      return;
    }
    setSaving(true);
    try {
      await d4AgentService.updateAgentCredentials(editingAgent, nonEmpty);
      toast.success(`Credentials updated for ${AGENT_LABELS[editingAgent] || editingAgent}`);
      setEditingAgent(null);
      setEditValues({});
      onRefresh();
    } catch (err: any) {
      toast.error('Failed to save: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleCategory = (cat: string) => {
    setExpandedCategories(prev => ({ ...prev, [cat]: !prev[cat] }));
  };

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700">
        <strong>Configure credentials</strong> for each agent below. Values are saved to the server's .env file and take effect immediately.
        Masked values show the first 4 characters of existing credentials.
      </div>

      {Object.entries(byCategory).map(([category, agentList]) => (
        <div key={category} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {/* Category Header */}
          <button
            className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
            onClick={() => toggleCategory(category)}
          >
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-gray-900">{category}</h3>
              <span className="text-xs text-gray-400">
                {agentList.filter(a => a.cred.all_configured).length}/{agentList.length} configured
              </span>
            </div>
            {expandedCategories[category] ? (
              <ChevronUp className="w-4 h-4 text-gray-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-400" />
            )}
          </button>

          {expandedCategories[category] && (
            <div className="border-t border-gray-100">
              {agentList.map(({ name, cred }) => (
                <div key={name} className="border-b border-gray-50 last:border-b-0">
                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <span className="text-lg">{AGENT_ICONS[name] || '🤖'}</span>
                      <div>
                        <span className="font-medium text-sm text-gray-900">{AGENT_LABELS[name] || name}</span>
                        {cred.all_configured ? (
                          <span className="ml-2 inline-flex items-center gap-1 text-xs text-emerald-600">
                            <CheckCircle className="w-3 h-3" /> Configured
                          </span>
                        ) : (
                          <span className="ml-2 inline-flex items-center gap-1 text-xs text-amber-600">
                            <AlertTriangle className="w-3 h-3" /> Needs Setup
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => editingAgent === name ? setEditingAgent(null) : startEditing(name)}
                      className="text-xs font-medium text-blue-600 hover:text-blue-800 flex items-center gap-1"
                    >
                      <Settings className="w-3 h-3" />
                      {editingAgent === name ? 'Cancel' : 'Configure'}
                    </button>
                  </div>

                  {/* Credential Summary */}
                  <div className="px-4 pb-3 flex flex-wrap gap-2">
                    {Object.entries(cred.credentials).map(([varName, info]) => (
                      <span
                        key={varName}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono ${
                          info.is_set ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'
                        }`}
                      >
                        {info.is_set ? <CheckCircle className="w-2.5 h-2.5" /> : <XCircle className="w-2.5 h-2.5" />}
                        {varName}
                        {info.is_set && info.masked && (
                          <span className="text-gray-400 ml-1">({info.masked})</span>
                        )}
                      </span>
                    ))}
                  </div>

                  {/* Edit Form */}
                  {editingAgent === name && (
                    <div className="px-4 pb-4 pt-2 bg-gray-50/50 border-t border-gray-100">
                      <div className="space-y-3">
                        {Object.entries(cred.credentials).map(([varName, info]) => (
                          <div key={varName}>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              {varName}
                              {info.is_set && <span className="text-emerald-500 ml-1">(currently set)</span>}
                            </label>
                            <div className="relative">
                              <input
                                type={showValues[varName] ? 'text' : 'password'}
                                placeholder={info.is_set ? `Current: ${info.masked}` : 'Enter value...'}
                                value={editValues[varName] || ''}
                                onChange={e => setEditValues(prev => ({ ...prev, [varName]: e.target.value }))}
                                className="w-full px-3 py-2 pr-10 border border-gray-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                              />
                              <button
                                type="button"
                                onClick={() => setShowValues(prev => ({ ...prev, [varName]: !prev[varName] }))}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                              >
                                {showValues[varName] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="flex justify-end gap-2 mt-3">
                        <button
                          onClick={() => { setEditingAgent(null); setEditValues({}); }}
                          className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleSave}
                          disabled={saving}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1"
                        >
                          {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                          Save Credentials
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// WORKFLOWS TAB
// ═══════════════════════════════════════════════════════════════
function WorkflowsTab({ workflows }: { workflows: WorkflowInfo[] }) {
  return (
    <div className="space-y-4">
      {workflows.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <Workflow className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 text-sm">No workflow executions recorded yet.</p>
          <p className="text-gray-400 text-xs mt-1">Workflows will appear here as you use the AI chat.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/80">
                <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wide px-4 py-3">Status</th>
                <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wide px-4 py-3">Task ID</th>
                <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wide px-4 py-3">Agents Used</th>
                <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wide px-4 py-3">Steps</th>
                <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wide px-4 py-3">Started</th>
              </tr>
            </thead>
            <tbody>
              {workflows.map(wf => (
                <tr key={wf.task_id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${
                      wf.status === 'done' ? 'bg-emerald-100 text-emerald-700' :
                      wf.status === 'running' ? 'bg-blue-100 text-blue-700' :
                      wf.status === 'error' ? 'bg-red-100 text-red-700' :
                      wf.status === 'cancelled' ? 'bg-gray-100 text-gray-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        wf.status === 'done' ? 'bg-emerald-500' :
                        wf.status === 'running' ? 'bg-blue-500 animate-pulse' :
                        wf.status === 'error' ? 'bg-red-500' : 'bg-gray-400'
                      }`} />
                      {wf.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{wf.task_id.slice(0, 8)}...</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {wf.agents_used.map(a => (
                        <span key={a} className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                          {AGENT_ICONS[a] || '🤖'} {AGENT_LABELS[a] || a}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{wf.step_count}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {wf.started_at ? new Date(wf.started_at).toLocaleString() : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// COST TAB
// ═══════════════════════════════════════════════════════════════

function MiniBar({ value, max, color = 'bg-blue-500' }: { value: number; max: number; color?: string }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div className="w-full bg-gray-100 rounded-full h-2">
      <div className={`h-2 rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function CostTab({
  costData, agents: _agents, onRefresh: _onRefresh,
}: {
  costData: any;
  agents: AgentInfo[];
  onRefresh: () => void;
}) {
  void _agents; void _onRefresh; // reserved for future use
  const [costView, setCostView] = useState<'agent' | 'model' | 'category' | 'workflow'>('agent');
  const [showPricing, setShowPricing] = useState(false);

  if (!costData) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-gray-300 animate-spin mx-auto mb-2" />
          <p className="text-sm text-gray-400">Loading cost data...</p>
        </div>
      </div>
    );
  }

  const kpis = costData.kpis || {};
  const byAgent = costData.by_agent || [];
  const byModel = costData.by_model || [];
  const byCategory = costData.by_category || [];
  const byWorkflow = costData.by_workflow || [];
  const dailyTrend = costData.daily_trend || [];
  const hourlyTrend = costData.hourly_trend || [];
  const recentEvents = costData.recent_events || [];
  const pricingRef = costData.pricing_reference || [];

  const hasData = kpis.total_events > 0;
  const maxDailyCost = Math.max(...dailyTrend.map((d: any) => d.cost), 0.0001);
  const maxHourlyCost = Math.max(...hourlyTrend.map((h: any) => h.cost), 0.0001);
  const maxAgentCost = byAgent.length > 0 ? byAgent[0]?.total_cost || 0.0001 : 0.0001;
  const maxCategoryCost = byCategory.length > 0 ? byCategory[0]?.cost || 0.0001 : 0.0001;

  const fmtCost = (v: number) => {
    if (v >= 1) return `$${v.toFixed(2)}`;
    if (v >= 0.01) return `$${v.toFixed(4)}`;
    return `$${v.toFixed(6)}`;
  };

  const fmtTokens = (v: number) => {
    if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
    if (v >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
    return String(v);
  };

  return (
    <div className="space-y-6">

      {/* ── KPI Cards (2 rows of 4) ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {([
          { label: 'Total Cost', value: fmtCost(kpis.total_cost || 0), sub: 'all time', icon: DollarSign, color: 'text-orange-600', bg: 'bg-orange-50' },
          { label: "Today's Cost", value: fmtCost(kpis.today_cost || 0), sub: 'since midnight', icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'This Week', value: fmtCost(kpis.week_cost || 0), sub: 'last 7 days', icon: BarChart3, color: 'text-indigo-600', bg: 'bg-indigo-50' },
          { label: 'This Month', value: fmtCost(kpis.month_cost || 0), sub: 'last 30 days', icon: Receipt, color: 'text-purple-600', bg: 'bg-purple-50' },
          { label: 'API Calls', value: kpis.total_api_calls || 0, sub: 'LLM roundtrips', icon: Zap, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Tokens Used', value: fmtTokens((kpis.total_tokens_in || 0) + (kpis.total_tokens_out || 0)), sub: `${fmtTokens(kpis.total_tokens_in || 0)} in / ${fmtTokens(kpis.total_tokens_out || 0)} out`, icon: Hash, color: 'text-cyan-600', bg: 'bg-cyan-50' },
          { label: 'Avg / Workflow', value: fmtCost(kpis.avg_cost_per_workflow || 0), sub: 'per execution', icon: Workflow, color: 'text-teal-600', bg: 'bg-teal-50' },
          { label: 'LLM vs Tool', value: `${fmtCost(kpis.total_llm_cost || 0)} / ${fmtCost(kpis.total_tool_cost || 0)}`, sub: 'API cost / ext. tool cost', icon: Layers, color: 'text-pink-600', bg: 'bg-pink-50' },
        ]).map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">{kpi.label}</span>
                <div className={`p-1.5 rounded-lg ${kpi.bg}`}>
                  <Icon className={`w-4 h-4 ${kpi.color}`} />
                </div>
              </div>
              <p className="text-xl font-bold text-gray-900">{kpi.value}</p>
              <p className="text-[11px] text-gray-400 mt-0.5">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* ── Empty State ── */}
      {!hasData && (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <DollarSign className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <h3 className="text-gray-600 font-medium mb-1">No cost data yet</h3>
          <p className="text-gray-400 text-sm max-w-md mx-auto">
            Cost tracking is active. Use the AI chat to trigger agent workflows &mdash; API costs,
            tool costs, and per-workflow totals will appear here in real time.
          </p>
        </div>
      )}

      {/* ── Daily Cost Trend (Sparkline bar chart) ── */}
      {hasData && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-500" />
              Daily Cost Trend &mdash; Last 30 Days
            </h3>
            <span className="text-xs text-gray-400">
              Peak: {fmtCost(maxDailyCost)} &middot; {dailyTrend.filter((d: any) => d.calls > 0).length} active days
            </span>
          </div>
          <div className="flex items-end gap-[3px] h-28">
            {dailyTrend.map((d: any, i: number) => {
              const h = maxDailyCost > 0 ? (d.cost / maxDailyCost) * 100 : 0;
              const isToday = i === dailyTrend.length - 1;
              return (
                <div
                  key={d.date}
                  className="flex-1 group relative"
                  title={`${d.date}: ${fmtCost(d.cost)} (${d.calls} calls)`}
                >
                  <div
                    className={`w-full rounded-t transition-all ${
                      isToday ? 'bg-blue-500' : d.cost > 0 ? 'bg-blue-400/70 group-hover:bg-blue-500' : 'bg-gray-100'
                    }`}
                    style={{ height: `${Math.max(h, d.cost > 0 ? 4 : 1)}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-[10px] text-gray-400">{dailyTrend[0]?.date}</span>
            <span className="text-[10px] text-gray-400">Today</span>
          </div>
        </div>
      )}

      {/* ── Hourly Today ── */}
      {hasData && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-500" />
            Today&rsquo;s Hourly Breakdown
          </h3>
          <div className="flex items-end gap-[2px] h-16">
            {hourlyTrend.map((h: any) => {
              const height = maxHourlyCost > 0 ? (h.cost / maxHourlyCost) * 100 : 0;
              return (
                <div
                  key={h.hour}
                  className="flex-1 group relative"
                  title={`${h.hour}: ${fmtCost(h.cost)} (${h.calls} calls)`}
                >
                  <div
                    className={`w-full rounded-t transition-all ${h.cost > 0 ? 'bg-indigo-400 group-hover:bg-indigo-500' : 'bg-gray-100'}`}
                    style={{ height: `${Math.max(height, h.cost > 0 ? 6 : 2)}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-[10px] text-gray-400">00:00</span>
            <span className="text-[10px] text-gray-400">12:00</span>
            <span className="text-[10px] text-gray-400">23:00</span>
          </div>
        </div>
      )}

      {/* ── Breakdown Switcher + Table ── */}
      {hasData && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {/* Switcher */}
          <div className="flex border-b border-gray-100">
            {([
              { id: 'agent' as const, label: 'By Agent', icon: Brain },
              { id: 'model' as const, label: 'By Model', icon: Cpu },
              { id: 'category' as const, label: 'By Category', icon: PieChart },
              { id: 'workflow' as const, label: 'By Workflow', icon: Workflow },
            ]).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setCostView(id)}
                className={`flex items-center gap-1.5 px-4 py-3 text-xs font-medium border-b-2 transition-colors ${
                  costView === id ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* By Agent */}
          {costView === 'agent' && (
            <div className="divide-y divide-gray-50">
              {/* Header */}
              <div className="grid grid-cols-12 gap-2 px-4 py-2 bg-gray-50/80 text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                <div className="col-span-3">Agent</div>
                <div className="col-span-1 text-right">Calls</div>
                <div className="col-span-2 text-right">LLM Cost</div>
                <div className="col-span-2 text-right">Tool Cost</div>
                <div className="col-span-2 text-right">Total Cost</div>
                <div className="col-span-2">Cost Bar</div>
              </div>
              {byAgent.length === 0 && (
                <p className="px-4 py-6 text-sm text-gray-400 text-center">No agent costs recorded yet.</p>
              )}
              {byAgent.map((a: any) => (
                <div key={a.agent} className="grid grid-cols-12 gap-2 px-4 py-2.5 items-center hover:bg-gray-50/50 text-sm">
                  <div className="col-span-3 flex items-center gap-2">
                    <span className="text-base">{AGENT_ICONS[a.agent] || '🤖'}</span>
                    <span className="font-medium text-gray-800 truncate">{AGENT_LABELS[a.agent] || a.agent}</span>
                  </div>
                  <div className="col-span-1 text-right text-gray-600 font-mono text-xs">{a.calls}</div>
                  <div className="col-span-2 text-right font-mono text-xs text-gray-700">{fmtCost(a.llm_cost)}</div>
                  <div className="col-span-2 text-right font-mono text-xs text-gray-500">
                    {a.tool_cost > 0 ? fmtCost(a.tool_cost) : '—'}
                  </div>
                  <div className="col-span-2 text-right font-mono text-xs font-semibold text-gray-900">{fmtCost(a.total_cost)}</div>
                  <div className="col-span-2">
                    <MiniBar value={a.total_cost} max={maxAgentCost} color="bg-blue-500" />
                  </div>
                </div>
              ))}
              {/* Totals row */}
              {byAgent.length > 0 && (
                <div className="grid grid-cols-12 gap-2 px-4 py-2.5 items-center bg-gray-50 text-sm font-semibold border-t border-gray-200">
                  <div className="col-span-3 text-gray-700">Total</div>
                  <div className="col-span-1 text-right text-gray-700 font-mono text-xs">
                    {byAgent.reduce((s: number, a: any) => s + a.calls, 0)}
                  </div>
                  <div className="col-span-2 text-right text-gray-700 font-mono text-xs">
                    {fmtCost(byAgent.reduce((s: number, a: any) => s + a.llm_cost, 0))}
                  </div>
                  <div className="col-span-2 text-right text-gray-700 font-mono text-xs">
                    {fmtCost(byAgent.reduce((s: number, a: any) => s + a.tool_cost, 0))}
                  </div>
                  <div className="col-span-2 text-right text-gray-900 font-mono text-xs">
                    {fmtCost(byAgent.reduce((s: number, a: any) => s + a.total_cost, 0))}
                  </div>
                  <div className="col-span-2" />
                </div>
              )}
            </div>
          )}

          {/* By Model */}
          {costView === 'model' && (
            <div className="divide-y divide-gray-50">
              <div className="grid grid-cols-12 gap-2 px-4 py-2 bg-gray-50/80 text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                <div className="col-span-3">Model</div>
                <div className="col-span-2 text-right">API Calls</div>
                <div className="col-span-2 text-right">Tokens In</div>
                <div className="col-span-2 text-right">Tokens Out</div>
                <div className="col-span-3 text-right">LLM Cost</div>
              </div>
              {byModel.length === 0 && (
                <p className="px-4 py-6 text-sm text-gray-400 text-center">No model cost data yet.</p>
              )}
              {byModel.map((m: any) => (
                <div key={m.model} className="grid grid-cols-12 gap-2 px-4 py-2.5 items-center hover:bg-gray-50/50 text-sm">
                  <div className="col-span-3 flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-gray-400" />
                    <span className="font-mono font-medium text-gray-800">{m.model}</span>
                  </div>
                  <div className="col-span-2 text-right font-mono text-xs text-gray-600">{m.calls}</div>
                  <div className="col-span-2 text-right font-mono text-xs text-gray-600">{fmtTokens(m.tokens_in)}</div>
                  <div className="col-span-2 text-right font-mono text-xs text-gray-600">{fmtTokens(m.tokens_out)}</div>
                  <div className="col-span-3 text-right font-mono text-xs font-semibold text-gray-900">{fmtCost(m.cost)}</div>
                </div>
              ))}
            </div>
          )}

          {/* By Category */}
          {costView === 'category' && (
            <div className="divide-y divide-gray-50">
              <div className="grid grid-cols-12 gap-2 px-4 py-2 bg-gray-50/80 text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                <div className="col-span-4">Category</div>
                <div className="col-span-2 text-right">Agent Calls</div>
                <div className="col-span-2 text-right">Agents</div>
                <div className="col-span-2 text-right">Total Cost</div>
                <div className="col-span-2">Cost Bar</div>
              </div>
              {byCategory.length === 0 && (
                <p className="px-4 py-6 text-sm text-gray-400 text-center">No category cost data yet.</p>
              )}
              {byCategory.map((c: any) => (
                <div key={c.category} className="grid grid-cols-12 gap-2 px-4 py-2.5 items-center hover:bg-gray-50/50 text-sm">
                  <div className="col-span-4">
                    <span className="font-medium text-gray-800">{c.category}</span>
                  </div>
                  <div className="col-span-2 text-right font-mono text-xs text-gray-600">{c.calls}</div>
                  <div className="col-span-2 text-right text-xs text-gray-600">{c.agent_count} agents</div>
                  <div className="col-span-2 text-right font-mono text-xs font-semibold text-gray-900">{fmtCost(c.cost)}</div>
                  <div className="col-span-2">
                    <MiniBar value={c.cost} max={maxCategoryCost} color="bg-purple-500" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* By Workflow */}
          {costView === 'workflow' && (
            <div className="divide-y divide-gray-50">
              <div className="grid grid-cols-12 gap-2 px-4 py-2 bg-gray-50/80 text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                <div className="col-span-2">Workflow</div>
                <div className="col-span-3">Agents Used</div>
                <div className="col-span-2 text-right">LLM Cost</div>
                <div className="col-span-2 text-right">Tool Cost</div>
                <div className="col-span-2 text-right">Total</div>
                <div className="col-span-1 text-right">Tokens</div>
              </div>
              {byWorkflow.length === 0 && (
                <p className="px-4 py-6 text-sm text-gray-400 text-center">No workflow costs recorded yet.</p>
              )}
              {byWorkflow.map((w: any) => (
                <div key={w.workflow_id} className="grid grid-cols-12 gap-2 px-4 py-2.5 items-center hover:bg-gray-50/50 text-sm">
                  <div className="col-span-2 font-mono text-xs text-gray-500 truncate" title={w.workflow_id}>
                    {w.workflow_id?.slice(0, 8)}...
                  </div>
                  <div className="col-span-3">
                    <div className="flex flex-wrap gap-1">
                      {[...new Set(w.agents)].map((a: any) => (
                        <span key={a} className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                          {AGENT_ICONS[a] || '🤖'} {AGENT_LABELS[a] || a}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="col-span-2 text-right font-mono text-xs text-gray-700">{fmtCost(w.llm_cost)}</div>
                  <div className="col-span-2 text-right font-mono text-xs text-gray-500">
                    {w.tool_cost > 0 ? fmtCost(w.tool_cost) : '—'}
                  </div>
                  <div className="col-span-2 text-right font-mono text-xs font-semibold text-gray-900">{fmtCost(w.total_cost)}</div>
                  <div className="col-span-1 text-right font-mono text-[10px] text-gray-500">
                    {fmtTokens(w.tokens_in + w.tokens_out)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Recent Cost Events Feed ── */}
      {hasData && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-500" />
              Recent Cost Events
            </h3>
            <span className="text-xs text-gray-400">{recentEvents.length} events</span>
          </div>
          <div className="space-y-1.5 max-h-[350px] overflow-y-auto">
            {recentEvents.slice(0, 30).map((e: any) => (
              <div key={e.id} className="flex items-center gap-3 px-3 py-2 bg-gray-50/70 rounded-lg text-xs hover:bg-gray-100/70 transition-colors">
                <span className="text-base flex-shrink-0">{AGENT_ICONS[e.agent] || '🤖'}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-800">{AGENT_LABELS[e.agent] || e.agent}</span>
                    <span className="text-gray-400">·</span>
                    <span className="text-gray-500 font-mono">{e.model}</span>
                    {!e.success && (
                      <span className="text-red-500 font-medium">FAILED</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-0.5 text-gray-400">
                    <span>{e.llm_calls} API call{e.llm_calls !== 1 ? 's' : ''}</span>
                    <span>{fmtTokens(e.tokens_in + e.tokens_out)} tokens</span>
                    <span>{Math.round(e.time_ms)}ms</span>
                    {e.tool_calls > 0 && <span>{e.tool_calls} tool call{e.tool_calls !== 1 ? 's' : ''}</span>}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="font-mono font-semibold text-gray-900">{fmtCost(e.total_cost_usd)}</div>
                  <div className="text-gray-400 text-[10px] mt-0.5">
                    {e.timestamp ? new Date(e.timestamp).toLocaleTimeString() : ''}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Model Pricing Reference ── */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <button
          onClick={() => setShowPricing(!showPricing)}
          className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
        >
          <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-gray-400" />
            Model Pricing Reference
          </h3>
          {showPricing ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </button>
        {showPricing && (
          <div className="border-t border-gray-100">
            <div className="grid grid-cols-12 gap-2 px-4 py-2 bg-gray-50/80 text-[11px] font-medium text-gray-500 uppercase tracking-wide">
              <div className="col-span-3">Model</div>
              <div className="col-span-3 text-right">Input / 1M tokens</div>
              <div className="col-span-3 text-right">Output / 1M tokens</div>
              <div className="col-span-3 text-right">Est. per Call</div>
            </div>
            {pricingRef.map((p: any) => (
              <div key={p.model} className="grid grid-cols-12 gap-2 px-4 py-2 items-center text-sm border-b border-gray-50 last:border-b-0">
                <div className="col-span-3 font-mono text-gray-800 font-medium">{p.model}</div>
                <div className="col-span-3 text-right font-mono text-xs text-gray-600">${p.input_per_1m.toFixed(2)}</div>
                <div className="col-span-3 text-right font-mono text-xs text-gray-600">${p.output_per_1m.toFixed(2)}</div>
                <div className="col-span-3 text-right font-mono text-xs font-semibold text-gray-900">{fmtCost(p.est_per_call)}</div>
              </div>
            ))}
            <div className="px-4 py-2 bg-blue-50 text-[11px] text-blue-600">
              💡 Costs are estimated based on average token usage per agent call (~1,200 input + ~600 output tokens).
              Actual costs depend on conversation length and tool complexity.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// TEST & FIX TAB
// ═══════════════════════════════════════════════════════════════
function TestFixTab({
  agents, onRefresh
}: {
  agents: AgentInfo[];
  onRefresh: () => void;
}) {
  const [testResults, setTestResults] = useState<any>(null);
  const [diagResults, setDiagResults] = useState<DiagnoseResult | null>(null);
  const [fixResults, setFixResults] = useState<any>(null);
  const [fixHistory, setFixHistory] = useState<any[]>([]);
  const [runningTest, setRunningTest] = useState(false);
  const [runningDiag, setRunningDiag] = useState(false);
  const [runningFix, setRunningFix] = useState(false);

  const loadFixHistory = async () => {
    try {
      const data = await d4AgentService.getFixHistory();
      setFixHistory(data.history || []);
    } catch { /* ignore */ }
  };

  useEffect(() => { loadFixHistory(); }, []);

  const handleTestAll = async () => {
    setRunningTest(true);
    try {
      const result = await d4AgentService.testAllAgents();
      setTestResults(result);
      toast.success(`Tested ${result.total || 0} agents`);
      onRefresh();
    } catch (err: any) {
      toast.error('Test failed: ' + err.message);
    } finally {
      setRunningTest(false);
    }
  };

  const handleDiagnose = async () => {
    setRunningDiag(true);
    try {
      const result = await d4AgentService.diagnoseIssues();
      setDiagResults(result);
      toast.success(`Found ${result.total_issues} issues (${result.auto_fixable} auto-fixable)`);
    } catch (err: any) {
      toast.error('Diagnosis failed: ' + err.message);
    } finally {
      setRunningDiag(false);
    }
  };

  const handleAutoFix = async () => {
    setRunningFix(true);
    try {
      const result = await d4AgentService.autoFixDependencies();
      setFixResults(result);
      toast.success(`Fixed ${result.fixed?.length || 0} issues`);
      loadFixHistory();
      onRefresh();
    } catch (err: any) {
      toast.error('Auto-fix failed: ' + err.message);
    } finally {
      setRunningFix(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Buttons */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          onClick={handleTestAll}
          disabled={runningTest}
          className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow text-left group"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-50 rounded-lg group-hover:bg-blue-100 transition-colors">
              <Play className="w-5 h-5 text-blue-600" />
            </div>
            <h3 className="font-semibold text-sm text-gray-900">Test All Agents</h3>
          </div>
          <p className="text-xs text-gray-500">
            Run a comprehensive health check on all {agents.length} agents — checks env vars, packages, and imports.
          </p>
          {runningTest && (
            <div className="mt-3 flex items-center gap-2 text-xs text-blue-600">
              <Loader2 className="w-3 h-3 animate-spin" /> Running tests...
            </div>
          )}
        </button>

        <button
          onClick={handleDiagnose}
          disabled={runningDiag}
          className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow text-left group"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-amber-50 rounded-lg group-hover:bg-amber-100 transition-colors">
              <Search className="w-5 h-5 text-amber-600" />
            </div>
            <h3 className="font-semibold text-sm text-gray-900">Diagnose Issues</h3>
          </div>
          <p className="text-xs text-gray-500">
            Deep scan for fixable issues: missing packages, broken imports, credential gaps.
          </p>
          {runningDiag && (
            <div className="mt-3 flex items-center gap-2 text-xs text-amber-600">
              <Loader2 className="w-3 h-3 animate-spin" /> Diagnosing...
            </div>
          )}
        </button>

        <button
          onClick={handleAutoFix}
          disabled={runningFix || !diagResults || diagResults.auto_fixable === 0}
          className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow text-left group disabled:opacity-50"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-emerald-50 rounded-lg group-hover:bg-emerald-100 transition-colors">
              <Wrench className="w-5 h-5 text-emerald-600" />
            </div>
            <h3 className="font-semibold text-sm text-gray-900">Auto-Fix</h3>
          </div>
          <p className="text-xs text-gray-500">
            Automatically install missing Python packages.
            {diagResults ? ` (${diagResults.auto_fixable} fixable)` : ' Run diagnose first.'}
          </p>
          {runningFix && (
            <div className="mt-3 flex items-center gap-2 text-xs text-emerald-600">
              <Loader2 className="w-3 h-3 animate-spin" /> Fixing...
            </div>
          )}
        </button>
      </div>

      {/* Test Results */}
      {testResults && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-blue-500" />
            Test Results — {testResults.total} agents
          </h3>
          <div className="flex gap-4 mb-4">
            <span className="text-xs font-medium px-2 py-1 rounded-full bg-emerald-100 text-emerald-700">
              {testResults.summary?.ready || 0} Ready
            </span>
            <span className="text-xs font-medium px-2 py-1 rounded-full bg-amber-100 text-amber-700">
              {testResults.summary?.not_configured || 0} Not Configured
            </span>
            <span className="text-xs font-medium px-2 py-1 rounded-full bg-orange-100 text-orange-700">
              {testResults.summary?.missing_deps || 0} Missing Deps
            </span>
            <span className="text-xs font-medium px-2 py-1 rounded-full bg-red-100 text-red-700">
              {testResults.summary?.error || 0} Errors
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 max-h-[300px] overflow-y-auto">
            {Object.entries(testResults.agents || {}).map(([name, result]: [string, any]) => (
              <div
                key={name}
                className={`flex items-center gap-2 p-2 rounded-lg border text-xs ${
                  result.status === 'ready' ? 'border-emerald-200 bg-emerald-50' :
                  result.status === 'not_configured' ? 'border-amber-200 bg-amber-50' :
                  'border-red-200 bg-red-50'
                }`}
              >
                <span>{AGENT_ICONS[name] || '🤖'}</span>
                <span className="truncate font-medium">{AGENT_LABELS[name] || name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Diagnosis Results */}
      {diagResults && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            Diagnosis — {diagResults.total_issues} issue(s) found
          </h3>
          {diagResults.issues.length === 0 ? (
            <div className="text-center py-4">
              <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="text-sm text-emerald-700 font-medium">All systems healthy!</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {diagResults.issues.map((issue, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-lg border text-xs ${
                    issue.auto_fixable ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-gray-900">
                      {AGENT_ICONS[issue.agent] || '🤖'} {AGENT_LABELS[issue.agent] || issue.agent}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full font-medium ${
                      issue.auto_fixable ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {issue.auto_fixable ? 'Auto-fixable' : 'Manual'}
                    </span>
                  </div>
                  <p className="text-gray-600">{issue.detail}</p>
                  {issue.fix_command && (
                    <code className="mt-1 block px-2 py-1 bg-gray-800 text-emerald-400 rounded text-[11px]">
                      {issue.fix_command}
                    </code>
                  )}
                  {issue.suggestion && (
                    <p className="mt-1 text-amber-700 italic">{issue.suggestion}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Fix Results */}
      {fixResults && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <Wrench className="w-4 h-4 text-emerald-500" />
            Fix Results
          </h3>
          {fixResults.fixed?.length > 0 && (
            <div className="mb-3">
              <h4 className="text-xs font-medium text-emerald-700 mb-1">Successfully Fixed:</h4>
              <div className="flex flex-wrap gap-2">
                {fixResults.fixed.map((f: any, i: number) => (
                  <span key={i} className="text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full">
                    {f.package} ({f.agent})
                  </span>
                ))}
              </div>
            </div>
          )}
          {fixResults.failed?.length > 0 && (
            <div>
              <h4 className="text-xs font-medium text-red-700 mb-1">Failed:</h4>
              <div className="flex flex-wrap gap-2">
                {fixResults.failed.map((f: any, i: number) => (
                  <span key={i} className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full">
                    {f.package}: {f.error}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Fix History */}
      {fixHistory.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-gray-400" />
            Fix History
          </h3>
          <div className="space-y-2">
            {fixHistory.map((entry, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 text-xs">
                <div>
                  <span className="font-medium text-gray-700">{entry.action}</span>
                  <span className="text-gray-400 ml-2">
                    {entry.fixed?.length || 0} fixed / {entry.failed?.length || 0} failed
                  </span>
                </div>
                <span className="text-gray-400">
                  {entry.timestamp ? new Date(entry.timestamp).toLocaleString() : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
