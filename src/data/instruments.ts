import { Candle, Instrument, OptionStrikeRow, Timeframe, WatchlistGroup } from '../types/trading';

// Deterministic pseudo-random helper so initial historical series look crisp and repeatable
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function makeSparkline(base: number, pctBias: number, seed: number): number[] {
  const rnd = seededRandom(seed);
  const pts: number[] = [];
  let p = base * (1 - pctBias / 100);
  for (let i = 0; i < 20; i++) {
    const step = (rnd() - 0.47 + pctBias * 0.015) * base * 0.008;
    p = Math.max(base * 0.85, p + step);
    pts.push(Number(p.toFixed(2)));
  }
  pts[pts.length - 1] = base;
  return pts;
}

export const INITIAL_INSTRUMENTS: Instrument[] = [
  // Indices
  {
    symbol: 'NIFTY 50',
    name: 'NSE Nifty 50 Index',
    exchange: 'NSE',
    assetClass: 'Index',
    currency: 'INR',
    lotSize: 25,
    ltp: 24685.40,
    prevClose: 24512.15,
    open: 24560.00,
    high: 24728.90,
    low: 24521.30,
    volume: 312400000,
    sector: 'Index',
    sparkline: makeSparkline(24685.40, 0.71, 101),
    tickSize: 0.05,
  },
  {
    symbol: 'BANKNIFTY',
    name: 'Nifty Bank Index',
    exchange: 'NSE',
    assetClass: 'Index',
    currency: 'INR',
    lotSize: 15,
    ltp: 52340.75,
    prevClose: 52618.20,
    open: 52590.00,
    high: 52712.40,
    low: 52180.10,
    volume: 198200000,
    sector: 'Banking Index',
    sparkline: makeSparkline(52340.75, -0.53, 102),
    tickSize: 0.05,
  },
  {
    symbol: 'SENSEX',
    name: 'BSE Sensex 30',
    exchange: 'BSE',
    assetClass: 'Index',
    currency: 'INR',
    lotSize: 10,
    ltp: 81214.65,
    prevClose: 80795.40,
    open: 80910.00,
    high: 81340.00,
    low: 80842.20,
    volume: 124500000,
    sector: 'Index',
    sparkline: makeSparkline(81214.65, 0.52, 103),
    tickSize: 0.05,
  },
  // Nifty 50 Equities
  {
    symbol: 'RELIANCE',
    name: 'Reliance Industries Ltd',
    exchange: 'NSE',
    assetClass: 'Equity',
    currency: 'INR',
    lotSize: 1,
    ltp: 1286.45,
    prevClose: 1269.80,
    open: 1272.00,
    high: 1294.20,
    low: 1268.50,
    volume: 14820400,
    sector: 'Energy & Retail',
    sparkline: makeSparkline(1286.45, 1.31, 201),
    tickSize: 0.05,
  },
  {
    symbol: 'TCS',
    name: 'Tata Consultancy Services',
    exchange: 'NSE',
    assetClass: 'Equity',
    currency: 'INR',
    lotSize: 1,
    ltp: 4148.90,
    prevClose: 4102.35,
    open: 4110.00,
    high: 4166.00,
    low: 4096.25,
    volume: 3421800,
    sector: 'IT Services',
    sparkline: makeSparkline(4148.90, 1.13, 202),
    tickSize: 0.05,
  },
  {
    symbol: 'HDFCBANK',
    name: 'HDFC Bank Limited',
    exchange: 'NSE',
    assetClass: 'Equity',
    currency: 'INR',
    lotSize: 1,
    ltp: 1742.60,
    prevClose: 1756.40,
    open: 1758.00,
    high: 1762.80,
    low: 1735.10,
    volume: 18240900,
    sector: 'Banking',
    sparkline: makeSparkline(1742.60, -0.79, 203),
    tickSize: 0.05,
  },
  {
    symbol: 'INFY',
    name: 'Infosys Limited',
    exchange: 'NSE',
    assetClass: 'Equity',
    currency: 'INR',
    lotSize: 1,
    ltp: 1924.30,
    prevClose: 1898.75,
    open: 1904.50,
    high: 1931.00,
    low: 1897.40,
    volume: 8912400,
    sector: 'IT Services',
    sparkline: makeSparkline(1924.30, 1.35, 204),
    tickSize: 0.05,
  },
  {
    symbol: 'ICICIBANK',
    name: 'ICICI Bank Limited',
    exchange: 'NSE',
    assetClass: 'Equity',
    currency: 'INR',
    lotSize: 1,
    ltp: 1298.75,
    prevClose: 1304.20,
    open: 1305.00,
    high: 1312.60,
    low: 1291.40,
    volume: 11640000,
    sector: 'Banking',
    sparkline: makeSparkline(1298.75, -0.42, 205),
    tickSize: 0.05,
  },
  {
    symbol: 'SBIN',
    name: 'State Bank of India',
    exchange: 'NSE',
    assetClass: 'Equity',
    currency: 'INR',
    lotSize: 1,
    ltp: 842.15,
    prevClose: 834.90,
    open: 836.00,
    high: 846.80,
    low: 833.25,
    volume: 16210500,
    sector: 'Banking',
    sparkline: makeSparkline(842.15, 0.87, 206),
    tickSize: 0.05,
  },
  {
    symbol: 'TATAMOTORS',
    name: 'Tata Motors Limited',
    exchange: 'NSE',
    assetClass: 'Equity',
    currency: 'INR',
    lotSize: 1,
    ltp: 816.30,
    prevClose: 829.85,
    open: 828.00,
    high: 831.40,
    low: 811.60,
    volume: 12945200,
    sector: 'Auto',
    sparkline: makeSparkline(816.30, -1.63, 207),
    tickSize: 0.05,
  },
  {
    symbol: 'AXISBANK',
    name: 'Axis Bank Limited',
    exchange: 'NSE',
    assetClass: 'Equity',
    currency: 'INR',
    lotSize: 1,
    ltp: 1168.50,
    prevClose: 1159.10,
    open: 1160.20,
    high: 1174.90,
    low: 1155.40,
    volume: 7420800,
    sector: 'Banking',
    sparkline: makeSparkline(1168.50, 0.81, 208),
    tickSize: 0.05,
  },
  {
    symbol: 'KOTAKBANK',
    name: 'Kotak Mahindra Bank',
    exchange: 'NSE',
    assetClass: 'Equity',
    currency: 'INR',
    lotSize: 1,
    ltp: 1794.25,
    prevClose: 1808.00,
    open: 1805.00,
    high: 1814.30,
    low: 1788.70,
    volume: 5180300,
    sector: 'Banking',
    sparkline: makeSparkline(1794.25, -0.76, 209),
    tickSize: 0.05,
  },
  {
    symbol: 'NIFTYBEES',
    name: 'Nippon India ETF Nifty 50',
    exchange: 'NSE',
    assetClass: 'ETF',
    currency: 'INR',
    lotSize: 1,
    ltp: 274.82,
    prevClose: 272.90,
    open: 273.15,
    high: 275.40,
    low: 272.70,
    volume: 4290000,
    sector: 'ETF',
    sparkline: makeSparkline(274.82, 0.70, 210),
    tickSize: 0.01,
  },
  {
    symbol: 'NIFTY 24700 CE',
    name: 'NIFTY Weekly Call 24700',
    exchange: 'NFO',
    assetClass: 'F&O',
    currency: 'INR',
    lotSize: 25,
    ltp: 148.65,
    prevClose: 121.40,
    open: 128.00,
    high: 164.20,
    low: 118.50,
    volume: 48200000,
    sector: 'Options',
    sparkline: makeSparkline(148.65, 22.4, 211),
    tickSize: 0.05,
  },
  {
    symbol: 'BANKNIFTY FUT',
    name: 'Bank Nifty Near Month Fut',
    exchange: 'NFO',
    assetClass: 'F&O',
    currency: 'INR',
    lotSize: 15,
    ltp: 52512.00,
    prevClose: 52790.50,
    open: 52760.00,
    high: 52890.00,
    low: 52340.00,
    volume: 2840000,
    sector: 'Futures',
    sparkline: makeSparkline(52512.00, -0.53, 212),
    tickSize: 0.05,
  },
  // Crypto
  {
    symbol: 'BTC/USD',
    name: 'Bitcoin Spot',
    exchange: 'CRYPTO',
    assetClass: 'Crypto',
    currency: 'USD',
    lotSize: 1,
    ltp: 96420.50,
    prevClose: 94180.00,
    open: 94310.00,
    high: 97110.20,
    low: 93940.00,
    volume: 29410000000,
    sector: 'Digital Asset',
    sparkline: makeSparkline(96420.50, 2.38, 301),
    tickSize: 0.1,
  },
  {
    symbol: 'ETH/USD',
    name: 'Ethereum Spot',
    exchange: 'CRYPTO',
    assetClass: 'Crypto',
    currency: 'USD',
    lotSize: 1,
    ltp: 3428.80,
    prevClose: 3492.40,
    open: 3490.00,
    high: 3538.10,
    low: 3398.50,
    volume: 14200000000,
    sector: 'Digital Asset',
    sparkline: makeSparkline(3428.80, -1.82, 302),
    tickSize: 0.05,
  },
  {
    symbol: 'SOL/USD',
    name: 'Solana Spot',
    exchange: 'CRYPTO',
    assetClass: 'Crypto',
    currency: 'USD',
    lotSize: 1,
    ltp: 214.35,
    prevClose: 205.10,
    open: 205.80,
    high: 218.90,
    low: 204.20,
    volume: 4650000000,
    sector: 'Digital Asset',
    sparkline: makeSparkline(214.35, 4.51, 303),
    tickSize: 0.01,
  },
  // US Stocks
  {
    symbol: 'NVDA',
    name: 'NVIDIA Corporation',
    exchange: 'NASDAQ',
    assetClass: 'Equity',
    currency: 'USD',
    lotSize: 1,
    ltp: 142.85,
    prevClose: 138.90,
    open: 139.40,
    high: 144.20,
    low: 138.55,
    volume: 62400000,
    sector: 'Semiconductors',
    sparkline: makeSparkline(142.85, 2.84, 401),
    tickSize: 0.01,
  },
  {
    symbol: 'AAPL',
    name: 'Apple Inc.',
    exchange: 'NASDAQ',
    assetClass: 'Equity',
    currency: 'USD',
    lotSize: 1,
    ltp: 254.12,
    prevClose: 252.40,
    open: 252.80,
    high: 255.60,
    low: 251.90,
    volume: 38120000,
    sector: 'Consumer Tech',
    sparkline: makeSparkline(254.12, 0.68, 402),
    tickSize: 0.01,
  },
  {
    symbol: 'MSFT',
    name: 'Microsoft Corporation',
    exchange: 'NASDAQ',
    assetClass: 'Equity',
    currency: 'USD',
    lotSize: 1,
    ltp: 441.60,
    prevClose: 444.25,
    open: 443.90,
    high: 446.10,
    low: 439.80,
    volume: 21540000,
    sector: 'Cloud & Software',
    sparkline: makeSparkline(441.60, -0.60, 403),
    tickSize: 0.01,
  },
];

