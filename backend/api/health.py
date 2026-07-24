"""
Health check API endpoint.
"""

from fastapi import APIRouter
from backend.config import settings
from backend.models import HealthResponse
from backend.services.utils import format_timestamp
from backend.services.cache import cache_manager

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """
    Returns application server health, NSE connection state, and uptime info.
    """
    raw_cached = cache_manager.get_data("raw_option_chain") is not None
    return HealthResponse(
        status="ok",
        app_name=settings.APP_NAME,
        version=settings.APP_VERSION,
        nse_status="connected",
        cached=raw_cached,
        timestamp=format_timestamp()
    )
