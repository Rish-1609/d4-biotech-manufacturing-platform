# D4 Multi-Agent System — Complete Documentation

> **Version:** 1.0  
> **Platform:** D4 Workspace (aagyabiotechs)  
> **Backend:** FastAPI (Python 3.11+) on port `8501`  
> **Frontend:** React + Vite + TypeScript on port `3000`  
> **LLM Provider:** OpenAI (GPT-4.1-mini default, supports GPT-4.1 / GPT-4o-mini / GPT-4o)

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Agent Registry](#2-agent-registry)
3. [Tools Inventory](#3-tools-inventory)
4. [Planning & Orchestration](#4-planning--orchestration)
5. [Configuration & Environment Variables](#5-configuration--environment-variables)
6. [API Endpoints](#6-api-endpoints)
7. [Client Integration](#7-client-integration)
8. [Data Flow](#8-data-flow)
9. [File Structure](#9-file-structure)

---

## 1. Architecture Overview

```
┌──────────────────────────────────────────────────────────────┐
│  React Client (D4AgentChat.tsx)                              │
│  POST /api/chat → task_id → poll GET /api/chat/status/{id}   │
└──────────────┬───────────────────────────────────────────────┘
               │ HTTP / JSON
┌──────────────▼───────────────────────────────────────────────┐
│  FastAPI Backend (main.py, port 8501)                        │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  Planning Agent (planning_agent.py)                     │ │
│  │  Decomposes user request → JSON task plan               │ │
│  └────────────────────────┬────────────────────────────────┘ │
│  ┌────────────────────────▼────────────────────────────────┐ │
│  │  Orchestrator (orchestrator.py)                         │ │
│  │  Executes tasks sequentially with dependency tracking   │ │
│  │  Routes to 18 specialist agents via AGENT_REGISTRY      │ │
│  └─────────────────────────────────────────────────────────┘ │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  Specialist Agents (agents/*.py)                        │ │
│  │  Each agent uses OpenAI tool-calling loop pattern       │ │
│  │  Tools defined in tools/*.py                            │ │
│  └─────────────────────────────────────────────────────────┘ │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  Data Store (data_store.py)                             │ │
│  │  Thread-safe in-memory DataFrame storage                │ │
│  └─────────────────────────────────────────────────────────┘ │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  Screen Agent (screen_agent.py)                         │ │
│  │  Returns structured UI commands executed client-side    │ │
│  └─────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

**Design Patterns Used:**
- **Planning Pattern (M4)**: Planning agent decomposes → creates plan → specialist agents execute
- **Tool-Calling Pattern**: All agents use OpenAI function calling with tool definitions
- **Reflection Pattern**: Visualization agent generates code → executes → reflects → improves
- **Orchestrator Pattern**: Sequential task execution with dependency graph

---

## 2. Agent Registry

### Complete Agent Table

| # | Agent Name | Agent File | Label | Description | MAX_TURNS | Model |
|---|-----------|-----------|-------|-------------|-----------|-------|
| 1 | `ingestion` | `ingestion_agent.py` | Data Ingestion | Loads data from files (CSV, Excel, JSON, Parquet, Word, SQLite) into in-memory store | 10 | gpt-4.1-mini |
| 2 | `analysis` | `analysis_agent.py` | Data Analysis | Statistical analysis, distributions, correlations, outliers, group-by aggregations | 12 | gpt-4.1-mini |
| 3 | `profiling` | `profiling_agent.py` | Data Profiling | Data quality reports — completeness, duplicates, type conformity, pattern validation | 12 | gpt-4.1-mini |
| 4 | `visualization` | `visualization_agent.py` | Data Visualization | Creates matplotlib charts; uses Reflection pattern (generate → execute → improve) | 8 | gpt-4.1-mini |
| 5 | `mapping` | `mapping_agent.py` | Data Mapping | Fuzzy attribute matching, schema comparison, dataset joins | 12 | gpt-4.1-mini |
| 6 | `reconciliation` | `reconciliation_agent.py` | Data Reconciliation | Row matching, aggregate comparison, key coverage between datasets | 12 | gpt-4.1-mini |
| 7 | `email` | `email_agent.py` | Email | Gmail IMAP/SMTP: send (with attachments), read inbox, search, detail, summary | 10 | gpt-4.1-mini |
| 8 | `calendar` | `calendar_agent.py` | Calendar | Local SQLite calendar: create/list/search/update/delete events, find free slots | 10 | gpt-4.1-mini |
| 9 | `document` | `document_agent.py` | Document/PDF | Reads PDFs (PyPDF2 + pdfminer), DOCX, TXT; extracts tables, metadata | 10 | gpt-4.1-mini |
| 10 | `forecasting` | `forecasting_agent.py` | Forecasting | Time series: linear regression, moving average, exponential smoothing, seasonal decomposition | 12 | gpt-4.1-mini |
| 11 | `web` | `web_agent.py` | Web Scraper | Scrapes pages, extracts text/tables/links, downloads files from URLs | 10 | gpt-4.1-mini |
| 12 | `snowflake` | `snowflake_agent.py` | Snowflake | Snowflake connector: list DBs/tables, describe schemas, run SQL, load/write data | 10 | gpt-4.1-mini |
| 13 | `databricks` | `databricks_agent.py` | Databricks | Databricks SQL: list catalogs/schemas/tables, run queries, load data | 10 | gpt-4.1-mini |
| 14 | `tableau` | `tableau_agent.py` | Tableau | Tableau Server REST API: list workbooks/views/datasources, download data/images, publish | 10 | gpt-4.1-mini |
| 15 | `powerbi` | `powerbi_agent.py` | Power BI | Power BI REST API: list workspaces/datasets/reports, run DAX, trigger refresh | 10 | gpt-4.1-mini |
| 16 | `reflection` | `reflection_agent.py` | Reflection/QA | Validates agent outputs: completeness, accuracy, format compliance, quality scoring | 12 | gpt-4.1-mini |
| 17 | `reporting` | `reporting_agent.py` | Reporting | Professional Word/PDF reports: title page, TOC, executive summary, tables, charts | 12 | gpt-4.1-mini |
| 18 | `screen` | `screen_agent.py` | Screen Control | UI automation: navigate pages, click buttons, fill forms, open modals (executed client-side) | 10 | gpt-4.1-mini |

### Meta Agents (Not in specialist registry)

| Agent | File | Purpose |
|-------|------|---------|
| `planning` | `planning_agent.py` | Decomposes user requests into JSON task plans; brain of the system |
| `orchestrator` | `orchestrator.py` | Executes plans, manages dependencies, compiles final response |
| `direct_response` | (inline) | Simple chat responses, greetings, capability questions |

---

## 3. Tools Inventory

### Complete Tools Table

| # | Agent | Tool File | Tool Function | Description |
|---|-------|-----------|---------------|-------------|
| **Data Ingestion** | | | | |
| 1 | ingestion | `ingestion_tools.py` | `read_csv_file(file_path, dataset_name)` | Load CSV file into data store |
| 2 | ingestion | `ingestion_tools.py` | `read_excel_file(file_path, sheet_name, dataset_name)` | Load Excel file (supports sheet selection) |
| 3 | ingestion | `ingestion_tools.py` | `read_json_file(file_path, dataset_name)` | Load JSON file into data store |
| 4 | ingestion | `ingestion_tools.py` | `read_parquet_file(file_path, dataset_name)` | Load Parquet file into data store |
| 5 | ingestion | `ingestion_tools.py` | `read_word_file(file_path, dataset_name)` | Extract tables from Word (.docx) files |
| 6 | ingestion | `ingestion_tools.py` | `read_sqlite_table(db_path, table_name, dataset_name)` | Read table from SQLite database |
| 7 | ingestion | `ingestion_tools.py` | `list_available_files()` | List files in uploads/ and sample_data/ |
| 8 | ingestion | `ingestion_tools.py` | `list_loaded_datasets()` | List all datasets currently in memory |
| **Data Analysis** | | | | |
| 9 | analysis | `analysis_tools.py` | `describe_dataset(dataset_name)` | Summary statistics (count, mean, std, etc.) |
| 10 | analysis | `analysis_tools.py` | `column_statistics(dataset_name, column_name)` | Detailed stats for a single column |
| 11 | analysis | `analysis_tools.py` | `correlation_analysis(dataset_name)` | Pearson correlation matrix for numeric columns |
| 12 | analysis | `analysis_tools.py` | `detect_outliers(dataset_name, column_name, method)` | Outlier detection (IQR or Z-score method) |
| 13 | analysis | `analysis_tools.py` | `value_distribution(dataset_name, column_name, top_n)` | Value frequency distribution |
| 14 | analysis | `analysis_tools.py` | `group_by_analysis(dataset_name, group_col, agg_col, agg_fn)` | Group-by aggregation (sum/mean/count/min/max) |
| **Data Profiling** | | | | |
| 15 | profiling | `profiling_tools.py` | `completeness_check(dataset_name)` | Missing value analysis per column |
| 16 | profiling | `profiling_tools.py` | `duplicate_detection(dataset_name, subset_columns)` | Find duplicate rows |
| 17 | profiling | `profiling_tools.py` | `type_conformity_check(dataset_name)` | Verify data types and mixed-type columns |
| 18 | profiling | `profiling_tools.py` | `pattern_validation(dataset_name, column_name, pattern, desc)` | Regex pattern validation on column |
| 19 | profiling | `profiling_tools.py` | `business_rule_check(dataset_name, rule_expr, rule_desc)` | Evaluate custom business rules |
| 20 | profiling | `profiling_tools.py` | `full_profiling_report(dataset_name)` | Complete data quality profile |
| **Data Visualization** | | | | |
| 21 | visualization | `visualization_tools.py` | `execute_chart_code(code, dataset_name, output_filename)` | Execute matplotlib code; saves chart to outputs/ |
| 22 | visualization | `visualization_tools.py` | `list_datasets_for_viz()` | List datasets with column info for chart planning |
| **Data Mapping** | | | | |
| 23 | mapping | `mapping_tools.py` | `get_dataset_schemas(dataset_names)` | Get column schemas for multiple datasets |
| 24 | mapping | `mapping_tools.py` | `fuzzy_column_match(source, target)` | Fuzzy-match columns between datasets |
| 25 | mapping | `mapping_tools.py` | `validate_mapping(source, target, src_col, tgt_col)` | Validate a column mapping with sample data |
| 26 | mapping | `mapping_tools.py` | `apply_mapping_join(source, target, src_key, tgt_key, join_type, result_name)` | Join datasets using mapped keys |
| **Data Reconciliation** | | | | |
| 27 | reconciliation | `reconciliation_tools.py` | `reconcile_datasets(source, target, src_key, tgt_key, compare_cols)` | Row-level reconciliation between datasets |
| 28 | reconciliation | `reconciliation_tools.py` | `aggregate_reconciliation(source, target, group_col, agg_col, agg_fn)` | Aggregate-level comparison |
| 29 | reconciliation | `reconciliation_tools.py` | `key_coverage_check(source, target, src_key, tgt_key)` | Check key overlap between datasets |
| **Email** | | | | |
| 30 | email | `email_tools.py` | `send_email(to, subject, body, cc, bcc, attachments)` | Send email via Gmail SMTP with optional file attachments |
| 31 | email | `email_tools.py` | `read_inbox(count, folder)` | Read recent emails from inbox |
| 32 | email | `email_tools.py` | `search_emails(query, folder, count)` | Search emails by subject/sender/keyword |
| 33 | email | `email_tools.py` | `read_email_detail(uid, folder)` | Read full email content by UID |
| 34 | email | `email_tools.py` | `get_inbox_summary(folder)` | Inbox summary: total, unread, top senders |
| **Calendar** | | | | |
| 35 | calendar | `calendar_tools.py` | `create_event(title, start_time, end_time, description, location, attendees, reminder)` | Create calendar event |
| 36 | calendar | `calendar_tools.py` | `list_events(days_ahead, include_past)` | List upcoming events |
| 37 | calendar | `calendar_tools.py` | `search_events(query)` | Search events by keyword |
| 38 | calendar | `calendar_tools.py` | `update_event(event_id, ...)` | Update event details |
| 39 | calendar | `calendar_tools.py` | `delete_event(event_id)` | Delete a calendar event |
| 40 | calendar | `calendar_tools.py` | `find_free_slots(date, duration, work_start, work_end)` | Find available time slots |
| **Document/PDF** | | | | |
| 41 | document | `document_tools.py` | `read_pdf(file_path, max_pages)` | Extract text from PDF (PyPDF2) |
| 42 | document | `document_tools.py` | `read_pdf_pdfminer(file_path)` | Extract text from PDF (pdfminer fallback) |
| 43 | document | `document_tools.py` | `extract_pdf_tables(file_path, dataset_name)` | Extract tables from PDF into data store |
| 44 | document | `document_tools.py` | `read_text_file(file_path)` | Read plain text files |
| 45 | document | `document_tools.py` | `list_documents()` | List available documents in uploads/ |
| 46 | document | `document_tools.py` | `get_pdf_metadata(file_path)` | Extract PDF metadata (author, title, pages) |
| **Forecasting** | | | | |
| 47 | forecasting | `forecasting_tools.py` | `time_series_forecast(dataset, date_col, value_col, periods, method)` | Forecast using linear/MA/exponential smoothing |
| 48 | forecasting | `forecasting_tools.py` | `trend_analysis(dataset, value_col, group_col)` | Detect trends in data |
| 49 | forecasting | `forecasting_tools.py` | `seasonal_decomposition(dataset, date_col, value_col, period)` | Decompose time series: trend + seasonal + residual |
| 50 | forecasting | `forecasting_tools.py` | `forecast_comparison(dataset, date_col, value_col, periods)` | Compare multiple forecast methods |
| **Web Scraper** | | | | |
| 51 | web | `web_tools.py` | `scrape_url(url, extract_type)` | Scrape page: text, html, tables, or links |
| 52 | web | `web_tools.py` | `extract_tables_from_url(url, dataset_prefix)` | Extract HTML tables → data store |
| 53 | web | `web_tools.py` | `extract_links(url, filter_pattern)` | Extract all links from a page |
| 54 | web | `web_tools.py` | `download_file_from_url(url, filename)` | Download file from URL |
| **Snowflake** | | | | |
| 55 | snowflake | `snowflake_tools.py` | `snowflake_list_databases()` | List Snowflake databases |
| 56 | snowflake | `snowflake_tools.py` | `snowflake_list_tables(database, schema)` | List tables in database/schema |
| 57 | snowflake | `snowflake_tools.py` | `snowflake_describe_table(table, database, schema)` | Describe table columns |
| 58 | snowflake | `snowflake_tools.py` | `snowflake_run_query(query, limit)` | Execute SQL query |
| 59 | snowflake | `snowflake_tools.py` | `snowflake_load_to_datastore(query, dataset_name)` | Load query results to data store |
| 60 | snowflake | `snowflake_tools.py` | `snowflake_write_dataframe(dataset_name, table, db, schema, mode)` | Write data store dataset to Snowflake |
| **Databricks** | | | | |
| 61 | databricks | `databricks_tools.py` | `databricks_list_catalogs()` | List Unity Catalog catalogs |
| 62 | databricks | `databricks_tools.py` | `databricks_list_schemas(catalog)` | List schemas in catalog |
| 63 | databricks | `databricks_tools.py` | `databricks_list_tables(catalog, schema)` | List tables in schema |
| 64 | databricks | `databricks_tools.py` | `databricks_describe_table(table, catalog, schema)` | Describe table structure |
| 65 | databricks | `databricks_tools.py` | `databricks_run_query(query, limit)` | Run SQL query via Databricks SQL connector |
| 66 | databricks | `databricks_tools.py` | `databricks_load_to_datastore(query, dataset_name)` | Load query results to data store |
| **Tableau** | | | | |
| 67 | tableau | `tableau_tools.py` | `tableau_list_workbooks()` | List workbooks on Tableau Server |
| 68 | tableau | `tableau_tools.py` | `tableau_list_datasources()` | List published data sources |
| 69 | tableau | `tableau_tools.py` | `tableau_list_views(workbook_name)` | List views/sheets in workbook |
| 70 | tableau | `tableau_tools.py` | `tableau_download_view_data(view_id, dataset_name)` | Download view data to data store |
| 71 | tableau | `tableau_tools.py` | `tableau_download_view_image(view_id, filename)` | Download view as PNG image |
| 72 | tableau | `tableau_tools.py` | `tableau_publish_datasource(dataset_name, name, project)` | Publish data as Tableau datasource |
| **Power BI** | | | | |
| 73 | powerbi | `powerbi_tools.py` | `powerbi_list_workspaces()` | List Power BI workspaces |
| 74 | powerbi | `powerbi_tools.py` | `powerbi_list_datasets(workspace_id)` | List datasets in workspace |
| 75 | powerbi | `powerbi_tools.py` | `powerbi_list_reports(workspace_id)` | List reports in workspace |
| 76 | powerbi | `powerbi_tools.py` | `powerbi_run_dax_query(dataset_id, dax_query, workspace_id)` | Execute DAX query |
| 77 | powerbi | `powerbi_tools.py` | `powerbi_load_to_datastore(dataset_id, dax_query, dataset_name, workspace_id)` | Load DAX results to data store |
| 78 | powerbi | `powerbi_tools.py` | `powerbi_refresh_dataset(dataset_id, workspace_id)` | Trigger dataset refresh |
| **Reflection/QA** | | | | |
| 79 | reflection | `reflection_tools.py` | `validate_output_completeness(original_request, agent_output)` | Check if output addresses the request fully |
| 80 | reflection | `reflection_tools.py` | `validate_data_accuracy(claimed_facts, source_data)` | Verify claimed facts against source |
| 81 | reflection | `reflection_tools.py` | `check_format_compliance(output_text, expected_format)` | Validate output format |
| 82 | reflection | `reflection_tools.py` | `generate_quality_score(original_request, agent_output, criteria)` | Score output quality 0-100 |
| 83 | reflection | `reflection_tools.py` | `reflect_and_improve(original_request, agent_output)` | Suggest improvements to output |
| **Reporting** | | | | |
| 84 | reporting | `reporting_tools.py` | `create_word_report(title, sections, subtitle, author, refs, toc, datasets)` | Generate professional .docx report |
| 85 | reporting | `reporting_tools.py` | `create_pdf_report(title, sections, subtitle, author, refs, datasets)` | Generate PDF report (HTML→PDF fallback) |
| 86 | reporting | `reporting_tools.py` | `generate_executive_summary(content, max_words)` | LLM-generated executive summary |
| 87 | reporting | `reporting_tools.py` | `create_dataset_report(dataset_name, report_title, include_profile, charts)` | Auto-generate full dataset report |

**Total: 87 tools across 17 tool files + 1 screen agent (client-side)**

---

## 4. Planning & Orchestration

### Planning Agent (`planning_agent.py`)

**Purpose:** Decomposes any user request into a JSON array of tasks for specialist agents.

**Configuration:**
- Model: `gpt-4.1-mini`
- Temperature: `0.1` (deterministic planning)
- Timeout: `60s`
- Max tasks per plan: `6`

**Input:** User message string + loaded datasets context  
**Output:** JSON array of task objects:
```json
[
  {"agent": "ingestion", "instruction": "Load sales_data.csv", "depends_on": []},
  {"agent": "analysis", "instruction": "Analyze the sales_data", "depends_on": [0]},
  {"agent": "visualization", "instruction": "Create charts", "depends_on": [1]}
]
```

**Parsing Strategy (triple fallback):**
1. Direct `json.loads()`
2. Regex extraction of `[...]` array from text
3. Fallback to `direct_response` agent

### Orchestrator (`orchestrator.py`)

**Purpose:** Executes the plan created by the Planning Agent.

**Workflow:**
1. Call `create_plan(user_message, model)` → get task list
2. If `direct_response` → return immediately
3. For each task (in order):
   - Resolve `depends_on` → build context from prior results
   - Look up agent function in `AGENT_REGISTRY`
   - Call `agent_fn(instruction, model, on_step, context)`
   - Collect result
4. Compile all results into final markdown response

**Step Callbacks (`on_step`):** Real-time progress reporting via dict:
```json
{"agent": "analysis", "type": "start|tool_call|tool_result|done|error", "detail": "..."}
```

---

## 5. Configuration & Environment Variables

### Required `.env` File

Located at `agentic-ai/Muliagentic flow/.env`:

```env
# OpenAI (Required)
OPENAI_API_KEY=sk-...

# Gmail Integration (Required for email agent)
GMAIL_ADDRESS=your-email@gmail.com
GMAIL_APP_PASSWORD=xxxx-xxxx-xxxx-xxxx   # Google Account > Security > App Passwords

# Snowflake (Optional)
SNOWFLAKE_ACCOUNT=xxx.us-east-1
SNOWFLAKE_USER=your_user
SNOWFLAKE_PASSWORD=your_password
SNOWFLAKE_DATABASE=your_db
SNOWFLAKE_SCHEMA=PUBLIC
SNOWFLAKE_WAREHOUSE=COMPUTE_WH

# Databricks (Optional)
DATABRICKS_HOST=https://xxx.cloud.databricks.com
DATABRICKS_TOKEN=dapi...
DATABRICKS_HTTP_PATH=/sql/1.0/warehouses/xxx

# Tableau (Optional)
TABLEAU_SERVER=https://xxx.online.tableau.com
TABLEAU_TOKEN_NAME=your_token_name
TABLEAU_TOKEN_VALUE=your_token_value
TABLEAU_SITE_ID=your_site

# Power BI (Optional)
POWERBI_CLIENT_ID=xxx
POWERBI_CLIENT_SECRET=xxx
POWERBI_TENANT_ID=xxx
```

### Python Dependencies

```
fastapi>=0.104.0
uvicorn>=0.24.0
openai>=2.21.0
python-dotenv>=1.0.0
pandas>=2.0.0
numpy>=1.24.0
matplotlib>=3.7.0
python-docx>=0.8.11
openpyxl>=3.1.0
PyPDF2>=3.0.0
pdfminer.six>=20221105
requests>=2.31.0
beautifulsoup4>=4.12.0
jinja2>=3.1.0
python-multipart>=0.0.6
difflib  (stdlib)
httpx>=0.25.0
```

---

## 6. API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/` | Serve HTML template UI |
| `GET` | `/api` | Health check — returns list of all agents |
| `GET` | `/api/datasets` | List all loaded datasets with metadata |
| `GET` | `/api/datasets/{name}?rows=20` | Preview a dataset (first N rows) |
| `POST` | `/api/upload` | Upload a file (CSV, Excel, JSON, etc.) |
| `POST` | `/api/chat` | Start a chat task — returns `{task_id}` |
| `GET` | `/api/chat/status/{task_id}` | Poll task status and get steps/result |
| `POST` | `/api/reset` | Clear all datasets and chat history |
| `GET` | `/api/sample_files` | List available sample data files |
| `GET` | `/outputs/{filename}` | Serve generated charts/reports (static) |

### Chat Request/Response Flow

```
POST /api/chat
  Body: { "message": "Analyze the sales data", "model": "gpt-4.1-mini" }
  Response: { "task_id": "abc123" }

GET /api/chat/status/abc123
  Response (in-progress):
  {
    "status": "running",
    "steps": [
      {"agent": "planning", "type": "start", "detail": "Analyzing..."},
      {"agent": "analysis", "type": "tool_call", "tool": "describe_dataset", ...}
    ]
  }

GET /api/chat/status/abc123
  Response (complete):
  {
    "status": "done",
    "steps": [...],
    "result": "### Data Analysis\n\nHere are the key insights..."
  }
```

---

## 7. Client Integration

### Key Files

| File | Purpose |
|------|---------|
| `client/src/services/d4AgentService.ts` | Service layer: API calls, constants, agent metadata |
| `client/src/components/ai/D4AgentChat.tsx` | Main chat component with pipeline progress |
| `client/src/components/ai/AgentSection.tsx` | Tab container: D4 Agent + Screen Agent |
| `client/src/components/ai/ScreenTakeoverAgent.tsx` | Client-side DOM manipulation agent |
| `client/src/components/ai/AIAssistantPanel.tsx` | Top-level panel: Ask tab + Agent tab |

### D4AgentChat Features

- **Async polling**: POST /api/chat → task_id → poll /api/chat/status until done/error
- **Pipeline progress bar**: Real-time visualization of agent execution steps
- **Step cards**: Collapsible cards showing tool calls, arguments, results
- **Markdown rendering**: Via `marked` library for formatted responses
- **File upload**: Drag-and-drop or click to upload datasets
- **Model selector**: Switch between GPT-4.1-mini, GPT-4.1, GPT-4o-mini, GPT-4o
- **Quick actions**: 12 preset buttons (Load CSV, Analyze Data, Create Charts, etc.)
- **Agent panel**: Expandable list showing all 18 agents with icons and descriptions
- **Dataset panel**: Shows loaded datasets with row/column counts

### Screen Agent Features

- **Intent detection**: Regex-based parsing of user commands
- **DOM manipulation**: `document.querySelectorAll()`, button clicking, form interaction
- **Navigation**: React Router `useNavigate()` for page navigation
- **Supported actions**: Add/delete supplier, add/delete/view/edit customer, navigate to modules
- **Pending action flow**: Multi-step interactions (ask for name → execute)

---

## 8. Data Flow

### Dataset Lifecycle

```
1. Upload file → POST /api/upload → saved to uploads/
2. Ingestion agent → reads file → pandas DataFrame → data_store.store_dataset()
3. Analysis/Profiling/Visualization agents → data_store.get_dataset() → process → return results
4. Reports → reporting_tools.py → outputs/ directory (Word/PDF)
5. Charts → visualization_tools.py → outputs/ directory (PNG)
6. Email → email_tools.py → can attach files from outputs/ directory
```

### Outputs Directory

Generated files are saved to `agentic-ai/Muliagentic flow/outputs/` and served via `/outputs/{filename}`:
- Charts: `*.png` (matplotlib visualizations)
- Reports: `*.docx` (Word), `*.pdf` (PDF)

---

## 9. File Structure

```
agentic-ai/Muliagentic flow/
├── main.py                          # FastAPI app (port 8501)
├── data_store.py                    # Thread-safe in-memory DataFrame store
├── generate_samples.py              # Generate sample CSV files
├── requirements.txt                 # Python dependencies
├── .env                             # Environment variables (API keys)
│
├── agents/
│   ├── __init__.py
│   ├── planning_agent.py            # Decomposes requests → task plans
│   ├── orchestrator.py              # Executes plans, routes to agents
│   ├── ingestion_agent.py           # Data loading
│   ├── analysis_agent.py            # Statistical analysis
│   ├── profiling_agent.py           # Data quality profiling
│   ├── visualization_agent.py       # Chart generation
│   ├── mapping_agent.py             # Schema/column mapping
│   ├── reconciliation_agent.py      # Data reconciliation
│   ├── email_agent.py               # Gmail integration
│   ├── calendar_agent.py            # Calendar management
│   ├── document_agent.py            # PDF/DOCX reading
│   ├── forecasting_agent.py         # Time series forecasting
│   ├── web_agent.py                 # Web scraping
│   ├── snowflake_agent.py           # Snowflake connector
│   ├── databricks_agent.py          # Databricks connector
│   ├── tableau_agent.py             # Tableau API
│   ├── powerbi_agent.py             # Power BI API
│   ├── reflection_agent.py          # Output validation/QA
│   ├── reporting_agent.py           # Report generation
│   └── screen_agent.py              # Screen control commands
│
├── tools/
│   ├── __init__.py
│   ├── ingestion_tools.py           # 8 tools
│   ├── analysis_tools.py            # 6 tools
│   ├── profiling_tools.py           # 6 tools
│   ├── visualization_tools.py       # 2 tools
│   ├── mapping_tools.py             # 4 tools
│   ├── reconciliation_tools.py      # 3 tools
│   ├── email_tools.py               # 5 tools (with attachment support)
│   ├── calendar_tools.py            # 6 tools
│   ├── document_tools.py            # 6 tools
│   ├── forecasting_tools.py         # 4 tools
│   ├── web_tools.py                 # 4 tools
│   ├── snowflake_tools.py           # 6 tools
│   ├── databricks_tools.py          # 6 tools
│   ├── tableau_tools.py             # 6 tools
│   ├── powerbi_tools.py             # 6 tools
│   ├── reflection_tools.py          # 5 tools
│   └── reporting_tools.py           # 4 tools
│
├── templates/
│   └── index.html                   # Standalone web UI
├── uploads/                         # Uploaded files
├── outputs/                         # Generated charts & reports
├── sample_data/                     # Auto-generated sample CSVs
└── static/                          # Static assets
```

---

*Document generated for D4 Workspace — Multi-Agent System v1.0*