export const DEFAULT_WATCHLISTS: WatchlistGroup[] = [
  {
    id: 'nifty50',
    name: 'Nifty 50',
    symbols: ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'TATAMOTORS', 'NIFTYBEES'],
  },
  {
    id: 'banknifty',
    name: 'Bank Nifty',
    symbols: ['BANKNIFTY', 'HDFCBANK', 'ICICIBANK', 'SBIN', 'AXISBANK', 'KOTAKBANK', 'BANKNIFTY FUT'],
  },
  {
    id: 'crypto',
    name: 'Crypto',
    symbols: ['BTC/USD', 'ETH/USD', 'SOL/USD'],
  },
  {
    id: 'usstocks',
    name: 'US Stocks',
    symbols: ['NVDA', 'AAPL', 'MSFT'],
  },
];

export const TIMEFRAME_SECONDS: Record<Timeframe, number> = {
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '1H': 3600,
  '1D': 86400,
  '1W': 604800,
};

export function generateCandleSeries(
  symbol: string,
  timeframe: Timeframe,
  anchorPrice: number,
  count = 120
): Candle[] {
  const stepSec = TIMEFRAME_SECONDS[timeframe];
  const seed = hashString(`${symbol}_${timeframe}`);
  const rnd = seededRandom(seed);
  const volScale =
    timeframe === '1m' ? 0.0022 :
    timeframe === '5m' ? 0.0042 :
    timeframe === '15m' ? 0.0068 :
    timeframe === '1H' ? 0.011 :
    timeframe === '1D' ? 0.022 : 0.042;

  const candles: Candle[] = [];
  const now = Math.floor(Date.now() / 1000);
  const endTime = Math.floor(now / stepSec) * stepSec;

  // Build backwards then normalize so last close matches anchorPrice cleanly
  let price = 100;
  const raw: { open: number; high: number; low: number; close: number; volume: number }[] = [];
  let trend = (rnd() - 0.48) * 0.004;

  for (let i = 0; i < count; i++) {
    if (i % 18 === 0) {
      trend = (rnd() - 0.47) * 0.0055;
    }
    const open = price;
    const change = (rnd() - 0.485) * volScale * price + trend * price;
    const close = Math.max(10, open + change);
    const wickUp = rnd() * volScale * price * 0.72;
    const wickDown = rnd() * volScale * price * 0.72;
    const high = Math.max(open, close) + wickUp;
    const low = Math.max(1, Math.min(open, close) - wickDown);
    const volume = Math.round((0.45 + rnd() * 1.4 + Math.abs(change / (price * volScale)) * 0.9) * 140000);
    raw.push({ open, high, low, close, volume });
    price = close;
  }

  const ratio = anchorPrice / raw[raw.length - 1].close;
  for (let i = 0; i < count; i++) {
    const r = raw[i];
    const decimals = anchorPrice < 1000 ? 2 : 2;
    candles.push({
      time: endTime - (count - 1 - i) * stepSec,
      open: Number((r.open * ratio).toFixed(decimals)),
      high: Number((r.high * ratio).toFixed(decimals)),
      low: Number((r.low * ratio).toFixed(decimals)),
      close: Number((r.close * ratio).toFixed(decimals)),
      volume: r.volume,
    });
  }
  return candles;
}

