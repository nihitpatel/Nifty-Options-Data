"""
Expiry dates API endpoint.
"""

from fastapi import APIRouter
from backend.models import ExpiryResponse
from backend.services.market_service import market_service

router = APIRouter(prefix="/market", tags=["Market"])


@router.get("/expiry", response_model=ExpiryResponse)
async def get_expiries():
    """
    Returns current active weekly and monthly expiry dates for NIFTY options.
    """
    data = market_service.get_expiry_dates()
    return ExpiryResponse(**data)
