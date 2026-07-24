"""
Market data service layer providing business logic for ATM calculations, option chain parsing, PCR, and Max Pain.
"""

import logging
from typing import Dict, Any, List, Optional
from backend.config import settings
from backend.services.cache import cache_manager
from backend.services.nse_client import nse_client
from backend.services.utils import (
    calculate_atm_strike,
    format_timestamp,
    calculate_pcr,
    calculate_max_pain
)

logger = logging.getLogger(__name__)


class MarketService:
    """
    Market service orchestrating NSE API client, caching, and financial calculations.
    """

    def _get_raw_data(self) -> Dict[str, Any]:
        """
        Fetches raw data from cache if valid, otherwise queries NSE client.
        """
        cached_data = cache_manager.get_data("raw_option_chain")
        if cached_data:
            return cached_data

        data, is_fallback = nse_client.fetch_option_chain_raw(settings.DEFAULT_SYMBOL)
        data["is_fallback"] = is_fallback
        cache_manager.set_data("raw_option_chain", data)
        return data

    def get_atm_data(self) -> Dict[str, Any]:
        """
        Calculates and returns At-The-Money (ATM) strike, Spot price, Expiry, and Call/Put contracts.
        """
        raw_data = self._get_raw_data()
        records_meta = raw_data.get("records", {})
        all_records = records_meta.get("data", [])

        spot = float(records_meta.get("underlyingValue", 25200.0) or 25200.0)
        expiries = records_meta.get("expiryDates", [])
        current_expiry = expiries[0] if expiries else "31-Jul-2026"

        atm_strike = calculate_atm_strike(spot, settings.STRIKE_GAP)

        # Filter contracts for current expiry
        filtered_records = [
            r for r in all_records
            if r.get("expiryDate") == current_expiry
        ]
        if not filtered_records:
            filtered_records = all_records

        # Find contract matching ATM strike
        atm_record = next((r for r in filtered_records if r.get("strikePrice") == atm_strike), None)

        if not atm_record and filtered_records:
            # Fallback to closest available strike
            atm_record = min(filtered_records, key=lambda r: abs(r.get("strikePrice", 0) - spot))
            atm_strike = atm_record.get("strikePrice", atm_strike)

        ce_raw = (atm_record or {}).get("CE", {}) or {}
        pe_raw = (atm_record or {}).get("PE", {}) or {}

        ce_contract = {
            "strike": atm_strike,
            "ltp": float(ce_raw.get("lastPrice", 0.0) or 0.0),
            "change": float(ce_raw.get("change", 0.0) or 0.0),
            "pChange": float(ce_raw.get("pChange", 0.0) or 0.0),
            "iv": float(ce_raw.get("impliedVolatility", 0.0) or 0.0),
            "oi": int(ce_raw.get("openInterest", 0) or 0),
            "change_oi": int(ce_raw.get("changeinOpenInterest", 0) or 0),
            "volume": int(ce_raw.get("totalTradedVolume", 0) or 0),
        }

        pe_contract = {
            "strike": atm_strike,
            "ltp": float(pe_raw.get("lastPrice", 0.0) or 0.0),
            "change": float(pe_raw.get("change", 0.0) or 0.0),
            "pChange": float(pe_raw.get("pChange", 0.0) or 0.0),
            "iv": float(pe_raw.get("impliedVolatility", 0.0) or 0.0),
            "oi": int(pe_raw.get("openInterest", 0) or 0),
            "change_oi": int(pe_raw.get("changeinOpenInterest", 0) or 0),
            "volume": int(pe_raw.get("totalTradedVolume", 0) or 0),
        }

        tot_ce_oi, tot_pe_oi, pcr = calculate_pcr(filtered_records)
        max_pain = calculate_max_pain(filtered_records, spot)

        return {
            "spot": spot,
            "atm": atm_strike,
            "expiry": current_expiry,
            "ce": ce_contract,
            "pe": pe_contract,
            "pcr": pcr,
            "max_pain": max_pain,
            "updated": format_timestamp(),
            "is_fallback": raw_data.get("is_fallback", False)
        }

    def get_option_chain(self, target_expiry: Optional[str] = None) -> Dict[str, Any]:
        """
        Returns full option chain records for a specified or default expiry.
        """
        raw_data = self._get_raw_data()
        records_meta = raw_data.get("records", {})
        all_records = records_meta.get("data", [])

        spot = float(records_meta.get("underlyingValue", 25200.0) or 25200.0)
        expiries = records_meta.get("expiryDates", [])
        current_expiry = target_expiry or (expiries[0] if expiries else "31-Jul-2026")

        filtered = [
            r for r in all_records
            if r.get("expiryDate") == current_expiry
        ]

        # Sort rows by strike price
        filtered.sort(key=lambda x: x.get("strikePrice", 0))

        return {
            "spot": spot,
            "current_expiry": current_expiry,
            "expiries": expiries,
            "records": filtered,
            "updated": format_timestamp(),
            "is_fallback": raw_data.get("is_fallback", False)
        }

    def get_pcr(self, target_expiry: Optional[str] = None) -> Dict[str, Any]:
        """
        Calculates Put-Call Ratio and market sentiment.
        """
        chain = self.get_option_chain(target_expiry)
        records = chain.get("records", [])
        tot_ce_oi, tot_pe_oi, pcr = calculate_pcr(records)

        if pcr > 1.2:
            sentiment = "Bullish (High Put Writing)"
        elif pcr < 0.8:
            sentiment = "Bearish (High Call Writing)"
        else:
            sentiment = "Neutral / Sideways"

        return {
            "spot": chain["spot"],
            "expiry": chain["current_expiry"],
            "total_ce_oi": tot_ce_oi,
            "total_pe_oi": tot_pe_oi,
            "pcr": pcr,
            "sentiment": sentiment,
            "updated": format_timestamp()
        }

    def get_max_pain(self, target_expiry: Optional[str] = None) -> Dict[str, Any]:
        """
        Calculates Max Pain strike and distance from current spot.
        """
        chain = self.get_option_chain(target_expiry)
        records = chain.get("records", [])
        spot = chain["spot"]
        max_pain_strike = calculate_max_pain(records, spot)

        return {
            "spot": spot,
            "expiry": chain["current_expiry"],
            "max_pain_strike": max_pain_strike,
            "distance_from_spot": round(spot - max_pain_strike, 2),
            "updated": format_timestamp()
        }

    def get_expiry_dates(self) -> Dict[str, Any]:
        """
        Returns list of available expiry dates.
        """
        raw_data = self._get_raw_data()
        expiries = raw_data.get("records", {}).get("expiryDates", [])
        return {
            "symbol": settings.DEFAULT_SYMBOL,
            "current_expiry": expiries[0] if expiries else "31-Jul-2026",
            "all_expiries": expiries
        }


# Global singleton service instance
market_service = MarketService()
