"""Timing utilities."""

from __future__ import annotations

import time
from contextlib import contextmanager
from dataclasses import dataclass, field


@dataclass
class TimingCollector:
    """Collect request timing metrics in milliseconds."""

    values: dict[str, int] = field(default_factory=dict)

    @contextmanager
    def track(self, name: str):
        started = time.perf_counter()
        yield
        elapsed_ms = int((time.perf_counter() - started) * 1000)
        self.values[name] = elapsed_ms

    def finalize_total(self) -> dict[str, int]:
        """Return timings including total duration."""

        total = sum(value for key, value in self.values.items() if key != "total")
        return {**self.values, "total": total}
