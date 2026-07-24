"""
Pydantic data models for NiftyAPI response validation & serialization.
"""

from typing import List, Dict, Optional, Any
from pydantic import BaseModel, Field


class OptionContract(BaseModel):
    strike: int = Field(..., description="Strike price of the option")
    ltp: float = Field(..., description="Last Traded Price (LTP)")
    change: float = Field(0.0, description="Price change in currency")
    pChange: float = Field(0.0, description="Percentage change in price")
    iv: float = Field(0.0, description="Implied Volatility (%)")
    oi: int = Field(0, description="Open Interest in contracts")
    change_oi: int = Field(0, description="Change in Open Interest")
    volume: int = Field(0, description="Total traded volume")


class ATMResponse(BaseModel):
    spot: float = Field(..., description="Current NIFTY 50 Spot price")
    atm: int = Field(..., description="Calculated At-The-Money (ATM) strike price")
    expiry: str = Field(..., description="Current nearest weekly expiry date")
    ce: OptionContract = Field(..., description="ATM Call Option details")
    pe: OptionContract = Field(..., description="ATM Put Option details")
    updated: str = Field(..., description="Timestamp of the data update (HH:MM:SS)")
    pcr: Optional[float] = Field(None, description="Put-Call Ratio (PE OI / CE OI)")
    max_pain: Optional[int] = Field(None, description="Calculated Max Pain strike")


class OptionChainRow(BaseModel):
    strikePrice: int
    expiryDate: str
    CE: Optional[Dict[str, Any]] = None
    PE: Optional[Dict[str, Any]] = None


class OptionChainResponse(BaseModel):
    spot: float
    current_expiry: str
    expiries: List[str]
    records: List[OptionChainRow]
    updated: str


class PCRResponse(BaseModel):
    spot: float
    expiry: str
    total_ce_oi: int
    total_pe_oi: int
    pcr: float
    sentiment: str = Field(..., description="Market sentiment based on PCR: Bullish, Bearish, or Neutral")
    updated: str


class MaxPainResponse(BaseModel):
    spot: float
    expiry: str
    max_pain_strike: int
    distance_from_spot: float
    updated: str


class ExpiryResponse(BaseModel):
    symbol: str
    current_expiry: str
    all_expiries: List[str]


class HealthResponse(BaseModel):
    status: str = "ok"
    app_name: str
    version: str
    nse_status: str
    cached: bool
    timestamp: str
