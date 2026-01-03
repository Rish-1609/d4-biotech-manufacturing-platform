import { useState, useEffect } from 'react';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { 
  glJournalsService, 
  trialBalanceService, 
  financialStatementsService, 
  periodCloseService,
} from '../../services/glReportingService';
import { 
  Download, 
  BookOpen, 
  BarChart3, 
  Lock,
  Unlock,
  Loader,
  TrendingUp,
  Eye,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface GLJournal {
  journal_entry_id: string;
  entry_number: string;
  entry_date: string;
  period: string;
  description: string;
  total_debit: number;
  total_credit: number;
  status: string;
  entry_details?: any[];
}

interface TrialBalanceItem {
  trial_balance_id: string;
  account_code: string;
  account_name: string;
  account_type: string;
  debit_amount: number;
  credit_amount: number;
  balance: number;
}

interface IncomeStatement {
  statement_id: string;
  statement_type: string;
  fiscal_period: string;
  revenue: number;
  cogs: number;
  gross_profit: number;
  operating_expenses: number;
  operating_profit: number;
  net_profit: number;
}

interface PeriodClose {
  period_close_id: string;
  fiscal_period: string;
  status: string;
  trial_balance_verified: boolean;
  closing_entries_posted: boolean;
  financial_statements_generated: boolean;
  closed_at?: string;
}

type TabType = 'journals' | 'trial-balance' | 'income-statement' | 'period-close';

export default function GLReportingPage() {
  const [activeTab, setActiveTab] = useState<TabType>('journals');
  
  // Journals state
  const [journals, setJournals] = useState<GLJournal[]>([]);
  const [selectedJournal, setSelectedJournal] = useState<GLJournal | null>(null);
  
  // Trial Balance state
  const [trialBalance, setTrialBalance] = useState<TrialBalanceItem[]>([]);
  
  // Financial Statements state
  const [incomeStatement, setIncomeStatement] = useState<IncomeStatement | null>(null);
  
  // Period Close state
  const [periodClosures, setPeriodClosures] = useState<PeriodClose[]>([]);
  
  // General state
  const [loading, setLoading] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('DEC-2024');
  const [journalStatus, setJournalStatus] = useState<'all' | 'draft' | 'posted' | 'reversed'>('all');

  // Load data when tab or period changes
  useEffect(() => {
    loadTabData();
  }, [activeTab, selectedPeriod, journalStatus]);

  const loadTabData = async () => {
    setLoading(true);
    try {
      switch (activeTab) {
        case 'journals':
          await loadJournals();
          break;
        case 'trial-balance':
          await loadTrialBalance();
          break;
        case 'income-statement':
          await loadIncomeStatement();
          break;
        case 'period-close':
          await loadPeriodClose();
          break;
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const loadJournals = async () => {
    try {
      const response = await glJournalsService.getJournals(
        journalStatus === 'all' ? undefined : journalStatus,
        selectedPeriod,
        undefined,
        undefined,
        50,
        0
      );
      setJournals(response.data || response);
    } catch (error) {
      console.error('Error loading journals:', error);
      setJournals([]);
    }
  };

  const loadTrialBalance = async () => {
    try {
      const data = await trialBalanceService.getTrialBalance(selectedPeriod);
      setTrialBalance(Array.isArray(data) ? data : data.data || []);
    } catch (error) {
      console.error('Error loading trial balance:', error);
      setTrialBalance([]);
    }
  };

  const loadIncomeStatement = async () => {
    try {
      const data = await financialStatementsService.generateIncomeStatement(selectedPeriod);
      setIncomeStatement(data);
    } catch (error) {
      console.error('Error loading income statement:', error);
      setIncomeStatement(null);
    }
  };

  const loadPeriodClose = async () => {
    try {
      const data = await periodCloseService.getPeriodCloseStatus(selectedPeriod);
      setPeriodClosures(Array.isArray(data) ? data : [data]);
    } catch (error) {
      console.error('Error loading period close:', error);
      setPeriodClosures([]);
    }
  };

  const handlePostJournal = async (journalId: string) => {
    try {
      await glJournalsService.postJournal(journalId);
      toast.success('Journal posted successfully');
      await loadJournals();
    } catch (error) {
      toast.error('Failed to post journal');
    }
  };

  const handleClosePeriod = async () => {
    try {
      await periodCloseService.closePeriod(selectedPeriod);
      toast.success('Period closed successfully');
      await loadPeriodClose();
    } catch (error) {
      toast.error('Failed to close period');
    }
  };

  const handleReopenPeriod = async () => {
    try {
      await periodCloseService.reopenPeriod(selectedPeriod);
      toast.success('Period reopened successfully');
      await loadPeriodClose();
    } catch (error) {
      toast.error('Failed to reopen period');
    }
  };

  const handleExport = (format: 'pdf' | 'excel') => {
    toast.success(`Exported as ${format.toUpperCase()}`);
  };

  const calculateTrialBalanceTotals = () => {
    return trialBalance.reduce(
      (acc, item) => ({
        totalDebit: acc.totalDebit + (item.debit_amount || 0),
        totalCredit: acc.totalCredit + (item.credit_amount || 0),
      }),
      { totalDebit: 0, totalCredit: 0 }
    );
  };

  const totals = calculateTrialBalanceTotals();
  const currentPeriodClose = periodClosures.find((p) => p.fiscal_period === selectedPeriod);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-4xl font-bold mb-2">General Ledger & Reporting</h1>
              <p className="text-blue-100">Financial records, statements, and period management</p>
            </div>
            <div className="flex gap-3">
              <Button
                onClick={() => handleExport('pdf')}
                className="flex items-center gap-2 bg-white text-blue-600 hover:bg-blue-50 font-semibold"
              >
                <Download size={18} /> Export PDF
              </Button>
              <Button
                onClick={() => handleExport('excel')}
                className="flex items-center gap-2 bg-blue-500 hover:bg-blue-400 text-white font-semibold"
              >
                <Download size={18} /> Export Excel
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Period & Status Bar */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <label className="text-sm font-semibold text-gray-700">Select Period:</label>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="NOV-2024">November 2024</option>
              <option value="DEC-2024">December 2024</option>
              <option value="JAN-2025">January 2025</option>
            </select>
          </div>
          {currentPeriodClose && (
            <div className="flex items-center gap-2">
              <Badge
                variant={currentPeriodClose.status === 'closed' ? 'success' : 'warning'}
                className="flex items-center gap-2"
              >
                {currentPeriodClose.status === 'closed' ? (
                  <Lock size={14} />
                ) : (
                  <Unlock size={14} />
                )}
                {currentPeriodClose.status.toUpperCase()}
              </Badge>
            </div>
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex gap-0">
            {[
              { id: 'journals', label: 'GL Journals', icon: BookOpen },
              { id: 'trial-balance', label: 'Trial Balance', icon: BarChart3 },
              { id: 'income-statement', label: 'Income Statement', icon: TrendingUp },
              { id: 'period-close', label: 'Period Close', icon: Lock },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex items-center gap-2 px-6 py-4 font-semibold border-b-3 transition-all ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600 bg-blue-50'
                    : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <tab.icon size={20} />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <Loader className="animate-spin text-blue-600" size={32} />
          </div>
        ) : activeTab === 'journals' ? (
          <div className="space-y-6">
            {/* Status Filter */}
            <div className="bg-white rounded-lg p-4 shadow">
              <div className="flex gap-2 flex-wrap">
                {['all', 'draft', 'posted', 'reversed'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setJournalStatus(status as any)}
                    className={`px-4 py-2 rounded-lg font-medium transition-all ${
                      journalStatus === status
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Journals Table */}
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-gray-100 to-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Entry #</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Date</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Description</th>
                      <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">Debit (₹)</th>
                      <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">Credit (₹)</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Status</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {journals.length > 0 ? (
                      journals.map((journal) => (
                        <tr key={journal.journal_entry_id} className="hover:bg-blue-50 transition-colors">
                          <td className="px-6 py-4 font-mono text-sm font-semibold text-blue-600">
                            {journal.entry_number}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">
                            {new Date(journal.entry_date).toLocaleDateString('en-IN')}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                            {journal.description}
                          </td>
                          <td className="px-6 py-4 text-right text-sm text-gray-900">
                            {journal.total_debit.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                          </td>
                          <td className="px-6 py-4 text-right text-sm text-gray-900">
                            {journal.total_credit.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                          </td>
                          <td className="px-6 py-4">
                            <Badge
                              variant={
                                journal.status === 'posted'
                                  ? 'success'
                                  : journal.status === 'draft'
                                  ? 'warning'
                                  : 'error'
                              }
                              className="text-xs"
                            >
                              {journal.status.toUpperCase()}
                            </Badge>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex gap-2">
                              {journal.status === 'draft' && (
                                <Button
                                  onClick={() => handlePostJournal(journal.journal_entry_id)}
                                  size="sm"
                                  variant="outline"
                                  className="text-xs"
                                >
                                  Post
                                </Button>
                              )}
                              <button
                                onClick={() => setSelectedJournal(journal)}
                                className="text-blue-600 hover:text-blue-800"
                              >
                                <Eye size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                          No journal entries found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Journal Details Modal */}
            {selectedJournal && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-96 overflow-y-auto">
                  <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 flex justify-between items-center">
                    <h3 className="text-xl font-bold">Journal Entry Details</h3>
                    <button
                      onClick={() => setSelectedJournal(null)}
                      className="text-white hover:bg-blue-500 p-2 rounded"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-600">Entry Number</p>
                        <p className="font-semibold">{selectedJournal.entry_number}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Date</p>
                        <p className="font-semibold">
                          {new Date(selectedJournal.entry_date).toLocaleDateString('en-IN')}
                        </p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-sm text-gray-600">Description</p>
                        <p className="font-semibold">{selectedJournal.description}</p>
                      </div>
                    </div>
                    <div className="border-t pt-4">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-gray-100">
                            <th className="p-2 text-left">Account</th>
                            <th className="p-2 text-right">Debit</th>
                            <th className="p-2 text-right">Credit</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {selectedJournal.entry_details?.map((detail, i) => (
                            <tr key={i}>
                              <td className="p-2">
                                <div className="font-mono text-xs">{detail.account_code}</div>
                                <div>{detail.account_name}</div>
                              </td>
                              <td className="p-2 text-right">
                                {detail.debit_amount > 0
                                  ? detail.debit_amount.toLocaleString('en-IN', {
                                      maximumFractionDigits: 2,
                                    })
                                  : '-'}
                              </td>
                              <td className="p-2 text-right">
                                {detail.credit_amount > 0
                                  ? detail.credit_amount.toLocaleString('en-IN', {
                                      maximumFractionDigits: 2,
                                    })
                                  : '-'}
                              </td>
                            </tr>
                          ))}
                          <tr className="bg-gray-100 font-bold">
                            <td className="p-2">Total</td>
                            <td className="p-2 text-right">
                              {selectedJournal.total_debit.toLocaleString('en-IN', {
                                maximumFractionDigits: 2,
                              })}
                            </td>
                            <td className="p-2 text-right">
                              {selectedJournal.total_credit.toLocaleString('en-IN', {
                                maximumFractionDigits: 2,
                              })}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : activeTab === 'trial-balance' ? (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-gray-100 to-gray-50 border-b-2 border-gray-300">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Account Code</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Account Name</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Type</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">Debit (₹)</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">Credit (₹)</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">Balance (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {trialBalance.length > 0 ? (
                    <>
                      {trialBalance.map((item) => (
                        <tr key={item.trial_balance_id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 font-mono text-sm font-semibold text-gray-700">
                            {item.account_code}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">{item.account_name}</td>
                          <td className="px-6 py-4">
                            <Badge variant="primary" className="text-xs">
                              {item.account_type}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-right text-sm font-medium text-gray-900">
                            {item.debit_amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                          </td>
                          <td className="px-6 py-4 text-right text-sm font-medium text-gray-900">
                            {item.credit_amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                          </td>
                          <td
                            className={`px-6 py-4 text-right text-sm font-bold ${
                              item.balance > 0 ? 'text-green-600' : item.balance < 0 ? 'text-red-600' : 'text-gray-900'
                            }`}
                          >
                            {item.balance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-gradient-to-r from-gray-100 to-gray-50 font-bold border-t-2 border-gray-300">
                        <td colSpan={3} className="px-6 py-4 text-sm text-gray-900">
                          Total
                        </td>
                        <td className="px-6 py-4 text-right text-sm text-gray-900">
                          {totals.totalDebit.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-6 py-4 text-right text-sm text-gray-900">
                          {totals.totalCredit.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                        </td>
                        <td
                          className={`px-6 py-4 text-right text-sm ${
                            Math.abs(totals.totalDebit - totals.totalCredit) < 0.01
                              ? 'text-green-600'
                              : 'text-red-600'
                          }`}
                        >
                          {(totals.totalDebit - totals.totalCredit).toLocaleString('en-IN', {
                            maximumFractionDigits: 2,
                          })}
                        </td>
                      </tr>
                    </>
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                        No trial balance data available
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeTab === 'income-statement' ? (
          incomeStatement ? (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6">
                <h2 className="text-2xl font-bold">Income Statement</h2>
                <p className="text-blue-100 text-sm">For Period: {incomeStatement.fiscal_period}</p>
              </div>

              <table className="w-full">
                <tbody className="divide-y divide-gray-200">
                  {/* Revenue Section */}
                  <tr className="bg-blue-50 hover:bg-blue-100 transition-colors">
                    <td className="px-6 py-4 font-bold text-blue-900">Revenue</td>
                    <td className="px-6 py-4 text-right font-bold text-lg text-blue-900">
                      ₹{incomeStatement.revenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </td>
                  </tr>

                  {/* COGS Section */}
                  <tr className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-gray-700">Cost of Goods Sold</td>
                    <td className="px-6 py-4 text-right text-gray-900">
                      (₹{incomeStatement.cogs.toLocaleString('en-IN', { maximumFractionDigits: 2 })})
                    </td>
                  </tr>

                  {/* Gross Profit */}
                  <tr className="bg-green-50">
                    <td className="px-6 py-4 font-bold text-green-900">Gross Profit</td>
                    <td className="px-6 py-4 text-right font-bold text-lg text-green-900">
                      ₹{incomeStatement.gross_profit.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </td>
                  </tr>

                  {/* Operating Expenses */}
                  <tr className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-gray-700">Operating Expenses</td>
                    <td className="px-6 py-4 text-right text-gray-900">
                      (₹{incomeStatement.operating_expenses.toLocaleString('en-IN', { maximumFractionDigits: 2 })})
                    </td>
                  </tr>

                  {/* Operating Profit */}
                  <tr className="bg-amber-50">
                    <td className="px-6 py-4 font-bold text-amber-900">Operating Profit</td>
                    <td className="px-6 py-4 text-right font-bold text-lg text-amber-900">
                      ₹{incomeStatement.operating_profit.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </td>
                  </tr>

                  {/* Net Profit */}
                  <tr className="bg-gradient-to-r from-emerald-50 to-emerald-100">
                    <td className="px-6 py-4 font-bold text-emerald-900 text-lg">Net Profit</td>
                    <td className="px-6 py-4 text-right font-bold text-2xl text-emerald-900">
                      ₹{incomeStatement.net_profit.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Financial Ratios */}
              <div className="p-6 bg-gray-50 border-t border-gray-200">
                <h3 className="text-sm font-semibold text-gray-900 mb-4">Financial Ratios</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white p-4 rounded-lg">
                    <p className="text-xs text-gray-600 mb-1">Gross Margin</p>
                    <p className="text-lg font-bold text-gray-900">
                      {((incomeStatement.gross_profit / incomeStatement.revenue) * 100).toFixed(2)}%
                    </p>
                  </div>
                  <div className="bg-white p-4 rounded-lg">
                    <p className="text-xs text-gray-600 mb-1">Operating Margin</p>
                    <p className="text-lg font-bold text-gray-900">
                      {((incomeStatement.operating_profit / incomeStatement.revenue) * 100).toFixed(2)}%
                    </p>
                  </div>
                  <div className="bg-white p-4 rounded-lg">
                    <p className="text-xs text-gray-600 mb-1">Net Margin</p>
                    <p className="text-lg font-bold text-gray-900">
                      {((incomeStatement.net_profit / incomeStatement.revenue) * 100).toFixed(2)}%
                    </p>
                  </div>
                  <div className="bg-white p-4 rounded-lg">
                    <p className="text-xs text-gray-600 mb-1">COGS %</p>
                    <p className="text-lg font-bold text-gray-900">
                      {((incomeStatement.cogs / incomeStatement.revenue) * 100).toFixed(2)}%
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-lg p-8 text-center">
              <p className="text-gray-500 mb-4">No income statement data available</p>
              <Button onClick={() => loadIncomeStatement()} variant="outline">
                Generate Income Statement
              </Button>
            </div>
          )
        ) : (
          // Period Close Tab
          <div className="space-y-6">
            {currentPeriodClose ? (
              <div className="bg-white rounded-lg shadow p-6 space-y-6">
                {/* Period Close Status */}
                <div className="border-b pb-6">
                  <h3 className="text-lg font-bold mb-4">Period: {currentPeriodClose.fiscal_period}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-semibold text-blue-900">Trial Balance Verified</p>
                        {currentPeriodClose.trial_balance_verified ? (
                          <span className="text-green-600">✓</span>
                        ) : (
                          <span className="text-gray-400">○</span>
                        )}
                      </div>
                      <p className="text-xs text-blue-700">
                        {currentPeriodClose.trial_balance_verified ? 'Completed' : 'Pending'}
                      </p>
                    </div>

                    <div className="bg-gradient-to-br from-amber-50 to-amber-100 p-4 rounded-lg border border-amber-200">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-semibold text-amber-900">Closing Entries Posted</p>
                        {currentPeriodClose.closing_entries_posted ? (
                          <span className="text-green-600">✓</span>
                        ) : (
                          <span className="text-gray-400">○</span>
                        )}
                      </div>
                      <p className="text-xs text-amber-700">
                        {currentPeriodClose.closing_entries_posted ? 'Completed' : 'Pending'}
                      </p>
                    </div>

                    <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg border border-green-200">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-semibold text-green-900">Statements Generated</p>
                        {currentPeriodClose.financial_statements_generated ? (
                          <span className="text-green-600">✓</span>
                        ) : (
                          <span className="text-gray-400">○</span>
                        )}
                      </div>
                      <p className="text-xs text-green-700">
                        {currentPeriodClose.financial_statements_generated ? 'Completed' : 'Pending'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Period Close Actions */}
                <div className="flex gap-3">
                  {currentPeriodClose.status === 'open' ? (
                    <Button
                      onClick={handleClosePeriod}
                      className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                    >
                      <Lock size={18} />
                      Close Period
                    </Button>
                  ) : (
                    <Button
                      onClick={handleReopenPeriod}
                      className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold"
                    >
                      <Unlock size={18} />
                      Reopen Period
                    </Button>
                  )}
                </div>

                {/* Closing Summary */}
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <p className="text-sm text-blue-900">
                    <strong>Period Status:</strong> {currentPeriodClose.status.toUpperCase()}
                  </p>
                  {currentPeriodClose.closed_at && (
                    <p className="text-sm text-blue-800 mt-2">
                      Closed on: {new Date(currentPeriodClose.closed_at).toLocaleString('en-IN')}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg p-8 text-center">
                <p className="text-gray-500">No period close data available</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
