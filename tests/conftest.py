import pytest


@pytest.fixture(autouse=True)
def _isolate_chat_cache(monkeypatch):
    monkeypatch.setenv("BREW_BUDDY_CACHE_DB", ":memory:")
