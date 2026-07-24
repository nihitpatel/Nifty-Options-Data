"""
Market endpoints for ATM strikes, PCR, and Max Pain calculations.
"""

from typing import Optional
from fastapi import APIRouter, Query
from backend.models import ATMResponse, PCRResponse, MaxPainResponse
from backend.services.market_service import market_service

router = APIRouter(prefix="/market", tags=["Market"])


@router.get("/atm", response_model=ATMResponse)
async def get_atm_metrics():
    """
    Returns NIFTY Spot, ATM Strike, Expiry, ATM Call & Put prices, and timestamp.
    Matches exact payload requirements.
    """
    data = market_service.get_atm_data()
    return ATMResponse(**data)


@router.get("/pcr", response_model=PCRResponse)
async def get_pcr_metrics(expiry: Optional[str] = Query(None, description="Target expiry date")):
    """
    Returns total CE OI, PE OI, Put-Call Ratio (PCR), and market sentiment.
    """
    data = market_service.get_pcr(expiry)
    return PCRResponse(**data)


@router.get("/max-pain", response_model=MaxPainResponse)
async def get_max_pain_metrics(expiry: Optional[str] = Query(None, description="Target expiry date")):
    """
    Returns calculated Max Pain strike price where option writers lose least capital.
    """
    data = market_service.get_max_pain(expiry)
    return MaxPainResponse(**data)
