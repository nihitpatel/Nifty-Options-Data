"""
In-memory cache manager for NiftyAPI using cachetools with TTL support.
"""

import threading
import logging
from typing import Any, Optional
from cachetools import TTLCache
from backend.config import settings

logger = logging.getLogger(__name__)


class CacheManager:
    """
    Thread-safe cache manager for option chain responses and NSE session cookies.
    """

    def __init__(self, ttl_seconds: int = settings.CACHE_TTL_SECONDS, maxsize: int = 100):
        self.data_cache = TTLCache(maxsize=maxsize, ttl=ttl_seconds)
        self.cookie_cache = TTLCache(maxsize=10, ttl=settings.COOKIE_TTL_SECONDS)
        self.lock = threading.Lock()

    def get_data(self, key: str) -> Optional[Any]:
        with self.lock:
            data = self.data_cache.get(key)
            if data:
                logger.debug(f"Cache HIT for key: {key}")
            else:
                logger.debug(f"Cache MISS for key: {key}")
            return data

    def set_data(self, key: str, value: Any) -> None:
        with self.lock:
            self.data_cache[key] = value
            logger.debug(f"Cached data for key: {key}")

    def get_cookies(self) -> Optional[dict]:
        with self.lock:
            return self.cookie_cache.get("nse_cookies")

    def set_cookies(self, cookies: dict) -> None:
        with self.lock:
            self.cookie_cache["nse_cookies"] = cookies
            logger.debug("NSE session cookies cached successfully.")

    def clear(self) -> None:
        with self.lock:
            self.data_cache.clear()
            self.cookie_cache.clear()


# Global singleton cache instance
cache_manager = CacheManager()
