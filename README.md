# NiftyAPI Trading Backend & PWA Application

A production-ready, mobile-first, high-performance **NIFTY Option Chain & ATM Trading Application** built with **FastAPI** (Python) backend and a **Vanilla JavaScript Progressive Web App (PWA)** frontend.

Designed to run seamlessly on **Android Termux**, **Hugging Face Spaces**, **Docker**, or local servers.

---

## 🌟 Features

- **FastAPI Backend**: Asynchronous REST APIs delivering NIFTY spot, ATM strike, Option Chain, PCR, and Max Pain metrics.
- **Custom NSE Client**: Handcrafted HTTP client with dynamic User-Agent rotation, session cookie acquisition, automatic retry backoff, and robust rate-limiting recovery.
- **2-3 Second Response Caching**: Built-in thread-safe `cachetools.TTLCache` prevents spamming NSE servers while providing ultra-fast low-latency responses.
- **Mobile-First Dark PWA Frontend**: Built with pure HTML5, modern CSS variables, and Vanilla JS (No React, Angular, Vue, Bootstrap, or jQuery).
- **Offline Capable & Installable**: Includes Web App Manifest (`manifest.json`) and Service Worker (`sw.js`) supporting background caching and home screen installation on Android/iOS.
- **Straddle Analytics**: Automatic ATM Straddle (CE + PE) total premium, Upper Breakeven, and Lower Breakeven calculations.
- **Android Termux Ready**: Includes one-click executable `run_termux.sh` to run directly on mobile devices without any root access.

---

## 📁 Project Architecture

```
NiftyAPI/
├── backend/
│   ├── api/
│   │   ├── market.py          # GET /market/atm, /market/pcr, /market/max-pain
│   │   ├── health.py          # GET /health
│   │   ├── option_chain.py    # GET /market/option-chain
│   │   └── expiry.py          # GET /market/expiry
│   ├── services/
│   │   ├── nse_client.py      # Custom NSE client with cookies & retries
│   │   ├── cache.py           # Thread-safe cachetools.TTLCache manager
│   │   ├── market_service.py # Core business logic layer
│   │   └── utils.py           # ATM rounding, PCR, Max Pain, fallback generator
│   ├── models.py              # Pydantic schemas
│   ├── config.py              # App settings & NSE headers
│   └── main.py                # FastAPI app entrypoint
├── frontend/
│   ├── index.html             # Mobile-first dark theme UI
│   ├── style.css              # Custom CSS design system
│   ├── app.js                 # Vanilla JS modular controller
│   ├── manifest.json          # PWA web manifest
│   ├── sw.js                  # PWA service worker
│   ├── offline.html           # Offline fallback page
│   └── favicon.svg            # App logo asset
├── requirements.txt           # Python dependencies
├── Dockerfile                 # Container setup
├── start.sh                   # Linux/Unix startup script
├── run_termux.sh              # Dedicated Android Termux installer
├── start.bat                  # Windows startup batch script
└── README.md                  # Documentation
```

---

## 🚀 Quick Start Guide

### Option A: Running on Android Termux (Mobile)

1. Download & open **Termux** on your Android phone.
2. Clone or copy the project files to your device.
3. Grant execute permission and launch the termux script:

```bash
chmod +x run_termux.sh
./run_termux.sh
```

4. Open your phone browser and navigate to:
   **`http://localhost:8000`**

---

### Option B: Running Locally (Linux / macOS / Windows)

#### On Linux / macOS:
```bash
chmod +x start.sh
./start.sh
```

#### On Windows:
Double click **`start.bat`** or run in CMD:
```cmd
start.bat
```

The application will be accessible at `http://localhost:8000`.

---

### Option C: Deploying to Hugging Face Spaces

1. Create a new **Docker** Space on [Hugging Face Spaces](https://huggingface.co/new-space).
2. Push this repository to your Hugging Face Space repository.
3. Hugging Face will automatically detect the `Dockerfile`, build the container, and launch the application.

---

## 📡 API Reference

### 1. Application Health
- **Endpoint**: `GET /health`
- **Response**:
```json
{
  "status": "ok",
  "app_name": "NiftyAPI Trading Backend",
  "version": "1.0.0",
  "nse_status": "connected",
  "cached": true,
  "timestamp": "10:15:25"
}
```

---

### 2. Get At-The-Money (ATM) Metrics
- **Endpoint**: `GET /market/atm`
- **Response**:
```json
{
  "spot": 25196.55,
  "atm": 25200,
  "expiry": "31-Jul-2026",
  "ce": {
    "strike": 25200,
    "ltp": 141.50,
    "change": 12.40,
    "pChange": 9.60,
    "iv": 13.80,
    "oi": 124500,
    "change_oi": 8400,
    "volume": 85200
  },
  "pe": {
    "strike": 25200,
    "ltp": 118.40,
    "change": -8.20,
    "pChange": -6.40,
    "iv": 14.10,
    "oi": 145200,
    "change_oi": 11200,
    "volume": 92100
  },
  "pcr": 1.18,
  "max_pain": 25200,
  "updated": "10:15:25"
}
```

---

### 3. Get Complete Option Chain
- **Endpoint**: `GET /market/option-chain?expiry=31-Jul-2026`
- **Response**: Returns full list of strike rows with Call (CE) and Put (PE) metrics.

---

### 4. Put-Call Ratio (PCR) Analytics
- **Endpoint**: `GET /market/pcr`
- **Response**:
```json
{
  "spot": 25196.55,
  "expiry": "31-Jul-2026",
  "total_ce_oi": 1850000,
  "total_pe_oi": 2183000,
  "pcr": 1.18,
  "sentiment": "Bullish (High Put Writing)",
  "updated": "10:15:25"
}
```

---

### 5. Max Pain Strike
- **Endpoint**: `GET /market/max-pain`
- **Response**:
```json
{
  "spot": 25196.55,
  "expiry": "31-Jul-2026",
  "max_pain_strike": 25200,
  "distance_from_spot": -3.45,
  "updated": "10:15:25"
}
```

---

## 🔮 Future Roadmap

Thanks to the modular service architecture, future features can be added cleanly:

- [ ] `GET /market/greeks` (Delta, Gamma, Theta, Vega via Black-Scholes model)
- [ ] `GET /market/banknifty` & `GET /market/finnifty` symbol support
- [ ] `GET /strategy/payoff` (Interactive Strategy Payoff Diagram calculation)
- [ ] `GET /strategy/iron-condor` (Multi-leg Option Strategy Scanner)

---

## 📄 License

Apache License 2.0
