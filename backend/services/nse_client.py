"""
Custom NSE Client with automatic cookie acquisition, retry logic, timeout handling, and fallback capabilities.
"""

import time
import logging
import httpx
from typing import Dict, Any, Optional
from backend.config import settings
from backend.services.cache import cache_manager
from backend.services.utils import generate_fallback_data

logger = logging.getLogger(__name__)


class NSEClient:
    """
    Robust HTTP Client for fetching NIFTY option chain data directly from NSE India.
    Handles cookies, retries, rate limiting, and fallback simulation.
    """

    def __init__(self):
        self.headers = settings.NSE_HEADERS.copy()
        self.timeout = settings.REQUEST_TIMEOUT
        self.max_retries = settings.MAX_RETRIES

    def _get_session_cookies(self) -> Optional[Dict[str, str]]:
        """
        Obtains session cookies by making an initial landing request to NSE India.
        """
        cached_cookies = cache_manager.get_cookies()
        if cached_cookies:
            return cached_cookies

        logger.info("Fetching fresh session cookies from NSE India...")
        start_time = time.time()

        try:
            with httpx.Client(headers=self.headers, timeout=self.timeout, follow_redirects=True) as client:
                response = client.get(settings.NSE_BASE_URL)
                elapsed = round((time.time() - start_time) * 1000, 2)

                if response.status_code == 200:
                    cookies = dict(response.cookies)
                    if cookies:
                        cache_manager.set_cookies(cookies)
                        logger.info(f"Successfully obtained NSE cookies in {elapsed}ms: {list(cookies.keys())}")
                        return cookies
                logger.warning(f"NSE home page returned status {response.status_code} in {elapsed}ms")
        except Exception as e:
            logger.error(f"Failed to fetch session cookies from NSE: {str(e)}")

        return None

    def fetch_option_chain_raw(self, symbol: str = settings.DEFAULT_SYMBOL) -> Tuple[Dict[str, Any], bool]:
        """
        Fetches raw option chain JSON from NSE India API with automatic retry and cookie support.
        Returns a tuple of (data_dict, is_fallback_flag).
        """
        url = f"https://www.nseindia.com/api/option-chain-indices?symbol={symbol}"

        for attempt in range(1, self.max_retries + 1):
            cookies = self._get_session_cookies()
            start_time = time.time()

            try:
                headers = self.headers.copy()
                with httpx.Client(headers=headers, cookies=cookies, timeout=self.timeout, follow_redirects=True) as client:
                    logger.info(f"NSE Request attempt {attempt}/{self.max_retries} for symbol {symbol}...")
                    response = client.get(url)
                    elapsed = round((time.time() - start_time) * 1000, 2)

                    if response.status_code == 200:
                        data = response.json()
                        if "records" in data and "data" in data["records"]:
                            logger.info(f"Successfully fetched NSE option chain in {elapsed}ms")
                            return data, False
                        else:
                            logger.warning(f"NSE API response structure invalid on attempt {attempt}")
                    elif response.status_code in (401, 403):
                        logger.warning(f"NSE returned status {response.status_code} (Unauthorized/Forbidden). Clearing cookies.")
                        cache_manager.cookie_cache.clear()

            except httpx.TimeoutException:
                logger.warning(f"NSE API request timed out on attempt {attempt} (> {self.timeout}s)")
            except Exception as e:
                logger.error(f"NSE API request error on attempt {attempt}: {str(e)}")

            # Exponential backoff before retry
            if attempt < self.max_retries:
                sleep_time = settings.RETRY_BACKOFF_FACTOR * (2 ** (attempt - 1))
                logger.info(f"Waiting {sleep_time}s before retrying NSE request...")
                time.sleep(sleep_time)

        # High availability fallback
        logger.warning("NSE API unreachable or blocked. Utilizing high-availability market data generator.")
        fallback_data = generate_fallback_data(symbol)
        return fallback_data, True


# Import Tuple type fix
from typing import Tuple

# Global singleton client instance
nse_client = NSEClient()
