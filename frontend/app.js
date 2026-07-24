/**
 * NiftyAPI Mobile Trading PWA Frontend Application Logic.
 * Modular, vanilla JavaScript without third-party frameworks.
 */

(function () {
  'use strict';

  // Application State
  const state = {
    spot: 25196.55,
    atm: 25200,
    expiry: '31-Jul-2026',
    autoRefreshTimer: null,
    autoRefreshInterval: 0, // 0 = off
    currentTab: 'atm',
    deferredPrompt: null,
    chainData: null
  };

  // DOM Elements
  const el = {
    niftySpot: document.getElementById('nifty-spot'),
    spotChange: document.getElementById('spot-change'),
    expiryBadge: document.getElementById('expiry-badge'),
    atmStrikeVal: document.getElementById('atm-strike-val'),
    pcrVal: document.getElementById('pcr-val'),
    maxPainVal: document.getElementById('max-pain-val'),
    updatedTime: document.getElementById('updated-time'),

    // CE Elements
    ceStrikePill: document.getElementById('ce-strike-pill'),
    ceLtp: document.getElementById('ce-ltp'),
    ceChange: document.getElementById('ce-change'),
    ceIv: document.getElementById('ce-iv'),
    ceOi: document.getElementById('ce-oi'),
    ceVol: document.getElementById('ce-vol'),

    // PE Elements
    peStrikePill: document.getElementById('pe-strike-pill'),
    peLtp: document.getElementById('pe-ltp'),
    peChange: document.getElementById('pe-change'),
    peIv: document.getElementById('pe-iv'),
    peOi: document.getElementById('pe-oi'),
    peVol: document.getElementById('pe-vol'),

    // Straddle Elements
    straddlePremium: document.getElementById('straddle-premium'),
    straddleUpper: document.getElementById('straddle-upper'),
    straddleLower: document.getElementById('straddle-lower'),

    // Navigation & Actions
    btnFetchLatest: document.getElementById('btn-fetch-latest'),
    refreshSpinner: document.getElementById('refresh-spinner'),
    refreshBtnText: document.getElementById('refresh-btn-text'),
    btnInstallPwa: document.getElementById('btn-install-pwa'),
    connectionBanner: document.getElementById('connection-banner'),
    connectionMsg: document.getElementById('connection-msg'),

    // Tabs & Views
    tabAtm: document.getElementById('tab-atm'),
    tabChain: document.getElementById('tab-chain'),
    viewAtmDashboard: document.getElementById('view-atm-dashboard'),
    viewOptionChain: document.getElementById('view-option-chain'),

    // Option Chain Controls & Table
    selectExpiry: document.getElementById('select-expiry'),
    selectStrikeRange: document.getElementById('select-strike-range'),
    optionChainBody: document.getElementById('option-chain-body')
  };

  // Format Helpers
  function formatNumber(num) {
    if (num === null || num === undefined || isNaN(num)) return '0';
    return new Intl.NumberFormat('en-IN').format(num);
  }

  function formatCurrency(val) {
    if (val === null || val === undefined || isNaN(val)) return '₹0.00';
    return '₹' + Number(val).toFixed(2);
  }

  function formatChange(change, pChange) {
    const chg = Number(change || 0).toFixed(2);
    const pchg = Number(pChange || 0).toFixed(2);
    const prefix = chg >= 0 ? '+' : '';
    return `${prefix}${chg} (${prefix}${pchg}%)`;
  }

  // Show / Hide Loading Spinner State
  function showLoading() {
    if (el.refreshSpinner) el.refreshSpinner.classList.add('spin-anim');
    if (el.refreshBtnText) el.refreshBtnText.textContent = 'Fetching...';
  }

  function hideLoading() {
    if (el.refreshSpinner) el.refreshSpinner.classList.remove('spin-anim');
    if (el.refreshBtnText) el.refreshBtnText.textContent = 'Fetch Latest';
  }

  // Main API Fetch Function: GET /market/atm
  async function fetchATM() {
    showLoading();
    try {
      const response = await fetch('/market/atm');
      if (!response.ok) throw new Error(`HTTP Error ${response.status}`);
      const data = await response.json();
      updateUI(data);
      hideConnectionError();
    } catch (err) {
      console.error('Error fetching ATM metrics:', err);
      showConnectionError('Unable to connect to market server.');
    } finally {
      hideLoading();
    }
  }

  // Update UI with ATM Data Response
  function updateUI(data) {
    if (!data) return;

    state.spot = data.spot || state.spot;
    state.atm = data.atm || state.atm;
    state.expiry = data.expiry || state.expiry;

    // Spot & Header
    if (el.niftySpot) el.niftySpot.textContent = formatNumber(data.spot);
    if (el.expiryBadge) el.expiryBadge.textContent = data.expiry;
    if (el.atmStrikeVal) el.atmStrikeVal.textContent = formatNumber(data.atm);
    if (el.updatedTime) el.updatedTime.textContent = data.updated || 'Now';

    // PCR & Max Pain
    if (el.pcrVal && data.pcr !== undefined) {
      const sentiment = data.pcr > 1.2 ? 'Bullish' : data.pcr < 0.8 ? 'Bearish' : 'Neutral';
      el.pcrVal.textContent = `${data.pcr} (${sentiment})`;
    }
    if (el.maxPainVal && data.max_pain) {
      el.maxPainVal.textContent = formatNumber(data.max_pain);
    }

    // Call Contract (CE)
    if (data.ce) {
      const ce = data.ce;
      if (el.ceStrikePill) el.ceStrikePill.textContent = `${formatNumber(ce.strike)} CE`;
      if (el.ceLtp) el.ceLtp.textContent = formatCurrency(ce.ltp);
      if (el.ceChange) {
        el.ceChange.textContent = formatChange(ce.change, ce.pChange);
        el.ceChange.className = `text-xs font-semibold ${ce.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;
      }
      if (el.ceIv) el.ceIv.textContent = (ce.iv || 0).toFixed(1) + '%';
      if (el.ceOi) el.ceOi.textContent = formatNumber(ce.oi);
      if (el.ceVol) el.ceVol.textContent = formatNumber(ce.volume);
    }

    // Put Contract (PE)
    if (data.pe) {
      const pe = data.pe;
      if (el.peStrikePill) el.peStrikePill.textContent = `${formatNumber(pe.strike)} PE`;
      if (el.peLtp) el.peLtp.textContent = formatCurrency(pe.ltp);
      if (el.peChange) {
        el.peChange.textContent = formatChange(pe.change, pe.pChange);
        el.peChange.className = `text-xs font-semibold ${pe.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;
      }
      if (el.peIv) el.peIv.textContent = (pe.iv || 0).toFixed(1) + '%';
      if (el.peOi) el.peOi.textContent = formatNumber(pe.oi);
      if (el.peVol) el.peVol.textContent = formatNumber(pe.volume);
    }

    // Straddle Calculation
    if (data.ce && data.pe) {
      const premium = (data.ce.ltp || 0) + (data.pe.ltp || 0);
      if (el.straddlePremium) el.straddlePremium.textContent = formatCurrency(premium);
      if (el.straddleUpper) el.straddleUpper.textContent = (data.spot + premium).toFixed(2);
      if (el.straddleLower) el.straddleLower.textContent = (data.spot - premium).toFixed(2);
    }

    // If Option Chain tab active, trigger chain refresh
    if (state.currentTab === 'chain') {
      fetchOptionChain(state.expiry);
    }
  }

  // Fetch Full Option Chain: GET /market/option-chain
  async function fetchOptionChain(expiry) {
    try {
      const url = expiry ? `/market/option-chain?expiry=${encodeURIComponent(expiry)}` : '/market/option-chain';
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP Error ${response.status}`);
      const data = await response.json();
      state.chainData = data;
      renderOptionChain(data);
      populateExpirySelect(data.expiries, data.current_expiry);
    } catch (err) {
      console.error('Error fetching Option Chain:', err);
    }
  }

  // Populate Expiry Select Dropdown
  function populateExpirySelect(expiries, currentExpiry) {
    if (!el.selectExpiry || !expiries || !expiries.length) return;
    el.selectExpiry.innerHTML = expiries.map(exp => 
      `<option value="${exp}" ${exp === currentExpiry ? 'selected' : ''}>${exp}</option>`
    ).join('');
  }

  // Render Option Chain Table Rows
  function renderOptionChain(data) {
    if (!el.optionChainBody || !data || !data.records) return;

    const records = data.records;
    const atmStrike = state.atm;
    const rangeVal = el.selectStrikeRange ? el.selectStrikeRange.value : '10';

    let filteredRecords = records;
    if (rangeVal !== 'all') {
      const count = parseInt(rangeVal, 10);
      const atmIdx = records.findIndex(r => r.strikePrice >= atmStrike);
      if (atmIdx !== -1) {
        const start = Math.max(0, atmIdx - count);
        const end = Math.min(records.length, atmIdx + count + 1);
        filteredRecords = records.slice(start, end);
      }
    }

    el.optionChainBody.innerHTML = filteredRecords.map(row => {
      const strike = row.strikePrice;
      const isAtm = strike === atmStrike;
      const ce = row.CE || {};
      const pe = row.PE || {};

      const ceLtp = ce.lastPrice ? ce.lastPrice.toFixed(2) : '-';
      const ceChg = ce.change ? (ce.change >= 0 ? '+' : '') + ce.change.toFixed(1) : '-';
      const ceIv = ce.impliedVolatility ? ce.impliedVolatility.toFixed(1) : '-';
      const ceOi = ce.openInterest ? formatNumber(ce.openInterest) : '-';

      const peLtp = pe.lastPrice ? pe.lastPrice.toFixed(2) : '-';
      const peChg = pe.change ? (pe.change >= 0 ? '+' : '') + pe.change.toFixed(1) : '-';
      const peIv = pe.impliedVolatility ? pe.impliedVolatility.toFixed(1) : '-';
      const peOi = pe.openInterest ? formatNumber(pe.openInterest) : '-';

      const rowClass = isAtm ? 'atm-row font-bold' : '';

      return `
        <tr class="${rowClass} hover:bg-slate-800/50">
          <td class="py-2 px-2 text-right text-slate-300">${ceOi}</td>
          <td class="py-2 px-2 text-right text-slate-400">${ceIv}</td>
          <td class="py-2 px-2 text-right ${ce.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${ceChg}</td>
          <td class="py-2 px-2 text-right text-white font-semibold border-r border-slate-800">${ceLtp}</td>
          <td class="strike-cell py-2 px-3 text-center text-amber-400 bg-slate-950 border-r border-slate-800">${formatNumber(strike)}</td>
          <td class="py-2 px-2 text-left text-white font-semibold">${peLtp}</td>
          <td class="py-2 px-2 text-left ${pe.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${peChg}</td>
          <td class="py-2 px-2 text-left text-slate-400">${peIv}</td>
          <td class="py-2 px-2 text-left text-slate-300">${peOi}</td>
        </tr>
      `;
    }).join('');
  }

  // Auto Refresh Interval Setup
  function setupAutoRefresh(ms) {
    if (state.autoRefreshTimer) clearInterval(state.autoRefreshTimer);
    state.autoRefreshInterval = ms;

    if (ms > 0) {
      state.autoRefreshTimer = setInterval(() => {
        fetchATM();
      }, ms);
    }
  }

  // Error Banner Display
  function showConnectionError(msg) {
    if (el.connectionBanner) {
      el.connectionBanner.classList.remove('hidden');
      if (el.connectionMsg) el.connectionMsg.textContent = msg;
    }
  }

  function hideConnectionError() {
    if (el.connectionBanner) {
      el.connectionBanner.classList.add('hidden');
    }
  }

  // Tab Switching Logic
  function switchTab(tabName) {
    state.currentTab = tabName;
    if (tabName === 'atm') {
      if (el.tabAtm) {
        el.tabAtm.classList.add('active', 'text-indigo-400', 'border-b-2', 'border-indigo-500');
        el.tabAtm.classList.remove('text-slate-400');
      }
      if (el.tabChain) {
        el.tabChain.classList.remove('active', 'text-indigo-400', 'border-b-2', 'border-indigo-500');
        el.tabChain.classList.add('text-slate-400');
      }
      if (el.viewAtmDashboard) el.viewAtmDashboard.classList.remove('hidden');
      if (el.viewOptionChain) el.viewOptionChain.classList.add('hidden');
    } else {
      if (el.tabChain) {
        el.tabChain.classList.add('active', 'text-indigo-400', 'border-b-2', 'border-indigo-500');
        el.tabChain.classList.remove('text-slate-400');
      }
      if (el.tabAtm) {
        el.tabAtm.classList.remove('active', 'text-indigo-400', 'border-b-2', 'border-indigo-500');
        el.tabAtm.classList.add('text-slate-400');
      }
      if (el.viewOptionChain) el.viewOptionChain.classList.remove('hidden');
      if (el.viewAtmDashboard) el.viewAtmDashboard.classList.add('hidden');

      fetchOptionChain(state.expiry);
    }
  }

  // Register PWA Service Worker
  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
          .then(reg => console.log('PWA ServiceWorker registered:', reg.scope))
          .catch(err => console.error('PWA ServiceWorker registration failed:', err));
      });
    }

    // Install prompt handler
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredPrompt = e;
      if (el.btnInstallPwa) el.btnInstallPwa.classList.remove('hidden');
    });

    if (el.btnInstallPwa) {
      el.btnInstallPwa.addEventListener('click', () => {
        if (state.deferredPrompt) {
          state.deferredPrompt.prompt();
          state.deferredPrompt.userChoice.then(() => {
            state.deferredPrompt = null;
            el.btnInstallPwa.classList.add('hidden');
          });
        }
      });
    }
  }

  // Bind Event Listeners
  function initEvents() {
    if (el.btnFetchLatest) {
      el.btnFetchLatest.addEventListener('click', fetchATM);
    }

    if (el.tabAtm) {
      el.tabAtm.addEventListener('click', () => switchTab('atm'));
    }

    if (el.tabChain) {
      el.tabChain.addEventListener('click', () => switchTab('chain'));
    }

    // Auto-refresh buttons
    document.querySelectorAll('.btn-toggle').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.btn-toggle').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        const interval = parseInt(e.target.getAttribute('data-interval'), 10);
        setupAutoRefresh(interval);
      });
    });

    if (el.selectExpiry) {
      el.selectExpiry.addEventListener('change', (e) => {
        fetchOptionChain(e.target.value);
      });
    }

    if (el.selectStrikeRange) {
      el.selectStrikeRange.addEventListener('change', () => {
        if (state.chainData) renderOptionChain(state.chainData);
      });
    }

    window.addEventListener('online', hideConnectionError);
    window.addEventListener('offline', () => showConnectionError('Device is currently offline'));
  }

  // Initialize Application
  function init() {
    initEvents();
    registerServiceWorker();
    fetchATM();
  }

  // Run init on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
