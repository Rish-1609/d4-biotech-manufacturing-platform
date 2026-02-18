"""
Shared data store for the multi-agent data platform.
Holds uploaded/ingested datasets in memory and provides
thread-safe access for all agents.
"""

import threading
import pandas as pd
from typing import Dict, Optional, Any, List

_lock = threading.Lock()

# Global datasets store: { "dataset_name": { "df": pd.DataFrame, "meta": {...} } }
_datasets: Dict[str, Dict[str, Any]] = {}

# Chat history for the session
_chat_history: List[Dict[str, str]] = []


def store_dataset(name: str, df: pd.DataFrame, source: str = "upload", meta: Optional[dict] = None):
    """Store a pandas DataFrame with metadata."""
    with _lock:
        _datasets[name] = {
            "df": df.copy(),
            "source": source,
            "rows": len(df),
            "columns": list(df.columns),
            "dtypes": {col: str(dtype) for col, dtype in df.dtypes.items()},
            "meta": meta or {},
        }


def get_dataset(name: str) -> Optional[pd.DataFrame]:
    """Retrieve a DataFrame by name."""
    with _lock:
        entry = _datasets.get(name)
        return entry["df"].copy() if entry else None


def get_dataset_info(name: str) -> Optional[dict]:
    """Retrieve dataset metadata (without the full DataFrame)."""
    with _lock:
        entry = _datasets.get(name)
        if not entry:
            return None
        return {
            "name": name,
            "source": entry["source"],
            "rows": entry["rows"],
            "columns": entry["columns"],
            "dtypes": entry["dtypes"],
            "meta": entry["meta"],
        }


def list_datasets() -> List[dict]:
    """List all stored datasets with their metadata."""
    with _lock:
        result = []
        for name, entry in _datasets.items():
            result.append({
                "name": name,
                "source": entry["source"],
                "rows": entry["rows"],
                "columns": entry["columns"],
                "dtypes": entry["dtypes"],
            })
        return result


def remove_dataset(name: str) -> bool:
    """Remove a dataset from the store."""
    with _lock:
        if name in _datasets:
            del _datasets[name]
            return True
        return False


def clear_all():
    """Clear all datasets."""
    with _lock:
        _datasets.clear()


def get_all_dataset_names() -> List[str]:
    """Return list of all dataset names."""
    with _lock:
        return list(_datasets.keys())


def add_chat_message(role: str, content: str):
    """Add a message to chat history."""
    with _lock:
        _chat_history.append({"role": role, "content": content})


def get_chat_history() -> List[Dict[str, str]]:
    """Get full chat history."""
    with _lock:
        return list(_chat_history)


def clear_chat_history():
    """Clear chat history."""
    with _lock:
        _chat_history.clear()
