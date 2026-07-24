"""
Option chain endpoint for complete options table retrieval.
"""

from typing import Optional
from fastapi import APIRouter, Query
from backend.models import OptionChainResponse
from backend.services.market_service import market_service

router = APIRouter(prefix="/market", tags=["Market"])


@router.get("/option-chain", response_model=OptionChainResponse)
async def get_full_option_chain(expiry: Optional[str] = Query(None, description="Expiry date filter (e.g. 31-Jul-2026)")):
    """
    Returns complete NIFTY option chain records filtered by expiry.
    """
    data = market_service.get_option_chain(expiry)
    return OptionChainResponse(**data)
