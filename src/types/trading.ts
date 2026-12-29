export type Exchange = 'NSE' | 'BSE' | 'NFO' | 'NASDAQ' | 'CRYPTO';
export type AssetClass = 'Equity' | 'Index' | 'F&O' | 'ETF' | 'Crypto';
export type Timeframe = '1m' | '5m' | '15m' | '1H' | '1D' | '1W';
export type ChartStyle = 'candlestick' | 'heikin-ashi' | 'line' | 'area';
export type DrawingTool = 'cursor' | 'trendline' | 'horizontal' | 'fib';

export type OrderSide = 'BUY' | 'SELL';
export type ProductType = 'CNC' | 'MIS' | 'NRML';
export type OrderType = 'MARKET' | 'LIMIT' | 'SL' | 'SL-M';
export type OrderStatus = 'OPEN' | 'EXECUTED' | 'CANCELLED';

export type MainTab = 'home' | 'watchlist' | 'charts' | 'portfolio' | 'orders' | 'flutter';

export interface Candle {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Instrument {
  symbol: string;
  name: string;
  exchange: Exchange;
  assetClass: AssetClass;
  currency: 'INR' | 'USD';
  lotSize: number;
  ltp: number;
  prevClose: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  sector: string;
  lastTickDir?: 'up' | 'down' | null;
  sparkline: number[];
  tickSize: number;
}

export interface Order {
  id: string;
  symbol: string;
  exchange: Exchange;
  currency: 'INR' | 'USD';
  side: OrderSide;
  product: ProductType;
  orderType: OrderType;
  qty: number;
  price: number;
  triggerPrice?: number;
  stopLoss?: number;
  target?: number;
  status: OrderStatus;
  createdAt: number;
  executedPrice?: number;
  reason?: string;
}

export interface Holding {
  symbol: string;
  exchange: Exchange;
  currency: 'INR' | 'USD';
  qty: number;
  avgPrice: number;
}

export interface Position {
  id: string;
  symbol: string;
  exchange: Exchange;
  currency: 'INR' | 'USD';
  product: 'MIS' | 'NRML';
  side: OrderSide;
  qty: number;
  avgPrice: number;
  stopLoss?: number;
  target?: number;
  openedAt: number;
}

export interface PriceAlert {
  id: string;
  symbol: string;
  currency: 'INR' | 'USD';
  condition: 'ABOVE' | 'BELOW';
  targetPrice: number;
  note?: string;
  triggered: boolean;
  createdAt: number;
  triggeredAt?: number;
}

export interface WatchlistGroup {
  id: string;
  name: string;
  symbols: string[];
}

export interface ChartDrawing {
  id: string;
  symbol: string;
  type: 'trendline' | 'horizontal' | 'fib';
  p1: { index: number; price: number };
  p2?: { index: number; price: number };
  color: string;
}

export interface IndicatorConfig {
  ema20: boolean;
  sma50: boolean;
  bb: boolean;
  volume: boolean;
  rsi: boolean;
  macd: boolean;
}

export interface OptionStrikeRow {
  strike: number;
  call: {
    oi: number; // lakhs or contracts
    oiChange: number;
    iv: number;
    ltp: number;
    changePct: number;
    volume: number;
  };
  put: {
    oi: number;
    oiChange: number;
    iv: number;
    ltp: number;
    changePct: number;
    volume: number;
  };
}

export interface ToastNotice {
  id: string;
  title: string;
  message: string;
  tone: 'bull' | 'bear' | 'info' | 'warn';
}

export interface QuickOrderDraft {
  symbol: string;
  side: OrderSide;
  product?: ProductType;
  orderType?: OrderType;
  price?: number;
  stopLoss?: number;
  target?: number;
  qty?: number;
}