export function generateOptionChain(underlyingSymbol: 'NIFTY 50' | 'BANKNIFTY', spotPrice: number): OptionStrikeRow[] {
  const step = underlyingSymbol === 'NIFTY 50' ? 50 : 100;
  const atm = Math.round(spotPrice / step) * step;
  const rows: OptionStrikeRow[] = [];
  const seed = hashString(underlyingSymbol);
  const rnd = seededRandom(seed);

  for (let offset = -7; offset <= 7; offset++) {
    const strike = atm + offset * step;
    const moneyness = (spotPrice - strike) / step; // >0 ITM call
    const intrinsicCall = Math.max(0, spotPrice - strike);
    const intrinsicPut = Math.max(0, strike - spotPrice);
    const dist = Math.abs(offset);
    const timeValue = (underlyingSymbol === 'NIFTY 50' ? 115 : 265) * Math.exp(-dist * 0.24) + 8;

    const callLtp = Number((intrinsicCall + timeValue * (1 + moneyness * 0.02)).toFixed(2));
    const putLtp = Number((intrinsicPut + timeValue * (1 - moneyness * 0.02)).toFixed(2));

    const callOiBase = offset > 0 ? 42 + rnd() * 58 : 12 + rnd() * 24;
    const putOiBase = offset < 0 ? 40 + rnd() * 62 : 14 + rnd() * 22;

    rows.push({
      strike,
      call: {
        oi: Number((callOiBase * (offset === 2 ? 1.45 : 1)).toFixed(1)),
        oiChange: Number(((rnd() - 0.32) * 18).toFixed(1)),
        iv: Number((12.4 + dist * 0.58 + rnd() * 0.6).toFixed(2)),
        ltp: Math.max(0.5, callLtp),
        changePct: Number(((moneyness * 6 + (rnd() - 0.4) * 14)).toFixed(2)),
        volume: Math.round((2.2 + rnd() * 11) * 100000),
      },
      put: {
        oi: Number((putOiBase * (offset === -2 ? 1.5 : 1)).toFixed(1)),
        oiChange: Number(((rnd() - 0.35) * 16).toFixed(1)),
        iv: Number((13.1 + dist * 0.62 + rnd() * 0.7).toFixed(2)),
        ltp: Math.max(0.5, putLtp),
        changePct: Number(((-moneyness * 5 + (rnd() - 0.5) * 12)).toFixed(2)),
        volume: Math.round((2.0 + rnd() * 10) * 100000),
      },
    });
  }
  return rows;
}
