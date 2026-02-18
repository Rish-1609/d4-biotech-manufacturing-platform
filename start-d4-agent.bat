@echo off
REM ─── D4 Agent Backend Startup Script ───
REM Starts the Multi-Agent Data Platform (FastAPI/Python) on port 8501
REM This powers the D4 Agent in the AI Assistant panel

echo ============================================================
echo   D4 Multi-Agent Data Platform - Backend
echo   Starting on http://localhost:8501
echo ============================================================
echo.

cd /d "%~dp0agentic-ai\Muliagentic flow"

REM Check if Python is available
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python is not installed or not in PATH.
    echo Please install Python 3.10+ from https://python.org
    pause
    exit /b 1
)

REM Install dependencies if needed
echo [INFO] Checking dependencies...
pip install -r requirements.txt --quiet 2>nul

echo.
echo [INFO] Starting D4 Agent backend...
echo [INFO] Agents: Planning, Ingestion, Analysis, Profiling,
echo          Visualization, Mapping, Reconciliation,
echo          Email, Calendar, Document/PDF, Forecasting,
echo          Web Scraper, Snowflake, Databricks, Tableau,
echo          Power BI, Reflection/QA, Reporting
echo.

python main.py
