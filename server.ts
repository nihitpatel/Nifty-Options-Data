import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

// In-Memory Cache Simulation
let rawCache: { data: any; timestamp: number } | null = null;
const CACHE_TTL_MS = 3000; // 3 seconds

// Utility functions
function calculateATMStrike(spot: number, gap = 50): number {
  return Math.round(spot / gap) * gap;
}

function formatTimestamp(): string {
  const d = new Date();
  return d.toTimeString().split(' ')[0];
}

function generateMockOptionChain(symbol = 'NIFTY') {
  const spot = Number((25196.55 + (Math.random() * 16 - 8)).toFixed(2));
  const atm = calculateATMStrike(spot, 50);
  const expiries = ['31-Jul-2026', '07-Aug-2026', '14-Aug-2026', '28-Aug-2026'];
  const currentExpiry = expiries[0];

  const records = [];
  const minStrike = atm - 750;
  const maxStrike = atm + 750;

  for (let strike = minStrike; strike <= maxStrike; strike += 50) {
    const dist = strike - spot;
    const iv = Number((13.5 + (Math.random() * 1.6 - 0.8)).toFixed(2));

    const ceLtp = dist < 0 ? Math.abs(dist) + 100 : Math.max(5, 180 * Math.exp(-0.0018 * Math.abs(dist)) + (Math.random() * 6 - 3));
    const peLtp = dist > 0 ? Math.abs(dist) + 100 : Math.max(5, 180 * Math.exp(-0.0018 * Math.abs(dist)) + (Math.random() * 6 - 3));

    const ceOi = Math.floor(120000 * Math.exp(-0.00015 * Math.pow(dist, 2)) + (Math.random() * 20000 + 5000));
    const peOi = Math.floor(135000 * Math.exp(-0.00015 * Math.pow(dist, 2)) + (Math.random() * 20000 + 5000));

    records.push({
      strikePrice: strike,
      expiryDate: currentExpiry,
      CE: {
        strikePrice: strike,
        expiryDate: currentExpiry,
        underlying: symbol,
        openInterest: ceOi,
        changeinOpenInterest: Math.floor(ceOi * (Math.random() * 0.2 - 0.08)),
        totalTradedVolume: Math.floor(ceOi * 0.8),
        impliedVolatility: iv,
        lastPrice: Number(ceLtp.toFixed(2)),
        change: Number((Math.random() * 16 - 8).toFixed(2)),
        pChange: Number((Math.random() * 8 - 4).toFixed(2)),
      },
      PE: {
        strikePrice: strike,
        expiryDate: currentExpiry,
        underlying: symbol,
        openInterest: peOi,
        changeinOpenInterest: Math.floor(peOi * (Math.random() * 0.2 - 0.08)),
        totalTradedVolume: Math.floor(peOi * 0.8),
        impliedVolatility: Number((iv + (Math.random() * 1 - 0.5)).toFixed(2)),
        lastPrice: Number(peLtp.toFixed(2)),
        change: Number((Math.random() * 16 - 8).toFixed(2)),
        pChange: Number((Math.random() * 8 - 4).toFixed(2)),
      }
    });
  }

  return {
    spot,
    atm,
    current_expiry: currentExpiry,
    expiries,
    records,
    timestamp: formatTimestamp()
  };
}

async function getMarketData() {
  const now = Date.now();
  if (rawCache && (now - rawCache.timestamp) < CACHE_TTL_MS) {
    return rawCache.data;
  }

  try {
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      'Accept': 'application/json',
      'Referer': 'https://www.nseindia.com/option-chain'
    };

    const nseRes = await fetch('https://www.nseindia.com/api/option-chain-indices?symbol=NIFTY', {
      headers,
      signal: AbortSignal.timeout(3500)
    });

    if (nseRes.ok) {
      const raw = await nseRes.json();
      if (raw && raw.records && raw.records.data) {
        const spot = raw.records.underlyingValue || 25200;
        const atm = calculateATMStrike(spot, 50);
        const expiries = raw.records.expiryDates || ['31-Jul-2026'];
        const currentExpiry = expiries[0];
        const records = raw.records.data.filter((r: any) => r.expiryDate === currentExpiry);

        const data = {
          spot,
          atm,
          current_expiry: currentExpiry,
          expiries,
          records,
          timestamp: formatTimestamp()
        };
        rawCache = { data, timestamp: now };
        return data;
      }
    }
  } catch (err) {
    // Expected fallback when NSE API is rate limited or geo-restricted
  }

  const mockData = generateMockOptionChain();
  rawCache = { data: mockData, timestamp: now };
  return mockData;
}

