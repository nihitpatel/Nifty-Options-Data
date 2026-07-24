"""
Configuration settings for NiftyAPI trading backend.
"""

import os

class Settings:
    # Application Info
    APP_NAME: str = "NiftyAPI Trading Backend"
    APP_VERSION: str = "1.0.0"
    APP_DESCRIPTION: str = "High-performance production REST API for NIFTY option chain & ATM metrics."

    # NSE API Configuration
    NSE_BASE_URL: str = "https://www.nseindia.com"
    NSE_OPTION_CHAIN_URL: str = "https://www.nseindia.com/api/option-chain-indices?symbol=NIFTY"
    NSE_REFERER: str = "https://www.nseindia.com/option-chain"

    # Default Headers to mimic modern Chrome browser
    NSE_HEADERS: dict = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Accept-Encoding": "gzip, deflate, br",
        "Connection": "keep-alive",
        "Referer": NSE_REFERER,
    }

    # Cache Settings
    CACHE_TTL_SECONDS: int = 3  # Cache market data for 3 seconds
    COOKIE_TTL_SECONDS: int = 300  # Cache session cookies for 5 minutes

    # Market Rules
    DEFAULT_SYMBOL: str = "NIFTY"
    STRIKE_GAP: int = 50

    # Request Timeout & Retry Configuration
    REQUEST_TIMEOUT: float = 6.0
    MAX_RETRIES: int = 3
    RETRY_BACKOFF_FACTOR: float = 0.5

settings = Settings()
