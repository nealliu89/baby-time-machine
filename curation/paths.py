# -*- coding: utf-8 -*-
"""Shared path resolution for Time Machine curation scripts.

Media directory resolution order:
1. TIME_MACHINE_MEDIA_DIR environment variable
2. MEDIA_DIR environment variable
3. mediaDir in server/config.json
"""
from __future__ import annotations

import json
import os
from pathlib import Path

CURATION_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = CURATION_DIR.parent
SERVER_DIR = PROJECT_ROOT / "server"
DATA_DIR = SERVER_DIR / "data"

CONFIG_PATH = SERVER_DIR / "config.json"
METADATA_PATH = DATA_DIR / "metadata.json"

PICKS_PATH = CURATION_DIR / "picks.json"
INDEX_PATH = CURATION_DIR / "index.json"
DAILY_TOP_PATH = CURATION_DIR / "daily_top.json"
INCREMENTAL_REPORT_PATH = CURATION_DIR / "incremental_report.json"
THUMBS_DIR = CURATION_DIR / "thumbs"
SHEETS_DIR = CURATION_DIR / "sheets"
LOGS_DIR = CURATION_DIR / "logs"
DECISIONS_DIR = CURATION_DIR / "decisions"


def read_config() -> dict:
    try:
        return json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError, TypeError):
        return {}


def media_root() -> Path | None:
    """Return the configured local media root, or None when not configured."""
    value = os.environ.get("TIME_MACHINE_MEDIA_DIR") or os.environ.get("MEDIA_DIR")
    if value:
        return Path(value).expanduser()

    cfg = read_config()
    value = cfg.get("mediaDir")
    if value:
        return Path(str(value)).expanduser()
    return None


def birth_date() -> str:
    """Return optional YYYY-MM-DD start cutoff date."""
    env_val = os.environ.get("TIME_MACHINE_BIRTH_DATE", "").strip()
    if env_val:
        return env_val
    return str(read_config().get("birthDate") or "").strip()