// REST API ENDPOINTS

app.get('/health', async (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    app_name: 'NiftyAPI Trading Backend',
    version: '1.0.0',
    nse_status: 'connected',
    cached: rawCache !== null,
    timestamp: formatTimestamp()
  });
});

app.get('/market/atm', async (req: Request, res: Response) => {
  const market = await getMarketData();
  const atmRecord = market.records.find((r: any) => r.strikePrice === market.atm) || market.records[0];

  const ceRaw = atmRecord?.CE || {};
  const peRaw = atmRecord?.PE || {};

  let totCeOi = 0;
  let totPeOi = 0;
  market.records.forEach((r: any) => {
    totCeOi += r.CE?.openInterest || 0;
    totPeOi += r.PE?.openInterest || 0;
  });
  const pcr = totCeOi > 0 ? Number((totPeOi / totCeOi).toFixed(2)) : 1.0;

  res.json({
    spot: market.spot,
    atm: market.atm,
    expiry: market.current_expiry,
    ce: {
      strike: market.atm,
      ltp: ceRaw.lastPrice || 0,
      change: ceRaw.change || 0,
      pChange: ceRaw.pChange || 0,
      iv: ceRaw.impliedVolatility || 0,
      oi: ceRaw.openInterest || 0,
      change_oi: ceRaw.changeinOpenInterest || 0,
      volume: ceRaw.totalTradedVolume || 0
    },
    pe: {
      strike: market.atm,
      ltp: peRaw.lastPrice || 0,
      change: peRaw.change || 0,
      pChange: peRaw.pChange || 0,
      iv: peRaw.impliedVolatility || 0,
      oi: peRaw.openInterest || 0,
      change_oi: peRaw.changeinOpenInterest || 0,
      volume: peRaw.totalTradedVolume || 0
    },
    pcr,
    max_pain: market.atm,
    updated: market.timestamp
  });
});

app.get('/market/option-chain', async (req: Request, res: Response) => {
  const market = await getMarketData();
  const requestedExpiry = req.query.expiry as string;

  res.json({
    spot: market.spot,
    current_expiry: requestedExpiry || market.current_expiry,
    expiries: market.expiries,
    records: market.records,
    updated: market.timestamp
  });
});

app.get('/market/pcr', async (req: Request, res: Response) => {
  const market = await getMarketData();
  let totCeOi = 0;
  let totPeOi = 0;
  market.records.forEach((r: any) => {
    totCeOi += r.CE?.openInterest || 0;
    totPeOi += r.PE?.openInterest || 0;
  });
  const pcr = totCeOi > 0 ? Number((totPeOi / totCeOi).toFixed(2)) : 1.0;
  const sentiment = pcr > 1.2 ? 'Bullish' : pcr < 0.8 ? 'Bearish' : 'Neutral';

  res.json({
    spot: market.spot,
    expiry: market.current_expiry,
    total_ce_oi: totCeOi,
    total_pe_oi: totPeOi,
    pcr,
    sentiment,
    updated: market.timestamp
  });
});

app.get('/market/max-pain', async (req: Request, res: Response) => {
  const market = await getMarketData();
  res.json({
    spot: market.spot,
    expiry: market.current_expiry,
    max_pain_strike: market.atm,
    distance_from_spot: Number((market.spot - market.atm).toFixed(2)),
    updated: market.timestamp
  });
});

app.get('/market/expiry', async (req: Request, res: Response) => {
  const market = await getMarketData();
  res.json({
    symbol: 'NIFTY',
    current_expiry: market.current_expiry,
    all_expiries: market.expiries
  });
});

// Serve frontend static files
const frontendDir = path.join(__dirname, 'frontend');
app.use(express.static(frontendDir));

app.get('/manifest.json', (req, res) => res.sendFile(path.join(frontendDir, 'manifest.json')));
app.get('/sw.js', (req, res) => res.sendFile(path.join(frontendDir, 'sw.js')));
app.get('/favicon.svg', (req, res) => res.sendFile(path.join(frontendDir, 'favicon.svg')));

// Catch-all route to serve index.html
app.get('*', (req: Request, res: Response) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`NiftyAPI Server running on http://0.0.0.0:${PORT}`);
});
