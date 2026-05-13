"""Применяет Alembic-миграции до head при старте API (локальная разработка).

Пропускается, если в процессе уже загружен pytest — тесты поднимают своё in-memory SQLite
и не должны трогать файл БД из настроек.
"""

from __future__ import annotations

import sys
from pathlib import Path


def apply_migrations_to_head(*, skip_if_pytest: bool = True) -> None:
    if skip_if_pytest and "pytest" in sys.modules:
        return

    from alembic import command
    from alembic.config import Config

    backend_dir = Path(__file__).resolve().parents[1]
    ini_path = backend_dir / "alembic.ini"
    if not ini_path.is_file():
        return

    cfg = Config(str(ini_path))
    command.upgrade(cfg, "head")
