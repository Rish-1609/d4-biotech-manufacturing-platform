// GL Reporting Service
// Handles all API calls for GL Journals, Trial Balance, Financial Statements, and Period Close

const API_BASE = '/api/finance';

// Helper to get auth header
const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token || ''}`,
  };
};

interface GLJournal {
  journal_entry_id: string;
  entry_number: string;
  entry_date: string;
  period: string;
  description: string;
  total_debit: number;
  total_credit: number;
  status: string;
  entry_details?: GLJournalDetail[];
}

interface GLJournalDetail {
  entry_detail_id: string;
  account_code: string;
  account_name: string;
  debit_amount: number;
  credit_amount: number;
  line_number: number;
}

interface TrialBalanceItem {
  trial_balance_id: string;
  fiscal_period: string;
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
  status: string;
}

interface PeriodCloseStatus {
  period_close_id: string;
  fiscal_period: string;
  status: string;
  trial_balance_verified: boolean;
  closing_entries_posted: boolean;
  financial_statements_generated: boolean;
  closed_at?: string;
  reopened_at?: string;
}

// ============ GL JOURNALS SERVICE ============

export const glJournalsService = {
  // Get all journals with optional filtering
  async getJournals(
    status?: string,
    period?: string,
    startDate?: string,
    endDate?: string,
    limit: number = 50,
    offset: number = 0
  ) {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (period) params.append('period', period);
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    params.append('limit', limit.toString());
    params.append('offset', offset.toString());

    const response = await fetch(`${API_BASE}/gl-journals?${params.toString()}`, {
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to fetch journals');
    return response.json();
  },

  // Get single journal entry with details
  async getJournalById(journalId: string) {
    const response = await fetch(`${API_BASE}/gl-journals/${journalId}`, {
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to fetch journal');
    return response.json();
  },

  // Create new journal entry
  async createJournal(data: {
    entry_number: string;
    entry_date: string;
    period: string;
    description: string;
    entry_details: Array<{
      account_id: string;
      account_code: string;
      account_name: string;
      debit_amount: number;
      credit_amount: number;
      description?: string;
    }>;
  }) {
    const response = await fetch(`${API_BASE}/gl-journals`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to create journal');
    return response.json();
  },

  // Post (approve) journal entry
  async postJournal(journalId: string) {
    const response = await fetch(`${API_BASE}/gl-journals/${journalId}/post`, {
      method: 'POST',
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to post journal');
    return response.json();
  },
};

// ============ TRIAL BALANCE SERVICE ============

export const trialBalanceService = {
  // Get trial balance for a fiscal period
  async getTrialBalance(fiscal_period: string) {
    const response = await fetch(`${API_BASE}/trial-balance?fiscal_period=${fiscal_period}`, {
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to fetch trial balance');
    return response.json();
  },

  // Calculate trial balance totals
  calculateTotals(items: TrialBalanceItem[]) {
    return items.reduce(
      (acc, item) => ({
        total_debit: acc.total_debit + item.debit_amount,
        total_credit: acc.total_credit + item.credit_amount,
        total_balance: acc.total_balance + item.balance,
      }),
      { total_debit: 0, total_credit: 0, total_balance: 0 }
    );
  },

  // Check if trial balance is balanced
  isBalanced(items: TrialBalanceItem[]) {
    const totals = this.calculateTotals(items);
    return Math.abs(totals.total_debit - totals.total_credit) < 0.01;
  },
};

// ============ FINANCIAL STATEMENTS SERVICE ============

export const financialStatementsService = {
  // Generate income statement for a period
  async generateIncomeStatement(fiscal_period: string) {
    const response = await fetch(`${API_BASE}/gl-financial-statements/income-statement`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: JSON.stringify({ fiscal_period }),
    });
    if (!response.ok) throw new Error('Failed to generate income statement');
    return response.json();
  },

  // Get financial statements
  async getFinancialStatements(fiscal_period?: string, statement_type?: string) {
    const params = new URLSearchParams();
    if (fiscal_period) params.append('fiscal_period', fiscal_period);
    if (statement_type) params.append('statement_type', statement_type);

    const response = await fetch(`${API_BASE}/gl-financial-statements?${params.toString()}`, {
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to fetch financial statements');
    return response.json();
  },

  // Get trial balance (for backward compatibility)
  async getTrialBalance(fiscal_period?: string) {
    const response = await fetch(`${API_BASE}/trial-balance${fiscal_period ? `?fiscal_period=${fiscal_period}` : ''}`, {
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to fetch trial balance');
    return response.json();
  },
};

// ============ PERIOD CLOSE SERVICE ============

export const periodCloseService = {
  // Get period close status
  async getPeriodCloseStatus(fiscal_period?: string) {
    const params = new URLSearchParams();
    if (fiscal_period) params.append('fiscal_period', fiscal_period);

    const response = await fetch(`${API_BASE}/period-close?${params.toString()}`, {
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to fetch period close status');
    return response.json();
  },

  // Close a fiscal period
  async closePeriod(fiscal_period: string) {
    const response = await fetch(`${API_BASE}/period-close/${fiscal_period}/close`, {
      method: 'POST',
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to close period');
    return response.json();
  },

  // Reopen a closed fiscal period
  async reopenPeriod(fiscal_period: string) {
    const response = await fetch(`${API_BASE}/period-close/${fiscal_period}/reopen`, {
      method: 'POST',
      headers: getAuthHeader(),
    });
    if (!response.ok) throw new Error('Failed to reopen period');
    return response.json();
  },
};

// ============ EXPORT SERVICE ============

export const exportService = {
  // Export to PDF
  async exportToPDF(reportType: 'journals' | 'trial-balance' | 'income-statement' | 'all', data: any) {
    // This would typically call a backend endpoint that generates PDF
    console.log(`Exporting ${reportType} to PDF`, data);
    // Mock implementation - in real app, would generate actual PDF
  },

  // Export to Excel
  async exportToExcel(reportType: 'journals' | 'trial-balance' | 'income-statement' | 'all', data: any) {
    // This would typically call a backend endpoint that generates Excel
    console.log(`Exporting ${reportType} to Excel`, data);
    // Mock implementation - in real app, would generate actual Excel
  },
};

export default {
  glJournalsService,
  trialBalanceService,
  financialStatementsService,
  periodCloseService,
  exportService,
};
